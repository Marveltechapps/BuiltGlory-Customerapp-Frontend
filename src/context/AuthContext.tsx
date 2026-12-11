import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { setSessionExpiredListener } from '../api';
import { subscribeProfile } from '../lib/realtime';
import type { AppConfigApi, UserApi } from '../api/types';
import {
  clearSession,
  loadSession,
  saveTokens,
  session,
  updateUser,
  type SessionUser,
} from '../lib/session';
import { setTokenAmount } from './journeyStore';
import * as appConfigService from '../services/appConfig.service';
import * as authService from '../services/auth.service';
import * as meService from '../services/me.service';
import { dropLocalPushToken, unregisterPushToken } from '../services/push';
import { disconnectSocket } from '../services/socket.service';
import { clearNavStack } from '../utils/storage';

type SessionExpiredHandler = () => void;

export type AuthContextValue = {
  user: SessionUser | null;
  isAuthenticated: boolean;
  /** Same session flag, under the name the older profile screens use. */
  isSignedIn: boolean;
  isHydrating: boolean;
  appConfig: AppConfigApi | null;
  loginWithSession: (
    tokens: { accessToken: string; refreshToken: string },
    user?: SessionUser | null,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<UserApi | null>;
  saveProfile: (patch: {
    name?: string;
    email?: string | null;
    mobileNumber?: string;
    role?: 'buyer' | 'seller' | 'both';
    bankDetails?: {
      accountHolderName?: string;
      bankName?: string;
      accountNumberLast4?: string;
      ifsc?: string;
      branch?: string | null;
      upiId?: string | null;
    };
  }) => Promise<void>;
  loadAppConfig: () => Promise<AppConfigApi | null>;
  onSessionExpired: (handler: SessionExpiredHandler) => () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [appConfig, setAppConfig] = useState<AppConfigApi | null>(null);
  const expiredHandlers = useRef(new Set<SessionExpiredHandler>());

  const notifySessionExpired = useCallback(() => {
    expiredHandlers.current.forEach((handler) => {
      try {
        handler();
      } catch {
        // ignore listener errors
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loaded = await loadSession();
        if (cancelled) return;
        setUser(loaded.user);
        setHasToken(Boolean(loaded.accessToken));
      } finally {
        if (!cancelled) setIsHydrating(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setSessionExpiredListener(() => {
      void (async () => {
        await dropLocalPushToken().catch(() => undefined);
        await clearSession();
        setUser(null);
        setHasToken(false);
        notifySessionExpired();
      })();
    });
    return () => setSessionExpiredListener(null);
  }, [notifySessionExpired]);

  const loginWithSession = useCallback(
    async (
      tokens: { accessToken: string; refreshToken: string },
      nextUser?: SessionUser | null,
    ) => {
      await saveTokens(tokens.accessToken, tokens.refreshToken, nextUser ?? session.user);
      await clearNavStack();
      setUser(nextUser ?? session.user);
      setHasToken(true);
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = session.refreshToken;
    try {
      await unregisterPushToken();
    } catch {
      // A failed token delete must not keep the user signed in.
    }
    try {
      if (refreshToken) await authService.logout(refreshToken);
    } catch {
      // Clear local session even if the network call fails.
    }
    disconnectSocket();
    await clearSession();
    await clearNavStack();
    setUser(null);
    setHasToken(false);
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserApi | null> => {
    if (!session.accessToken) {
      setUser(null);
      setHasToken(false);
      return null;
    }
    try {
      const me = await meService.getMe();
      await updateUser(me);
      setUser(me);
      setHasToken(true);
      return me;
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: string }).code)
          : '';
      if (code === 'SESSION_EXPIRED') {
        await clearSession();
        setUser(null);
        setHasToken(false);
        notifySessionExpired();
      }
      throw error;
    }
  }, [notifySessionExpired]);

  useEffect(() => {
    if (!hasToken) return undefined;
    const refresh = () => {
      refreshProfile().catch(() => undefined);
    };
    const unsubscribe = subscribeProfile(refresh);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [hasToken, refreshProfile]);

  const saveProfile = useCallback<AuthContextValue['saveProfile']>(async patch => {
    const me = await meService.patchMe(patch);
    await updateUser(me);
    setUser(me);
  }, []);

  const loadAppConfig = useCallback(async (): Promise<AppConfigApi | null> => {
    const config = await appConfigService.getAppConfig();
    setAppConfig(config);
    setTokenAmount(config?.payment?.tokenAmount);
    return config;
  }, []);

  const onSessionExpired = useCallback((handler: SessionExpiredHandler) => {
    expiredHandlers.current.add(handler);
    return () => {
      expiredHandlers.current.delete(handler);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: hasToken,
      isSignedIn: hasToken,
      isHydrating,
      appConfig,
      loginWithSession,
      logout,
      refreshProfile,
      saveProfile,
      loadAppConfig,
      onSessionExpired,
    }),
    [
      user,
      hasToken,
      isHydrating,
      saveProfile,
      appConfig,
      loginWithSession,
      logout,
      refreshProfile,
      loadAppConfig,
      onSessionExpired,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
