// Photo library from the design: AI-generated sample photos bundled with the app
// (the same set as the web app, except p11, p13 and p14: modern stock homes from its public/banners). The same tag always resolves to the same photo.
// Sample images only: shown when a listing has no photos of its own.
import type { ImageSourcePropType } from 'react-native';

const PHOTOS = {
  p1: require('../../assets/images/photos/p1.jpg'),
  p2: require('../../assets/images/photos/p2.jpg'),
  p3: require('../../assets/images/photos/p3.jpg'),
  p4: require('../../assets/images/photos/p4.jpg'),
  p5: require('../../assets/images/photos/p5.jpg'),
  p6: require('../../assets/images/photos/p6.jpg'),
  p7: require('../../assets/images/photos/p7.jpg'),
  p8: require('../../assets/images/photos/p8.jpg'),
  p9: require('../../assets/images/photos/p9.jpg'),
  p10: require('../../assets/images/photos/p10.jpg'),
  p11: require('../../assets/images/photos/p11.jpg'),
  p12: require('../../assets/images/photos/p12.jpg'),
  p13: require('../../assets/images/photos/p13.jpg'),
  p14: require('../../assets/images/photos/p14.jpg'),
  p15: require('../../assets/images/photos/p15.jpg'),
  'in-living': require('../../assets/images/photos/in_living.jpg'),
  'in-bedroom': require('../../assets/images/photos/in_bedroom.jpg'),
  'in-kitchen': require('../../assets/images/photos/in_kitchen.jpg'),
  'in-bath': require('../../assets/images/photos/in_bath.jpg'),
  nri: require('../../assets/images/photos/nri.jpg'),
  senior: require('../../assets/images/photos/senior.jpg'),
} as const;

export type PhotoKey = keyof typeof PHOTOS;

/** Poster frame of the design's home hero video. */
export const HERO_POSTER: ImageSourcePropType = require('../../assets/images/photos/hero_poster.jpg');
/** Organic banner photo: Home hero slide 1 and the OR-01 Organic hero (poster frame of the design's organic video). */
export const ORGANIC_HERO: ImageSourcePropType = require('../../assets/images/photos/organic_hero.jpg');

export const INTERIORS: PhotoKey[] = ['in-living', 'in-bedroom', 'in-kitchen', 'in-bath'];
const OUTDOOR: PhotoKey[] = ['p3', 'p7', 'p8', 'p4', 'p14'];
const POOL: PhotoKey[] = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', ...INTERIORS];

/** Category tile photo per property type (B-01, SL-03, Home, Search). */
export const CAT_IMG: Record<string, PhotoKey> = {
  plot: 'p3', apartment: 'p1', villa: 'p2', commercial: 'p4', land: 'p8', fractional: 'p9', '3d-print': 'p10', organic: 'p11',
  'ceo-mansion': 'p12', holiday: 'p13', farmhouse: 'p14', nri: 'nri', senior: 'senior', interior: 'p15',
};

/** djb2 hash, identical to the design's hashTag. */
export function hashTag(t: unknown): number {
  const s = String(t ?? '');
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

const isKey = (k: string): k is PhotoKey => Object.prototype.hasOwnProperty.call(PHOTOS, k);

/** A tag that names a photo (p1…p15, in-living, nri, senior) shows that photo; any other tag gets a stable pick. */
export function photoFor(tag: unknown): ImageSourcePropType {
  const key = String(tag ?? '');
  return PHOTOS[isKey(key) ? key : POOL[hashTag(key) % POOL.length]];
}

/** Category photo for a property type id. */
export function catPhoto(type: string): ImageSourcePropType {
  return PHOTOS[CAT_IMG[type] || 'p1'];
}

/** True for a real photo address (API URL or a file picked on the phone), false for a sample-photo tag. */
export const isPhotoUrl = (s: string): boolean => /^(https?|file|content|data):/i.test(s);

/** The listing's own photos. With none: sample tags, exterior first, then rooms (homes) or outdoor shots (plots, land, commercial). */
export function galleryFor(p: { id: string; bhk?: number | null; type?: string; images?: string[] }): string[] {
  if (p.images?.length) return p.images;
  const isHome = (p.bhk ?? 0) > 0 && !['plot', 'land', 'commercial'].includes(String(p.type));
  return [p.id, ...(isHome ? INTERIORS : OUTDOOR.filter(k => k !== p.id).slice(0, 4))];
}
