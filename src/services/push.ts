import notifee, { AndroidImportance, AndroidStyle, EventType, type Event as NotifeeEvent } from '@notifee/react-native';
import {
  AuthorizationStatus,
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission,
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
  if (Platform.OS === 'ios') {
    // iOS shows nothing until the user grants alert permission (provisional counts as quiet delivery).
    const status = await requestPermission(getMessaging());
    return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
  }
  if (Platform.OS !== 'android') return false;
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
  const image = message.notification?.android?.imageUrl || data.image || undefined;
  await ensureNotificationChannel();
  await notifee.displayNotification({
    id: key.slice(0, 40),
    title,
    body,
    data,
    android: {
      channelId: CHANNEL_ID,
      smallIcon: 'ic_notification',
      color: '#1259D4',
      pressAction: { id: 'default' },
      ...(image ? { largeIcon: image, style: { type: AndroidStyle.BIGPICTURE as const, picture: image } } : {}),
    },
    ios: { sound: 'default', foregroundPresentationOptions: { banner: true, list: true, sound: true, badge: true } },
  });
}

async function publishToken(token: string) {
  await writeJson(STORAGE_KEYS.fcmToken, token);
  await putPushToken({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
}

/** Data of a notifee notification (one this app displayed while in the foreground). */
function notifeeData(data: Record<string, unknown> | undefined): PushData | null {
  if (!data) return null;
  const out: PushData = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

/**
 * notifee background events (index.js): a tap on a foreground-displayed notification after the app went
 * to the background. With the app still alive the open handler is registered and navigates now; after a
 * kill, startPush picks the tap up from notifee.getInitialNotification instead.
 */
export async function onNotifeeBackgroundEvent({ type, detail }: NotifeeEvent) {
  if (type !== EventType.PRESS) return;
  const data = notifeeData(detail.notification?.data);
  if (data) openPush?.(data);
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
  await dropLocalPushToken();
}

/**
 * Forget this device's FCM token without calling the API (expired session: the request would 401).
 * Deleting the native token stops delivery to it; the next sign-in registers a fresh one.
 */
export async function dropLocalPushToken() {
  await writeJson(STORAGE_KEYS.fcmToken, '');
  try {
    await deleteToken(getMessaging());
  } catch {
    // A missing native token should not block sign-out.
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
  // Cold start from an FCM tray notification (app killed) …
  void getInitialNotification(service).then(openMessage).catch(() => undefined);
  // … or from a notifee notification shown while the app was open, then tapped after it was killed / backgrounded.
  void notifee.getInitialNotification().then(initial => {
    const data = notifeeData(initial?.notification?.data);
    if (data) openPush?.(data);
  }).catch(() => undefined);
  const unsubNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    const data = notifeeData(detail.notification?.data);
    if (data) openPush?.(data);
  });
  return () => {
    unsubRefresh();
    unsubMessage();
    unsubOpen();
    unsubNotifee();
  };
}
