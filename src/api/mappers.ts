import type { Property } from '../types/property';
import type { PropertyApi, PropertyTypeEnum } from './types';

/** UI catalog ids (PROPERTY_TYPES) ↔ backend enum values. */
const UI_TO_API_TYPE: Record<string, PropertyTypeEnum> = {
  plot: 'plot',
  apartment: 'apartment',
  villa: 'villa',
  residential: 'residential',
  commercial: 'commercial',
  land: 'land',
  fractional: 'fractional',
  '3d-print': '3d_printing',
  '3d_printing': '3d_printing',
  organic: 'organic_home',
  organic_home: 'organic_home',
  'ceo-mansion': 'ceo_mansion',
  ceo_mansion: 'ceo_mansion',
  holiday: 'holiday_home',
  holiday_home: 'holiday_home',
  farmhouse: 'farmhouse',
  nri: 'nri',
  interior: 'interior',
};

const API_TO_UI_TYPE: Record<string, string> = {
  plot: 'plot',
  apartment: 'apartment',
  villa: 'villa',
  residential: 'residential',
  commercial: 'commercial',
  land: 'land',
  fractional: 'fractional',
  '3d_printing': '3d-print',
  organic_home: 'organic',
  ceo_mansion: 'ceo-mansion',
  holiday_home: 'holiday',
  farmhouse: 'farmhouse',
  nri: 'nri',
  interior: 'interior',
};

/** Map a UI property-type id (e.g. `3d-print`) to the backend enum (`3d_printing`). */
export function mapPropertyTypeId(uiOrApiId: string): PropertyTypeEnum {
  return UI_TO_API_TYPE[uiOrApiId] || uiOrApiId;
}

/** Map a backend type enum to the UI catalog id. */
export function mapPropertyTypeToUi(apiType: string): string {
  return API_TO_UI_TYPE[apiType] || apiType;
}

function ordinalFloor(n: number): string {
  const abs = Math.abs(n);
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (abs % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function formatFloor(
  floor: string | number | null | undefined,
  totalFloors: number | null | undefined,
): string {
  if (floor === null || floor === undefined || floor === '') {
    return totalFloors ? `of ${totalFloors}` : '—';
  }
  if (typeof floor === 'string' && Number.isNaN(Number(floor))) {
    return totalFloors ? `${floor} of ${totalFloors}` : floor;
  }
  const n = Number(floor);
  if (Number.isNaN(n)) return String(floor);
  const label = ordinalFloor(n);
  return totalFloors ? `${label} of ${totalFloors}` : label;
}

function relativeFrom(iso?: string): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = Date.now() - then;
  if (diffMs < 0) return 'just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ago`;
}

function badgeFor(api: PropertyApi): string {
  if (api.isUpcoming) return 'Upcoming';
  if (api.status === 'sold') return 'Sold';
  return 'For Sale';
}

/** A listing offer needs a label; an offer price only counts when it is below the list price. */
function mapOffer(o: PropertyApi['offer'], price: number): Property['offer'] {
  const label = o?.label?.trim();
  if (!o || !label) return undefined;
  const offerPrice = Number(o.price) > 0 && Number(o.price) < price ? Number(o.price) : undefined;
  return { label, price: offerPrice, perk: o.perk || undefined, note: o.note || undefined, until: o.until || undefined };
}

/** Average rating to one decimal; 0 means nobody has rated the listing yet. */
function mapRating(r: PropertyApi['rating']): number {
  const avg = Number(typeof r === 'object' ? r?.average : r);
  return avg > 0 ? Math.round(avg * 10) / 10 : 0;
}

/** Positive number from a sheet value such as 1200 or "1,200 sqft"; 0 otherwise. */
function sheetNumber(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const link = (v: string | null | undefined) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export function mapProperty(api: PropertyApi): Property {
  const specs = api.specs || {};
  const address = api.address || {};
  const media = api.media || {};
  const metrics = api.metrics || {};
  // Same order as the web app's propertyArea: built-up, carpet, plot, then a plain area column.
  const area = sheetNumber(specs.builtUpArea) || sheetNumber(specs.carpetArea) || sheetNumber(specs.plotArea) || sheetNumber(specs.area);
  const price = Number(api.price) || 0;
  // Same order as the web app: the cover leads when it is not already one of the photos.
  const ownPhotos = (media.photos || []).filter(Boolean);
  const photos = media.coverPhoto && !ownPhotos.includes(media.coverPhoto) ? [media.coverPhoto, ...ownPhotos] : ownPhotos;

  // Legal verification set by the Builtglory team (web isVerified; backs the `verified=true` list filter).
  const verified = api.isVerified === true || api.verification?.isVerified === true;

  return {
    id: api._id,
    title: api.title || '',
    price,
    type: mapPropertyTypeToUi(api.type || ''),
    bhk: sheetNumber(specs.bhk),
    area,
    floor: formatFloor(specs.floor, specs.totalFloors),
    flatNo: specs.unitNo ? String(specs.unitNo) : '—',
    location: address.locality || address.line1 || '',
    city: address.city || '',
    latitude: typeof address.latitude === 'number' ? address.latitude : null,
    longitude: typeof address.longitude === 'number' ? address.longitude : null,
    images: photos,
    amenities: api.amenities || [],
    verified,
    negotiable: Boolean(api.isNegotiable),
    views: metrics.views || 0,
    enquiries: metrics.enquiries || 0,
    posted: relativeFrom(api.createdAt),
    rating: mapRating(api.rating),
    sqftPrice: area > 0 ? Math.round(price / area) : 0,
    builder: api.builder || (typeof specs.builderName === 'string' ? specs.builderName : ''),
    desc: api.description || '',
    badge: badgeFor(api),
    launchDate: api.launchDate || undefined,
    soldOut: api.status === 'sold',
    soldOn: api.soldAt || undefined,
    facing: specs.facing || undefined,
    furnishing: specs.furnishing || undefined,
    propertyAge: specs.propertyAge || undefined,
    parking: typeof specs.parking === 'number' ? specs.parking : undefined,
    totalFloors: typeof specs.totalFloors === 'number' ? specs.totalFloors : undefined,
    highlights: api.highlights?.length ? api.highlights : undefined,
    offer: mapOffer(api.offer, price),
    nearbyPlaces: api.nearbyPlaces?.length ? api.nearbyPlaces : undefined,
    referenceId: api.referenceId || undefined,
    status: api.status || undefined,
    featured: Boolean(api.isFeatured),
    specs,
    advantages: api.advantages || undefined,
    videoUrl: link(media.videoUrl),
    droneImageUrl: link(media.droneImageUrl),
    droneVideoUrl: link(media.droneVideoUrl),
    tour3dUrl: link(media.tour3dUrl),
    floorPlanUrl: link(media.floorPlanUrl),
  };
}

export function mapProperties(list: PropertyApi[] | null | undefined): Property[] {
  if (!list?.length) return [];
  return list.map(mapProperty);
}
