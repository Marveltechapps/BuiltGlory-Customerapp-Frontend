import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { readJson, STORAGE_KEYS, writeJson } from '../utils/storage';
import { colors } from './colors';

type LocationMode = 'gps' | 'manual';

type ThemeValue = {
  ready: boolean;
  locationMode: LocationMode;
  setLocationMode: (value: LocationMode) => void;
  surface: string;
  text: string;
  muted: string;
  border: string;
  input: string;
};

const ThemeContext = createContext<ThemeValue>({
  ready: false,
  locationMode: 'gps',
  setLocationMode: () => undefined,
  surface: colors.white,
  text: colors.ink900,
  muted: colors.ink500,
  border: colors.ink200,
  input: colors.white,
});

type Stored = { locationMode?: LocationMode };

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [locationMode, setLocationState] = useState<LocationMode>('gps');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readJson<Stored>(STORAGE_KEYS.appSettings, {}).then(saved => {
      const mode = saved.locationMode === 'manual' ? 'manual' : 'gps';
      setLocationState(mode);
      void writeJson(STORAGE_KEYS.appSettings, { locationMode: mode });
      setReady(true);
    });
  }, []);

  const value = useMemo<ThemeValue>(() => ({
    ready,
    locationMode,
    setLocationMode: (value) => {
      setLocationState(value);
      void writeJson(STORAGE_KEYS.appSettings, { locationMode: value });
    },
    surface: colors.white,
    text: colors.ink900,
    muted: colors.ink500,
    border: colors.ink200,
    input: colors.white,
  }), [locationMode, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
