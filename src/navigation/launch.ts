export type ColdStart =
  | 'home'
  | 'login'
  | 'onboarding'
  | 'profileSetup';

export type RefreshOutcome = 'ok' | 'unauthorized' | 'offline';

/**
 * Saved stacks are never reopened. Login and cold start always land on Home,
 * including a previous tab, a deep link, or a screen left open on another launch.
 */
export function restorableStack(_names: string[]): boolean {
  return false;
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
