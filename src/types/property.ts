export type PropertyKind = 'apartment' | 'villa' | 'plot' | 'commercial' | string;

export type NearbyPlace = { label?: string; name?: string; km?: string | number; type?: string; distance?: string; distanceKm?: number | null; icon?: string };
export type PropertyStatus = 'available' | 'sold' | 'upcoming' | string;
export interface PropertyQuery {
  page?: number;
  limit?: number;
  type?: string;
  city?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  bhk?: string;
  verified?: boolean;
  negotiable?: boolean;
  possession?: string;
  furnishing?: string;
  facing?: string;
  propertyAge?: string;
  postedBy?: string;
  amenities?: string;
  sort?: string;
  recentlySold?: boolean;
  [key: string]: string | number | boolean | undefined;
}

export interface Property {
  id: string;
  _id?: string;
  createdAt?: string;
  soldAt?: string;
  media?: Array<{ url?: string }>;
  title: string;
  price: number;
  type: PropertyKind;
  bhk: number;
  area: number;
  floor: string;
  flatNo: string;
  location: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  images: string[];
  amenities: string[];
  verified: boolean;
  negotiable: boolean;
  views: number;
  enquiries: number;
  posted: string;
  rating: number;
  sqftPrice: number;
  builder: string;
  desc: string;
  badge: string;
  launchDate?: string;
  soldOut?: boolean;
  soldOn?: string;
  /** Listing facts from the API specs (shown on B-04 when present). */
  facing?: string;
  furnishing?: string;
  propertyAge?: string;
  parking?: number;
  totalFloors?: number;
  highlights?: string[];
  nearbyPlaces?: NearbyPlace[];
  /** Time-bound offer: badge label (and perk / note). */
  offer?: PropertyOffer;
  /** Master Sheet fields kept as uploaded (web parity). */
  referenceId?: string;
  status?: string;
  featured?: boolean;
  specs?: Record<string, unknown>;
  advantages?: { investment?: string[]; location?: string[]; connectivity?: string[] };
  videoUrl?: string;
  droneImageUrl?: string;
  droneVideoUrl?: string;
  tour3dUrl?: string;
  floorPlanUrl?: string;
}

export interface PropertyOffer {
  label: string;
  /** Offer price; when absent the offer is a perk (e.g. free rooftop solar). */
  price?: number;
  perk?: string;
  note?: string;
  until?: string;
}

export interface PropertyType {
  id: string;
  label: string;
  sub: string;
  icon: string;
}

export interface Spec {
  label: string;
  icon: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface SharedDoc {
  id: string;
  name: string;
  meta: string;
}

export interface FaqTopic {
  id: string;
  label: string;
  icon: string;
  /** Optional article count when known from published FAQ content. */
  count?: number;
}
