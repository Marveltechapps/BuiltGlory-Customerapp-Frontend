import { mapProperty } from '../src/api/mappers';
import type { PropertyApi } from '../src/api/types';
import { galleryFor, isPhotoUrl } from '../src/utils/photos';
import { advantagesFor, nearbyFor } from '../src/utils/propertyInsights';

const api = (over: Partial<PropertyApi> = {}): PropertyApi => ({ _id: 'x1', title: 'Test home', type: 'apartment', status: 'available', price: 9000000, specs: { bhk: 3, builtUpArea: 1500 }, ...over } as PropertyApi);
const A = 'https://cdn.test/a.jpg', B = 'https://cdn.test/b.jpg', C = 'https://cdn.test/c.jpg';

describe('listing photos', () => {
  test('the cover leads unless it is already one of the photos', () => {
    expect(mapProperty(api({ media: { coverPhoto: C, photos: [A, B] } })).images).toEqual([C, A, B]);
    expect(mapProperty(api({ media: { coverPhoto: A, photos: [A, B] } })).images).toEqual([A, B]);
    expect(mapProperty(api({ media: { coverPhoto: C } })).images).toEqual([C]);
  });
  test('the gallery uses the listing photos, and samples only when there are none', () => {
    expect(galleryFor(mapProperty(api({ media: { photos: [A, B] } })))).toEqual([A, B]);
    const samples = galleryFor(mapProperty(api()));
    expect(samples).toHaveLength(5);
    expect(samples.some(isPhotoUrl)).toBe(false);
  });
});

describe('rating', () => {
  test('reads the { average, count } object, to one decimal', () => {
    expect(mapProperty(api({ rating: { average: 4.46, count: 12 } })).rating).toBe(4.5);
    expect(mapProperty(api({ rating: { average: null, count: 0 } })).rating).toBe(0);
    expect(mapProperty(api({ rating: null })).rating).toBe(0);
    expect(mapProperty(api()).rating).toBe(0);
  });
  test('only a rated listing gets the rating advantage', () => {
    const titles = (p: PropertyApi) => advantagesFor(mapProperty(p)).map(x => x.title);
    expect(titles(api({ rating: { average: 4.6, count: 3 } }))).toContain('Rated 4.6 / 5');
    expect(titles(api()).some(t => t.startsWith('Rated'))).toBe(false);
  });
});

describe('nearby places', () => {
  test('sorted nearest first, with an icon per type', () => {
    const near = nearbyFor(mapProperty(api({ nearbyPlaces: [
      { name: 'City Mall', type: 'mall', distance: '2.5 km' },
      { name: 'Metro', type: 'metro', distanceKm: 1.2 },
      { name: 'School', type: 'school', distance: '800 m' },
    ] })));
    expect(near.map(n => [n.label, n.distance, n.icon])).toEqual([['School', '800 m', 'school'], ['Metro', '1.2 km', 'train-front'], ['City Mall', '2.5 km', 'shopping-bag']]);
  });
  test('a place without a name or a distance is left out', () => {
    expect(nearbyFor(mapProperty(api({ nearbyPlaces: [{ name: 'Park', type: 'park' }, { name: '', distance: '1 km' }] })))).toEqual([]);
    expect(nearbyFor(mapProperty(api()))).toEqual([]);
  });
});
