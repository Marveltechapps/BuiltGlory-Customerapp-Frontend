import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL } from '../api/config';
import { getAccessToken } from '../lib/session';

const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

/** Subscribe to `records:changed` for the signed-in customer. Returns an unsubscribe function. */
export function subscribeRecords(onChange: () => void) {
  const token = getAccessToken();
  if (!token) return () => undefined;
  const socket: Socket = io(`${origin}/chat`, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  socket.on('records:changed', onChange);
  socket.on('catalog:changed', onChange);
  return () => {
    socket.off('records:changed', onChange);
    socket.off('catalog:changed', onChange);
    socket.disconnect();
  };
}

/** Fires when the API says this customer's own profile (e.g. KYC status) changed. */
export function subscribeProfile(onChange: () => void) {
  const token = getAccessToken();
  if (!token) return () => undefined;
  const socket: Socket = io(`${origin}/chat`, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  const handler = (payload?: { resources?: string[] }) => {
    if (payload?.resources?.includes('profile')) onChange();
  };
  socket.on('records:changed', handler);
  return () => {
    socket.off('records:changed', handler);
    socket.disconnect();
  };
}

/** Refetch listings when Master Sheet / admin publishes catalog changes (signed-in). */
export function subscribeCatalog(onChange: () => void) {
  return subscribeRecords(onChange);
}
