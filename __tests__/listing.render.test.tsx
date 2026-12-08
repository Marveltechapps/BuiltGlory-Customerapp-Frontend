/** The live listing screens show the listing's own photos, rating, nearby places and real profile counts. */
import React from 'react';
import { Image } from 'react-native';
import ReactTestRenderer, { act, type ReactTestRenderer as Tree } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { mapProperty } from '../src/api/mappers';
import type { PropertyApi } from '../src/api/types';
import { PropertyCard } from '../src/components/PropertyCard';
import { AuthProvider } from '../src/context/AuthContext';
import { jEnquire } from '../src/context/journeyStore';
import type { ScreenProps } from '../src/navigation/types';
import { PropertyDetailScreen } from '../src/screens/buy/PropertyDetailScreen';
import { AdvantagesScreen, LocationScreen } from '../src/screens/buy/PropertyInfoScreens';
import { ProfileScreen } from '../src/screens/profile/ProfileScreens';

const photos = [1, 2, 3].map(n => `https://cdn.test/${n}.jpg`);
const api = { _id: 'x1', title: 'Test home', type: 'apartment', status: 'available', price: 9000000, specs: { bhk: 3, builtUpArea: 1500 }, address: { locality: 'Adyar', city: 'Chennai' } } as PropertyApi;
const listing = mapProperty({ ...api, media: { photos }, rating: { average: 4.6, count: 8 }, nearbyPlaces: [{ name: 'Adyar Metro', type: 'metro', distanceKm: 1.2 }] });
const bare = mapProperty(api);

const props = (over: Partial<ScreenProps> = {}) => ({
  go: jest.fn(), back: jest.fn(), jump: jest.fn(), onNav: jest.fn(), onGuest: jest.fn(), signIn: jest.fn(), toggleFav: jest.fn(),
  fav: new Set<string>(), guest: false, ctx: { p: listing }, ...over,
} as unknown as ScreenProps);

const trees: Tree[] = [];
const mount = async (el: React.ReactElement) => {
  let t!: Tree;
  await act(async () => {
    t = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <AuthProvider>{el}</AuthProvider>
      </SafeAreaProvider>,
    );
  });
  trees.push(t);
  return t;
};
const uris = (t: Tree) => [...new Set(t.root.findAllByType(Image).map(i => (i.props.source as { uri?: string })?.uri).filter(u => u?.startsWith('https://cdn.test')))];
const text = (t: Tree) => JSON.stringify(t.toJSON());

beforeEach(() => {
  jest.useFakeTimers();
  globalThis.fetch = jest.fn(async () => ({ ok: false, status: 503, headers: { get: () => null }, text: async () => '{}', json: async () => ({}) })) as unknown as typeof fetch;
});
afterEach(async () => {
  await act(async () => { trees.splice(0).forEach(t => t.unmount()); });
  jest.useRealTimers();
});

test('cards show the cover photo, and a sample only when the listing has none', async () => {
  expect(uris(await mount(<PropertyCard p={listing} />))).toEqual([photos[0]]);
  const t = await mount(<PropertyCard p={bare} />);
  expect(uris(t)).toEqual([]);
  expect(t.root.findAllByType(Image).length).toBeGreaterThan(0);
});

test('the property page gallery is the listing photos', async () => {
  const t = await mount(<PropertyDetailScreen {...props()} />);
  expect(uris(t)).toEqual(photos);
  expect(t.root.findAll(n => n.props.accessibilityLabel === 'Open photo 3 of 3').length).toBeGreaterThan(0);
});

test('nearby places and rating appear when the listing has them', async () => {
  const near = text(await mount(<LocationScreen {...props()} />));
  expect(near).toContain('Adyar Metro');
  expect(near).toContain('1.2 km');
  expect(text(await mount(<AdvantagesScreen {...props()} />))).toContain('Rated 4.6 / 5');
  expect(text(await mount(<AdvantagesScreen {...props({ ctx: { p: bare } })} />))).not.toContain('Rated');
});

test('profile counts come from saved homes and enquiries', async () => {
  jEnquire(listing, {});
  const t = await mount(<ProfileScreen {...props({ fav: new Set(['a', 'b', 'c']) })} />);
  await act(async () => { jest.advanceTimersByTime(2000); });
  const count = (label: string) => t.root.findAll(n => typeof n.type === 'function' && (n.type as { name?: string }).name === 'CountUp')
    .find(n => JSON.stringify(n.parent?.props.children, (k, v) => (k.startsWith('_') ? undefined : v)).includes(`"${label}"`))?.props.to;
  expect([count('Saved'), count('Enquiries')]).toEqual([3, 1]);
});
