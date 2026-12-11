/**
 * @format
 */

import notifee, { AndroidImportance } from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { onNotifeeBackgroundEvent } from './src/services/push';

// Notification messages already display in the tray while the app is backgrounded or killed.
// This handler stays registered so data messages are not dropped, without posting a second copy.
// The channel is created HIGH here too: Android fixes a channel's importance when it is first created.
setBackgroundMessageHandler(getMessaging(), async () => {
  await notifee.createChannel({ id: 'default', name: 'Builtglory', importance: AndroidImportance.HIGH });
});

// Taps on notifications the app displayed itself (foreground), made after it went to the background.
notifee.onBackgroundEvent(onNotifeeBackgroundEvent);

AppRegistry.registerComponent(appName, () => App);
