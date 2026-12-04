import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { deletePushToken, putPushToken } from './me.service';
import { readJson, STORAGE_KEYS, writeJson } from '../utils/storage';

type RemoteMessage = Parameters<Parameters<typeof onMessage>[1]>[0];

const CHANNEL_ID = 'default';
const seen = new Set<string>();

export type PushData = Record<string, string>;

type OpenPush = (data: PushData) => void;

let openPush: OpenPush | null = null;

export function setPushOpenHandler(handler: OpenPush | null) {
  openPush = handler;
}

function dataOf(message: RemoteMessage | null | undefined): PushData {
  const raw = message?.data || {};
  const out: PushData = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value != null) out[key] = String(value);
  }
  return out;
}

function messageKey(message: RemoteMessage): string {
  return message.messageId || `${message.sentTime || ''}:${dataOf(message).notificationId || ''}:${message.notification?.title || ''}`;
}

export async function ensureNotificationChannel() {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Builtglory',
    importance: AndroidImportance.HIGH,
  });
}

async function allowNotifications(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  if (Platform.Version < 33) return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS, {
    title: 'Notifications',
    message: 'Builtglory sends alerts for visits, offers, and listing updates.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** Show a tray notification only while the app is open. Background and killed delivery is the FCM notification payload. */
export async function showForegroundNotification(message: RemoteMessage) {
  const key = messageKey(message);
  if (!key || seen.has(key)) return;
  seen.add(key);
  const data = dataOf(message);
  const title = message.notification?.title || data.title || 'Builtglory';
  const body = message.notification?.body || data.body || '';
  await ensureNotificationChannel();
  await notifee.displayNotification({
    id: key.slice(0, 40),
    title,
    body,
    data,
    android: {
      channelId: CHANNEL_ID,
      pressAction: { id: 'default' },
    },
  });
}

async function publishToken(token: string) {
  await writeJson(STORAGE_KEYS.fcmToken, token);
  await putPushToken({ token, platform: 'android' });
}

export async function registerPushToken() {
  const allowed = await allowNotifications();
  if (!allowed) return;
  const service = getMessaging();
  await registerDeviceForRemoteMessages(service);
  const token = await getToken(service);
  if (token) await publishToken(token);
}

export async function unregisterPushToken() {
  const token = await readJson<string>(STORAGE_KEYS.fcmToken, '');
  if (token) {
    try {
      await deletePushToken(token);
    } catch {
      // The session may already be gone. Drop the local copy either way.
    }
  }
  await writeJson(STORAGE_KEYS.fcmToken, '');
  try {
    await deleteToken(getMessaging());
  } catch {
    // A missing native token should not block logout.
  }
}

function openMessage(message: RemoteMessage | null) {
  if (!message) return;
  const key = messageKey(message);
  if (key) seen.add(key);
  openPush?.(dataOf(message));
}

export function startPush(): () => void {
  const service = getMessaging();
  void ensureNotificationChannel();
  void registerPushToken().catch(() => undefined);
  const unsubRefresh = onTokenRefresh(service, token => {
    void publishToken(token).catch(() => undefined);
  });
  const unsubMessage = onMessage(service, message => {
    void showForegroundNotification(message);
  });
  const unsubOpen = onNotificationOpenedApp(service, openMessage);
  void getInitialNotification(service).then(openMessage);
  const unsubNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    const data = detail.notification?.data;
    if (!data) return;
    const out: PushData = {};
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') out[key] = value;
    }
    openPush?.(out);
  });
  return () => {
    unsubRefresh();
    unsubMessage();
    unsubOpen();
    unsubNotifee();
  };
}
