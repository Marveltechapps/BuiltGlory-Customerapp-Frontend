/**
 * Temporary listings and copy for UI preview while the backend is unavailable.
 * Screens keep their existing layout; only the data source is local.
 */
import type { AppConfigApi, PropertyApi, PropertyTypeEnum } from '../api/types';
import { FAQS } from './sampleData';

type LocalContent = {
  _id: string;
  slug: string;
  section: string;
  title: string;
  body?: string;
  excerpt?: string;
  category?: string;
  order?: number;
  publishedAt?: string;
};

/** When false, listings/config/content hit the live API (`src/api/config.ts`). Keep true only for offline UI preview. */
export const USE_LOCAL_SAMPLE = false;

export function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  const err = new Error('Aborted');
  err.name = 'AbortError';
  throw err;
}

export function localAppConfig(): AppConfigApi {
  return {
    versions: { current: '1.0.0', minimumSupported: '1.0.0', latest: '1.0.0' },
    storeUrls: { android: null, ios: null },
    maintenance: { enabled: false, message: '', expectedBackAt: null },
    featureFlags: {
      registration: true,
      kycRequired: false,
      showPrices: true,
      virtualTours: true,
      stagePayment: true,
      interior: true,
    },
    payment: { tokenAmount: 50000 },
    support: {
      phone: '+914412345678',
      supportEmail: 'support@builtglory.com',
      whatsappNumber: '+914412345678',
    },
    stats: { cities: 1, appRating: 4.8 },
  };
}

export const LOCAL_TRENDING = [
  'Adyar',
  'Velachery',
  'OMR',
  'ECR',
  'Anna Nagar',
  'Organic',
  'Villa',
  'Plot',
];

type ListingInput = {
  _id: string;
  title: string;
  type: PropertyTypeEnum;
  price: number;
  locality: string;
  latitude: number;
  longitude: number;
  bhk?: number;
  area: number;
  floor?: number | string;
  totalFloors?: number;
  plot?: boolean;
  upcoming?: boolean;
  sold?: boolean;
  featured?: boolean;
  negotiable?: boolean;
  rating?: number;
  amenities?: string[];
  facing?: string;
  furnishing?: string;
  propertyAge?: string;
  parking?: number;
  views?: number;
  enquiries?: number;
  createdAt?: string;
  launchDate?: string;
  offer?: PropertyApi['offer'];
  highlights?: string[];
  description?: string;
};

function listing(input: ListingInput): PropertyApi {
  return {
    _id: input._id,
    referenceId: `BG-${input._id.toUpperCase()}`,
    title: input.title,
    description:
      input.description ||
      `${input.title} in ${input.locality}, Chennai. A sample listing for UI preview.`,
    type: input.type,
    status: input.sold ? 'sold' : 'available',
    isFeatured: Boolean(input.featured),
    isUpcoming: Boolean(input.upcoming),
    isVerified: !input.sold,
    isNegotiable: Boolean(input.negotiable),
    launchDate: input.launchDate || null,
    price: input.price,
    address: {
      locality: input.locality,
      city: 'Chennai',
      state: 'Tamil Nadu',
      latitude: input.latitude,
      longitude: input.longitude,
    },
    specs: {
      bhk: input.bhk || 0,
      builtUpArea: input.plot ? null : input.area,
      plotArea: input.plot ? input.area : null,
      floor: input.floor ?? null,
      totalFloors: input.totalFloors,
      facing: input.facing || 'East',
      furnishing: input.furnishing || 'Semi-Furnished',
      propertyAge: input.propertyAge || '1–5 years',
      parking: input.parking ?? 1,
      unitNo: input.bhk ? 'A-204' : undefined,
    },
    amenities: input.amenities || ['Parking', 'Security'],
    highlights: input.highlights || ['Clear title', 'Verified by Builtglory'],
    metrics: { views: input.views ?? 180, enquiries: input.enquiries ?? 6 },
    builder: 'Builtglory',
    rating: input.rating ?? 4.4,
    offer: input.offer,
    soldAt: input.sold ? '2026-10-12T00:00:00.000Z' : null,
    createdAt: input.createdAt || '2026-11-20T00:00:00.000Z',
  };
}

const HOME_AMENITIES = ['Lift', 'Gym', 'Parking', 'Security', 'Power Backup'];

/** Sample catalogue. Ids p1–p15 match bundled photos. */
export const LOCAL_PROPERTIES: PropertyApi[] = [
  listing({
    _id: 'p1', title: 'Sunrise Heights', type: 'apartment', price: 8500000, locality: 'Adyar',
    latitude: 13.0012, longitude: 80.2565, bhk: 3, area: 1450, floor: 7, totalFloors: 12,
    featured: true, negotiable: true, rating: 4.7, amenities: HOME_AMENITIES, views: 420, enquiries: 18,
    createdAt: '2026-11-28T00:00:00.000Z',
    offer: { label: 'Festive offer', price: 8200000 },
  }),
  listing({
    _id: 'p2', title: 'Anna Nagar Courtyard Villa', type: 'villa', price: 24000000, locality: 'Anna Nagar',
    latitude: 13.085, longitude: 80.2101, bhk: 4, area: 3200, floor: 0, totalFloors: 2,
    featured: true, rating: 4.8, amenities: ['Garden', 'Parking', 'Security', 'Power Backup'],
    createdAt: '2026-11-18T00:00:00.000Z',
  }),
  listing({
    _id: 'p3', title: 'OMR Corner Plot', type: 'plot', price: 6500000, locality: 'OMR',
    latitude: 12.891, longitude: 80.2304, area: 2400, plot: true, featured: true, negotiable: true,
    rating: 4.5, amenities: ['Security'], facing: 'North', propertyAge: 'Under Construction',
    createdAt: '2026-11-12T00:00:00.000Z',
  }),
  listing({
    _id: 'p4', title: 'ECR Business Bay', type: 'commercial', price: 18000000, locality: 'ECR',
    latitude: 12.912, longitude: 80.251, area: 1800, floor: 3, totalFloors: 8, featured: true,
    rating: 4.6, amenities: ['Lift', 'Parking', 'Power Backup', 'CCTV'],
    createdAt: '2026-11-08T00:00:00.000Z',
  }),
  listing({
    _id: 'p5', title: 'Velachery Land Bank', type: 'land', price: 9500000, locality: 'Velachery',
    latitude: 12.9815, longitude: 80.221, area: 3600, plot: true, rating: 4.3,
    amenities: ['Security'], createdAt: '2026-10-30T00:00:00.000Z',
  }),
  listing({
    _id: 'p6', title: 'Adyar Organic Home', type: 'organic_home', price: 16000000, locality: 'Adyar',
    latitude: 13.006, longitude: 80.2578, bhk: 3, area: 1680, floor: 1, totalFloors: 2,
    featured: true, rating: 4.8, amenities: ['Garden', 'Solar', 'Parking', 'Rainwater'],
    createdAt: '2026-11-22T00:00:00.000Z',
  }),
  listing({
    _id: 'p7', title: 'ECR Grove Farmhouse', type: 'farmhouse', price: 21000000, locality: 'ECR',
    latitude: 12.905, longitude: 80.248, bhk: 4, area: 2800, floor: 0, totalFloors: 1,
    rating: 4.5, amenities: ['Garden', 'Parking', 'Security'],
    createdAt: '2026-11-02T00:00:00.000Z',
  }),
  listing({
    _id: 'p8', title: 'ECR Holiday House', type: 'holiday_home', price: 32000000, locality: 'ECR',
    latitude: 12.918, longitude: 80.255, bhk: 3, area: 2100, floor: 1, totalFloors: 2,
    featured: true, rating: 4.6, amenities: ['Pool', 'Garden', 'Parking', 'Wifi'],
    createdAt: '2026-11-15T00:00:00.000Z',
  }),
  listing({
    _id: 'p9', title: 'Velachery Share', type: 'fractional', price: 4200000, locality: 'Velachery',
    latitude: 12.978, longitude: 80.218, bhk: 2, area: 980, floor: 4, totalFloors: 10,
    rating: 4.2, amenities: ['Lift', 'Gym', 'Parking'],
    createdAt: '2026-10-22T00:00:00.000Z',
  }),
  listing({
    _id: 'p10', title: 'OMR Printed Home', type: '3d_printing', price: 11000000, locality: 'OMR',
    latitude: 12.887, longitude: 80.227, bhk: 3, area: 1520, floor: 0, totalFloors: 1,
    featured: true, rating: 4.6, amenities: ['Solar', 'Parking', 'Garden'],
    createdAt: '2026-11-25T00:00:00.000Z',
  }),
  listing({
    _id: 'p11', title: 'Anna Nagar Mansion', type: 'ceo_mansion', price: 85000000, locality: 'Anna Nagar',
    latitude: 13.0872, longitude: 80.212, bhk: 5, area: 3900, floor: 1, totalFloors: 3,
    featured: true, rating: 4.9, amenities: ['Lift', 'Pool', 'Gym', 'Garden', 'Parking', 'Security'],
    createdAt: '2026-11-29T00:00:00.000Z',
  }),
  listing({
    _id: 'p12', title: 'T. Nagar Interior Home', type: 'interior', price: 7200000, locality: 'T. Nagar',
    latitude: 13.0418, longitude: 80.2341, bhk: 2, area: 1100, floor: 2, totalFloors: 4,
    rating: 4.4, amenities: ['Parking', 'Power Backup'], furnishing: 'Furnished',
    createdAt: '2026-11-05T00:00:00.000Z',
  }),
  listing({
    _id: 'p13', title: 'Porur NRI Apartment', type: 'nri', price: 14000000, locality: 'Porur',
    latitude: 13.0358, longitude: 80.156, bhk: 3, area: 1600, floor: 6, totalFloors: 14,
    featured: true, rating: 4.5, amenities: HOME_AMENITIES,
    createdAt: '2026-11-11T00:00:00.000Z',
  }),
  listing({
    _id: 'p14', title: 'Nungambakkam Residency', type: 'residential', price: 9800000, locality: 'Nungambakkam',
    latitude: 13.0604, longitude: 80.2425, bhk: 3, area: 1280, floor: 5, totalFloors: 9,
    rating: 4.4, amenities: HOME_AMENITIES, createdAt: '2026-10-18T00:00:00.000Z',
  }),
  listing({
    _id: 'p15', title: 'Adyar Senior Apartment', type: 'apartment', price: 7600000, locality: 'Adyar',
    latitude: 13.0035, longitude: 80.254, bhk: 2, area: 1180, floor: 0, totalFloors: 5,
    rating: 4.6, amenities: ['Lift', 'Parking', 'Security', 'Power Backup'],
    createdAt: '2026-11-09T00:00:00.000Z',
  }),
  listing({
    _id: 'u1', title: 'Velachery Launch', type: 'apartment', price: 9100000, locality: 'Velachery',
    latitude: 12.984, longitude: 80.224, bhk: 3, area: 1500, floor: 8, totalFloors: 18,
    upcoming: true, featured: true, rating: 4.7, amenities: HOME_AMENITIES,
    launchDate: '2027-03-01', createdAt: '2026-12-01T00:00:00.000Z',
  }),
  listing({
    _id: 'u2', title: 'ECR Dune Villas', type: 'villa', price: 27500000, locality: 'ECR',
    latitude: 12.908, longitude: 80.252, bhk: 4, area: 3000, floor: 0, totalFloors: 2,
    upcoming: true, rating: 4.6, amenities: ['Garden', 'Pool', 'Parking'],
    launchDate: '2027-04-15', createdAt: '2026-12-02T00:00:00.000Z',
  }),
  listing({
    _id: 'u3', title: 'OMR Plot Release', type: 'plot', price: 5400000, locality: 'OMR',
    latitude: 12.884, longitude: 80.226, area: 1800, plot: true, upcoming: true,
    launchDate: '2027-02-01', createdAt: '2026-11-30T00:00:00.000Z',
  }),
  listing({
    _id: 'u4', title: 'Velachery Organic Launch', type: 'organic_home', price: 17500000, locality: 'Velachery',
    latitude: 12.976, longitude: 80.219, bhk: 3, area: 1700, floor: 1, totalFloors: 2,
    upcoming: true, amenities: ['Garden', 'Solar', 'Parking'],
    launchDate: '2027-05-01', createdAt: '2026-12-01T00:00:00.000Z',
  }),
  listing({
    _id: 'u5', title: 'Anna Nagar Workspaces', type: 'commercial', price: 22000000, locality: 'Anna Nagar',
    latitude: 13.083, longitude: 80.208, area: 2200, floor: 2, totalFloors: 6, upcoming: true,
    amenities: ['Lift', 'Parking', 'Power Backup'], launchDate: '2027-06-01',
    createdAt: '2026-11-27T00:00:00.000Z',
  }),
  listing({
    _id: 'u6', title: 'Porur Farmstead', type: 'farmhouse', price: 19000000, locality: 'Porur',
    latitude: 13.032, longitude: 80.158, bhk: 3, area: 2600, floor: 0, totalFloors: 1,
    upcoming: true, amenities: ['Garden', 'Parking'], launchDate: '2027-03-20',
    createdAt: '2026-11-26T00:00:00.000Z',
  }),
  listing({
    _id: 's1', title: 'T. Nagar Sold Home', type: 'apartment', price: 6900000, locality: 'T. Nagar',
    latitude: 13.0402, longitude: 80.233, bhk: 2, area: 1050, floor: 3, totalFloors: 5,
    sold: true, rating: 4.4, createdAt: '2026-08-01T00:00:00.000Z',
  }),
];

type ListQuery = Record<string, unknown>;

function num(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function text(value: unknown): string {
  return value === undefined || value === null ? '' : String(value);
}

function areaOf(p: PropertyApi): number {
  const specs = p.specs || {};
  return Number(specs.builtUpArea || specs.plotArea || specs.carpetArea || 0) || 0;
}

function bhkOf(p: PropertyApi): number {
  return Number(p.specs?.bhk) || 0;
}

function includesText(p: PropertyApi, q: string): boolean {
  const blob = [p.title, p.description, p.address?.locality, p.address?.city, p.type]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return blob.includes(q.toLowerCase());
}

function matchesBhk(p: PropertyApi, raw: string): boolean {
  const wants = raw.split(',').map(part => part.trim()).filter(Boolean);
  if (!wants.length) return true;
  const bhk = bhkOf(p);
  return wants.some(part => {
    const n = parseInt(part, 10);
    if (!Number.isFinite(n)) return false;
    if (n >= 5) return bhk >= 5;
    return bhk === n;
  });
}

export function queryLocalProperties(
  filters: ListQuery = {},
  signal?: AbortSignal,
): {
  items: PropertyApi[];
  meta: { page: number; limit: number; total: number; totalPages: number };
} {
  throwIfAborted(signal);
  let items = LOCAL_PROPERTIES.filter(p => {
    if (filters.recentlySold && p.status !== 'sold') return false;
    if (filters.upcoming && !p.isUpcoming) return false;
    if (filters.featured && !p.isFeatured) return false;
    if (filters.type && p.type !== text(filters.type)) return false;
    if (filters.city && (p.address?.city || '').toLowerCase() !== text(filters.city).toLowerCase()) return false;
    if (filters.locality && !includesText(p, text(filters.locality))) return false;
    if (filters.search && !includesText(p, text(filters.search))) return false;
    const minPrice = num(filters.minPrice);
    const maxPrice = num(filters.maxPrice);
    if (minPrice !== undefined && p.price < minPrice) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    const area = areaOf(p);
    const minArea = num(filters.minArea);
    const maxArea = num(filters.maxArea);
    if (minArea !== undefined && area < minArea) return false;
    if (maxArea !== undefined && area > maxArea) return false;
    if (filters.bhk && !matchesBhk(p, text(filters.bhk))) return false;
    if (filters.verified && !(p.isVerified || p.verified)) return false;
    if (filters.negotiable && !p.isNegotiable) return false;
    if (filters.facing && (p.specs?.facing || '').toLowerCase() !== text(filters.facing).toLowerCase()) return false;
    if (filters.furnishing && (p.specs?.furnishing || '').toLowerCase() !== text(filters.furnishing).toLowerCase()) return false;
    if (filters.amenities) {
      const wants = text(filters.amenities).split(',').map(part => part.trim().toLowerCase()).filter(Boolean);
      const have = (p.amenities || []).map(name => name.toLowerCase());
      if (!wants.every(name => have.includes(name))) return false;
    }
    return true;
  });

  const sort = text(filters.sort);
  items = [...items];
  if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
  else if (sort === 'oldest') items.sort((a, b) => Date.parse(a.createdAt || '') - Date.parse(b.createdAt || ''));
  else if (sort === 'newest') items.sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''));

  const total = items.length;
  const page = Math.max(1, num(filters.page) || 1);
  const limit = Math.max(1, num(filters.limit) || total || 1);
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export function localPropertyById(propertyId: string, signal?: AbortSignal): PropertyApi {
  throwIfAborted(signal);
  const found = LOCAL_PROPERTIES.find(p => p._id === propertyId);
  if (!found) {
    const err = new Error('Property not found');
    err.name = 'NotFoundError';
    throw err;
  }
  return found;
}

const LOCAL_CONTENT: LocalContent[] = [
  ...FAQS.map((faq, index) => ({
    _id: `faq-${index + 1}`,
    slug: `faq-${index + 1}`,
    section: 'faq',
    title: faq.q,
    body: faq.a,
    excerpt: faq.a,
    category: 'buying',
    order: index,
  })),
  {
    _id: 'legal-terms',
    slug: 'terms',
    section: 'legal',
    title: 'Builtglory Marketplace Agreement',
    body: 'Builtglory lists homes only after title and site checks. The price shown is the price you pay: there is no brokerage on a Builtglory listing.\n\nYour phone number, documents, and saved homes stay with Builtglory and are used to complete a visit, enquiry, or sale you start.\n\nThis preview uses sample listings stored on the phone. A completed sale still needs the Builtglory team once the service is connected.',
    category: 'legal',
    order: 0,
  },
  {
    _id: 'about-builtglory',
    slug: 'about-builtglory',
    section: 'about',
    title: 'About Builtglory',
    body: 'Builtglory is a verified home marketplace for Chennai. Every sample home in this preview is labelled so you can walk the buy, sell, and profile screens without a server.',
    excerpt: "India's verified real estate marketplace",
    category: 'about',
    order: 0,
  },
  {
    _id: 'news-adyar',
    slug: 'why-adyar',
    section: 'news',
    title: 'Why Adyar remains a sought-after residential pocket',
    excerpt: 'Limited supply and strong end-user demand keep Adyar active.',
    body: 'Adyar continues to draw families who want schools, the beach, and established streets within one neighbourhood. Sample prices in this preview are illustrative.',
    category: 'Market Update',
    publishedAt: '2026-11-20T00:00:00.000Z',
    order: 0,
  },
  {
    _id: 'news-omr',
    slug: 'omr-corridor',
    section: 'news',
    title: 'OMR corridor: plots and new launches',
    excerpt: 'The IT corridor still leads new plot and apartment launches.',
    body: 'New launches along OMR are concentrated near the main junctions. Use the upcoming section in the app to see how a launch card is presented.',
    category: 'Investment',
    publishedAt: '2026-11-12T00:00:00.000Z',
    order: 1,
  },
  {
    _id: 'offer-festive',
    slug: 'festive-offer',
    section: 'general',
    title: 'Festive price on Sunrise Heights',
    excerpt: 'A sample offer card for the offers list.',
    body: 'Sunrise Heights in Adyar shows a festive offer price on its card. Offers in this build are sample data.',
    category: 'offers',
    order: 0,
  },
  {
    _id: 'banner-home',
    slug: 'home-banner',
    section: 'banner',
    title: 'Verified homes. Zero brokerage.',
    excerpt: 'Sample banner',
    body: 'Every listing in this preview is stored on the device.',
    order: 0,
  },
];

export function queryLocalContent(
  query: ListQuery = {},
  signal?: AbortSignal,
): { items: LocalContent[]; meta: { page: number; limit: number; total: number; totalPages: number } } {
  throwIfAborted(signal);
  let items = LOCAL_CONTENT.filter(item => {
    if (query.section && item.section !== text(query.section)) return false;
    if (query.category && item.category !== text(query.category)) return false;
    if (query.slug && item.slug !== text(query.slug)) return false;
    return true;
  });
  const total = items.length;
  const limit = Math.max(1, num(query.limit) || total || 1);
  items = items.slice(0, limit);
  return { items, meta: { page: 1, limit, total, totalPages: 1 } };
}

export function localContentBySlug(slug: string, signal?: AbortSignal): LocalContent {
  throwIfAborted(signal);
  return (
    LOCAL_CONTENT.find(item => item.slug === slug) || {
      _id: slug,
      slug,
      section: 'general',
      title: 'Builtglory',
      body: 'Sample content for this screen.',
    }
  );
}
