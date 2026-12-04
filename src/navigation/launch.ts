export type ColdStart =
  | 'home'
  | 'login'
  | 'onboarding'
  | 'profileSetup';

export type RefreshOutcome = 'ok' | 'unauthorized' | 'offline';

const ROOT_SCREENS = new Set(['home', 'buyTypes', 'sellType', 'profile', 'guestProfile']);

/** Tab-level screens are safe to restore. Detail screens need the object that was on the stack. */
export function restorableStack(names: string[]): boolean {
  return names.length > 0 && names[0] === 'home' && names.every(name => ROOT_SCREENS.has(name));
}

/**
 * Where a cold start should land.
 * A saved session is never sent back through onboarding because a refresh failed.
 */
export function decideColdStart(input: {
  onboardingSeen: boolean;
  hasRefreshToken: boolean;
  refresh: RefreshOutcome | null;
  hasName: boolean;
}): ColdStart {
  if (input.hasRefreshToken) {
    if (input.refresh === 'unauthorized') return 'login';
    if (input.refresh === 'ok' && !input.hasName) return 'profileSetup';
    return 'home';
  }
  return input.onboardingSeen ? 'login' : 'onboarding';
}
