import { PermissionsAndroid, Platform } from 'react-native';

export interface GeoPosition {
  coords: { latitude: number; longitude: number };
}

interface GeoOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
}

interface GeoError {
  code?: number;
  message?: string;
}

interface GeolocationHandle {
  getCurrentPosition(
    success: (position: GeoPosition) => void,
    error?: (error: GeoError) => void,
    options?: GeoOptions,
  ): void;
}

export type LocationFailure = 'denied' | 'blocked' | 'disabled' | 'timeout' | 'unavailable';

export type LocationResult =
  | { ok: true; coords: { latitude: number; longitude: number } }
  | { ok: false; reason: LocationFailure };

export function locationFailureMessage(reason: LocationFailure): string {
  if (reason === 'blocked') return 'Location is blocked. Allow it in system settings, or enter the place manually.';
  if (reason === 'denied') return 'Location permission was denied. You can allow it or enter the place manually.';
  if (reason === 'disabled') return 'GPS is turned off. Turn on location, or enter the place manually.';
  if (reason === 'timeout') return 'The location request timed out. Check the network and try again, or enter the place manually.';
  return 'Current location is unavailable. Enter the place manually.';
}

function browserGeolocation(): GeolocationHandle | null {
  const host = globalThis as { navigator?: { geolocation?: GeolocationHandle } };
  return host.navigator?.geolocation ?? null;
}

function nativeGeolocation(): GeolocationHandle | null {
  try {
    const mod = require('@react-native-community/geolocation');
    return (mod?.default || mod) as GeolocationHandle;
  } catch {
    return null;
  }
}

async function allowNativeLocation(): Promise<'granted' | 'denied' | 'blocked'> {
  if (Platform.OS !== 'android') return 'granted';
  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, {
    title: 'Location',
    message: 'Builtglory uses your location to show nearby listings and pin a property address.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  if (granted === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
  return 'denied';
}

function failureFromError(error: GeoError): LocationFailure {
  if (error.code === 1) return 'denied';
  if (error.code === 2) return 'disabled';
  if (error.code === 3) return 'timeout';
  return 'unavailable';
}

/** GPS reading with a reason when permission, GPS, or the network prevents it. */
export async function readLocation(options?: GeoOptions): Promise<LocationResult> {
  const geo = browserGeolocation() || nativeGeolocation();
  if (!geo) return { ok: false, reason: 'unavailable' };
  const allowed = await allowNativeLocation().catch(() => 'denied' as const);
  if (allowed !== 'granted') return { ok: false, reason: allowed };
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (position) => resolve({
        ok: true,
        coords: { latitude: position.coords.latitude, longitude: position.coords.longitude },
      }),
      (error) => resolve({ ok: false, reason: failureFromError(error) }),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000, ...options },
    );
  });
}

/** Device GPS when the runtime provides it. Returns null when the user denies it or the device has no provider. */
export async function readCurrentPosition(options?: GeoOptions): Promise<GeoPosition | null> {
  const result = await readLocation(options);
  return result.ok ? { coords: result.coords } : null;
}

/** Browser and some WebView runtimes expose this. Native builds use readCurrentPosition. */
export function readGeolocation(): GeolocationHandle | null {
  return browserGeolocation() || nativeGeolocation();
}
