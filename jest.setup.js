const mockMemory = new Map();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async key => (mockMemory.has(key) ? mockMemory.get(key) : null),
    setItem: async (key, value) => {
      mockMemory.set(key, value);
    },
    removeItem: async key => {
      mockMemory.delete(key);
    },
    clear: async () => {
      mockMemory.clear();
    },
    getAllKeys: async () => [...mockMemory.keys()],
  },
}));

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn(async () => undefined),
    displayNotification: jest.fn(async () => undefined),
    onForegroundEvent: jest.fn(() => jest.fn()),
    onBackgroundEvent: jest.fn(),
    getInitialNotification: jest.fn(async () => null),
    cancelAllNotifications: jest.fn(async () => undefined),
  },
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  AndroidStyle: { BIGPICTURE: 0, BIGTEXT: 1 },
  EventType: { PRESS: 1, DISMISSED: 0 },
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  },
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn(),
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
    requestAuthorization: jest.fn(),
    setRNConfiguration: jest.fn(),
  },
}));

jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(async () => {
    throw Object.assign(new Error('canceled'), { code: 'OPERATION_CANCELED' });
  }),
  types: { pdf: 'application/pdf', images: 'image/*' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: error => Boolean(error && error.code),
}));

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(async () => 'test-token'),
  deleteToken: jest.fn(async () => undefined),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  onTokenRefresh: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(async () => null),
  registerDeviceForRemoteMessages: jest.fn(async () => undefined),
  requestPermission: jest.fn(async () => 1),
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2, EPHEMERAL: 3 },
}));

jest.mock('react-native-video', () => {
  const { View } = require('react-native');
  const Video = props => require('react').createElement(View, props);
  return { __esModule: true, default: Video, ViewType: { TEXTURE: 0, SURFACE: 1, SURFACE_SECURE: 2 } };
});
