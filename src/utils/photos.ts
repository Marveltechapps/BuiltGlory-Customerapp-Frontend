// Category / marketing tile photos bundled with the app. Listing galleries use API URLs only.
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

/** Named category / marketing tile key (p1…p15, in-living, nri, senior). Unknown tags fall back to apartment art. */
export function photoFor(tag: unknown): ImageSourcePropType {
  const key = String(tag ?? '');
  return PHOTOS[isKey(key) ? key : 'p1'];
}

/** Category photo for a property type id. */
export function catPhoto(type: string): ImageSourcePropType {
  return PHOTOS[CAT_IMG[type] || 'p1'];
}

/** True for a real photo address (API URL or a file picked on the phone). */
export const isPhotoUrl = (s: string): boolean => /^(https?|file|content|data):/i.test(s);

/** The listing's own photos only — never invent sample gallery tags. */
export function galleryFor(p: { images?: string[] }): string[] {
  return p.images?.length ? p.images : [];
}
