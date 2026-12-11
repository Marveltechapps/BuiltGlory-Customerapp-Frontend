import { decideColdStart, restorableStack } from './launch';

describe('decideColdStart', () => {
  test('a new install with no session opens onboarding once', () => {
    expect(decideColdStart({ onboardingSeen: false, hasRefreshToken: false, refresh: null, hasName: false })).toBe('onboarding');
  });

  test('a logged-out returning user opens login, not onboarding', () => {
    expect(decideColdStart({ onboardingSeen: true, hasRefreshToken: false, refresh: null, hasName: false })).toBe('login');
  });

  test('a valid session with a name opens home', () => {
    expect(decideColdStart({ onboardingSeen: true, hasRefreshToken: true, refresh: 'ok', hasName: true })).toBe('home');
  });

  test('a valid session without a name finishes profile setup', () => {
    expect(decideColdStart({ onboardingSeen: true, hasRefreshToken: true, refresh: 'ok', hasName: false })).toBe('profileSetup');
  });

  test('an offline refresh keeps the signed-in user on home', () => {
    expect(decideColdStart({ onboardingSeen: true, hasRefreshToken: true, refresh: 'offline', hasName: true })).toBe('home');
  });

  test('a rejected refresh opens login', () => {
    expect(decideColdStart({ onboardingSeen: false, hasRefreshToken: true, refresh: 'unauthorized', hasName: true })).toBe('login');
  });
});

describe('restorableStack', () => {
  test('does not reopen a previous tab, detail screen, or empty stack after login or a cold start', () => {
    expect(restorableStack(['home', 'profile'])).toBe(false);
    expect(restorableStack(['home', 'buyTypes'])).toBe(false);
    expect(restorableStack(['home', 'propertyDetail'])).toBe(false);
    expect(restorableStack([])).toBe(false);
  });
});
