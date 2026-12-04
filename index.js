/**
 * @format
 */

import notifee from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Notification messages already display in the tray while the app is backgrounded or killed.
// This handler stays registered so data messages are not dropped, without posting a second copy.
setBackgroundMessageHandler(getMessaging(), async () => {
  await notifee.createChannel({ id: 'default', name: 'Builtglory' });
});

AppRegistry.registerComponent(appName, () => App);
