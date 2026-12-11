import type { PropertyView } from '../interfaces/PropertyView';
import type { Property } from '../types/property';
import { propertyTypeLabel } from '../config/catalog';
import { timeAgo } from './format';

type ListingSource = {
  _id: string;
  referenceId?: string | null;
  title: string;
  type: string;
  status?: string;
  price?: number;
  specs?: Record<string, unknown>;
  media?: {
    photos?: Array<string | null | undefined>;
    coverPhoto?: string | null;
    floorPlanUrl?: string | null;
    videoUrl?: string | null;
    droneVideoUrl?: string | null;
    droneImageUrl?: string | null;
    tour3dUrl?: string | null;
  };
  address?: {
    locality?: string | null;
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  amenities?: string[];
  highlights?: string[];
  description?: string;
  isNegotiable?: boolean;
  isVerified?: boolean;
  verification?: { isVerified?: boolean } | null;
  isFeatured?: boolean;
  isUpcoming?: boolean;
  launchDate?: string | null;
  metrics?: { views?: number; enquiries?: number; savedCount?: number };
  createdAt?: string | null;
  soldAt?: string | null;
  advantages?: { investment?: string[]; location?: string[]; connectivity?: string[] };
  nearbyPlaces?: PropertyView['nearbyPlaces'];
  savedByUsers?: Array<string | { toString(): string }>;
};

const num = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n =
    typeof value === 'number'
      ? value
      : Number(String(value).replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const str = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s ? s : null;
};

/** Area from the property specs, preferring built-up → carpet → plot → generic area. */
export function areaOf(specs: Record<string, unknown> = {}): number | null {
  return (
    num(specs.builtUpArea) ??
    num(specs.carpetArea) ??
    num(specs.plotArea) ??
    num(specs.area) ??
    num(specs.totalArea)
  );
}

function floorOf(specs: Record<string, unknown>): string | null {
  const floor = str(specs.floor);
  const total = str(specs.totalFloors ?? specs.floors);
  if (floor && total) return `${floor} of ${total}`;
  return floor ?? (total ? `G+${Math.max(Number(total) - 1, 0)}` : null);
}

function asListing(input: ListingSource | Property): ListingSource {
  if (!('flatNo' in input)) return input;
  return {
    _id: input._id || input.id,
    title: input.title,
    type: input.type,
    status: input.badge,
    price: input.price,
    address: {
      city: input.city,
      locality: input.location,
      latitude: input.latitude,
      longitude: input.longitude,
    },
    amenities: input.amenities,
    highlights: input.highlights,
    specs: input.specs,
    media: {
      photos: input.images,
      floorPlanUrl: input.floorPlanUrl,
      videoUrl: input.videoUrl,
      droneVideoUrl: input.droneVideoUrl,
      droneImageUrl: input.droneImageUrl,
      tour3dUrl: input.tour3dUrl,
    },
    advantages: input.advantages,
    description: input.desc,
    isNegotiable: input.negotiable,
    isVerified: input.verified,
    isFeatured: input.featured,
    createdAt: input.createdAt,
    soldAt: input.soldAt,
  };
}

export function toPropertyView(input: ListingSource | Property): PropertyView {
  const p = asListing(input);
  const specs = (p.specs ?? {}) as Record<string, unknown>;
  const area = areaOf(specs);
  const bhkRaw = str(specs.bhk);
  const bhk = bhkRaw ? num(bhkRaw) : null;
  const photos = (p.media?.photos ?? []).filter((item): item is string => Boolean(item));
  const cover = p.media?.coverPhoto;
  const images = cover ? [cover, ...photos.filter(u => u !== cover)] : photos;
  const a = p.address ?? {};
  return {
    id: p._id,
    referenceId: p.referenceId || p._id,
    title: p.title,
    type: p.type,
    typeTag: p.type.replace(/_/g, ' '),
    typeLabel: propertyTypeLabel(p.type),
    status: p.status || 'available',
    price: p.price || 0,
    pricePerSqft: area && p.price ? Math.round(p.price / area) : null,
    bhk,
    bhkLabel: bhkRaw,
    area,
    floor: floorOf(specs),
    age: str(specs.age ?? specs.propertyAge),
    facing: str(specs.facing),
    furnishing: str(specs.furnishing ?? specs.furnish),
    location: a.locality || a.line1 || a.city || '',
    city: a.city || '',
    fullAddress: [a.line1, a.line2, a.locality, a.city, a.state, a.pincode]
      .filter(Boolean)
      .join(', '),
    latitude: typeof a.latitude === 'number' ? a.latitude : null,
    longitude: typeof a.longitude === 'number' ? a.longitude : null,
    images,
    amenities: p.amenities ?? [],
    highlights: p.highlights ?? [],
    description: p.description ?? '',
    // Same flag as the backend's `verified=true` list filter (verification.isVerified).
    verified: p.isVerified === true || p.verification?.isVerified === true,
    negotiable: Boolean(p.isNegotiable),
    featured: Boolean(p.isFeatured),
    upcoming: Boolean(p.isUpcoming),
    launchDate: p.launchDate ?? null,
    views: p.metrics?.views ?? 0,
    enquiries: p.metrics?.enquiries ?? 0,
    savedCount: p.metrics?.savedCount ?? 0,
    posted: timeAgo(p.createdAt),
    createdAt: p.createdAt ?? null,
    soldAt: p.soldAt ?? null,
    floorPlanUrl: p.media?.floorPlanUrl || null,
    videoUrl: p.media?.droneVideoUrl || p.media?.videoUrl || null,
    droneImageUrl: p.media?.droneImageUrl || null,
    tour3dUrl: p.media?.tour3dUrl || null,
    advantages: {
      investment: p.advantages?.investment ?? [],
      location: p.advantages?.location ?? [],
      connectivity: p.advantages?.connectivity ?? [],
    },
    nearbyPlaces: p.nearbyPlaces ?? [],
    savedByUsers: (p.savedByUsers ?? []).map(String),
  };
}

/** "3 BHK" / "Plot" style label used in enquiry headers. */
export function bhkOrType(p: PropertyView): string {
  return p.bhk ? `${p.bhk} BHK` : p.typeLabel;
}

/** "Adyar, Chennai" */
export function placeLabel(p: Pick<PropertyView, 'location' | 'city'>): string {
  return [p.location, p.city]
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join(', ');
}
