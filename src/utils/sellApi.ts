import { mapPropertyTypeId } from '../api/mappers';
import { seniorPropType } from '../config/catalog';
import type { MyListing } from '../config/myListings';
import type { ListingRecord } from '../context/journeyStore';
import type { SellDraft } from '../context/sellStore';
import type {
  SellActivityApi,
  SellRequestApi,
  SellWizardPayload,
} from '../services/sellRequests.service';
import { formatDateShort } from './dates';

/** Server sell categories (sellRequests.rules.js `sellTypeCategory`) decide which specifications are required. */
export type SellKind = 'home' | 'plot' | 'commercial' | 'fractional' | 'interior';
export const SELL_AREA_MIN = 50;
export const SELL_PRICE_MIN = 50_000;
export const SELL_TITLE_MIN = 8;

export function sellKind(apiType?: string): SellKind {
  if (apiType === 'plot' || apiType === 'land') return 'plot';
  if (apiType === 'commercial' || apiType === 'fractional' || apiType === 'interior') return apiType;
  return 'home';
}

const str = (v: unknown) => (v != null && v !== '' ? String(v) : undefined);
const num = (v: unknown) => Number(v) || undefined;

/** Drops undefined keys; an object with nothing left becomes undefined so a PATCH never `$set`s it to `{}`. */
function compact<T extends Record<string, unknown>>(obj: T): T | undefined {
  const out = Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
  return Object.keys(out).length ? out : undefined;
}

/** Build the sell-wizard API body from the in-memory draft. */
export function buildSellWizardPayload(
  SD: SellDraft,
  opts: { draftStep?: number; photos?: string[]; askingPrice?: number; negotiable?: boolean } = {},
): SellWizardPayload {
  const details = (SD.details || {}) as Record<string, unknown>;
  const address = (SD.address || {}) as Record<string, unknown>;
  const price = (SD.price || {}) as Record<string, unknown>;
  const amenities = Array.isArray(SD.amenities)
    ? (SD.amenities as string[])
    : SD.amenities instanceof Set
      ? [...(SD.amenities as Set<string>)]
      : [];

  const streetParts = [address.door, address.street].filter(Boolean).map(String);
  const street = streetParts.join(', ') || String(address.street || '');
  const asking =
    opts.askingPrice ??
    (price.price != null || price.expected != null
      ? Number(price.price ?? price.expected)
      : undefined);
  // Senior Citizen selling lists the property under the type the seller picked on SL-04.
  const propertyType = mapPropertyTypeId(
    SD.type === 'senior' ? seniorPropType(String(details.propType || '')) || 'apartment' : String(SD.type || 'apartment'),
  );
  const kind = sellKind(propertyType);
  const parking = details.parking != null && details.parking !== '' ? Number(details.parking) : undefined;
  const furnishing = kind === 'home' || kind === 'commercial' ? str(details.furnish) : undefined;
  const furnished = !!furnishing && furnishing.toLowerCase() !== 'unfurnished';
  const hasParking = (kind === 'home' || kind === 'commercial') && parking !== undefined;
  const photos = opts.photos ?? (Array.isArray(SD.photos) ? (SD.photos as string[]) : undefined);

  const payload: SellWizardPayload = {
    propertyType,
    propertyTitle: str(details.title),
    askingPrice: asking && !Number.isNaN(asking) ? asking : undefined,
    negotiable:
      opts.negotiable ??
      (typeof price.negotiable === 'boolean' ? price.negotiable : undefined),
    address: compact({
      street: street || undefined,
      locality: str(address.area || address.locality),
      city: str(address.city),
      state: str(address.state),
      pincode: str(address.pin || address.pincode),
      latitude: typeof address.latitude === 'number' ? address.latitude : undefined,
      longitude: typeof address.longitude === 'number' ? address.longitude : undefined,
    }),
    specifications: compact({
      bhk: kind === 'home' ? str(details.bhk) : undefined,
      builtUpArea: kind === 'home' || kind === 'commercial' ? num(details.builtUp) : undefined,
      // Plot/land area and a villa's land area are checked as plotArea, never as built-up area.
      plotArea: kind === 'home' || kind === 'plot' || kind === 'commercial' ? num(details.area || details.landArea || details.plotArea) : undefined,
      carpetArea: kind === 'home' ? num(details.carpetArea) : undefined,
      floor: kind === 'home' || kind === 'commercial' ? str(details.floor) : undefined,
      totalFloors: kind === 'home' ? num(details.totalFloors) : undefined,
      unitNo: kind === 'home' ? str(details.unitNo) : undefined,
      propertyAge: kind === 'home' || kind === 'commercial' ? str(details.age) : undefined,
      facing: kind === 'home' || kind === 'plot' || kind === 'commercial' ? str(details.facing) : undefined,
      furnishing,
      furnishDetails: furnished ? str(String(details.furnishDetails || '').trim()) : undefined,
      parking: hasParking ? parking : undefined,
      parkingType: hasParking && parking! > 0 ? str(details.parkingType) : undefined,
      sharePercentage: kind === 'fractional' ? num(String(details.share || '').replace(/[^\d.]/g, '')) : undefined,
      totalPropertyValue: kind === 'fractional' ? num(details.totalValue) : undefined,
      scopeOfWork: kind === 'interior' ? str(details.scope) : undefined,
    }),
    amenities: amenities.length ? amenities : undefined,
    ownershipType: kind === 'interior' ? undefined : str(details.ownership),
    description: str(details.description),
    photos,
    draftStep: opts.draftStep,
  };

  return payload;
}

/** Inverse of `buildSellWizardPayload`: rebuilds the wizard draft from a saved sell request (resume after restart). */
export function sellDraftFromRequest(sr: SellRequestApi): SellDraft {
  const s = (sr.specifications || {}) as Record<string, unknown>;
  const a = (sr.address || {}) as Record<string, unknown>;
  const text = (v: unknown) => (v == null ? '' : String(v));
  const kind = sellKind(String(sr.propertyType || ''));
  return {
    sellRequestId: sr._id,
    draftId: sr._id,
    details: {
      title: text(sr.propertyTitle),
      ownership: text(sr.ownershipType) || 'Freehold',
      bhk: text(s.bhk),
      builtUp: text(s.builtUpArea),
      area: kind === 'plot' ? text(s.plotArea) : '',
      landArea: kind === 'plot' ? '' : text(s.plotArea),
      carpetArea: text(s.carpetArea),
      floor: text(s.floor),
      totalFloors: text(s.totalFloors),
      unitNo: text(s.unitNo),
      age: text(s.propertyAge),
      facing: text(s.facing) || 'East',
      furnish: text(s.furnishing) || 'Unfurnished',
      furnishDetails: text(s.furnishDetails),
      parking: typeof s.parking === 'number' ? s.parking : 0,
      parkingType: text(s.parkingType),
      share: text(s.sharePercentage),
      totalValue: text(s.totalPropertyValue),
      scope: text(s.scopeOfWork),
    },
    address: {
      street: text(a.street), area: text(a.locality), city: text(a.city), state: text(a.state), pin: text(a.pincode),
      latitude: typeof a.latitude === 'number' ? a.latitude : undefined,
      longitude: typeof a.longitude === 'number' ? a.longitude : undefined,
    },
    ...(Array.isArray(sr.amenities) && sr.amenities.length ? { amenities: sr.amenities as string[] } : {}),
    photos: Array.isArray(sr.photos) ? sr.photos : [],
    ...(sr.askingPrice ? { price: { price: sr.askingPrice, negotiable: sr.negotiable !== false } } : {}),
  };
}

export function mapSellStatusToUi(
  status?: string,
): MyListing['status'] {
  switch (status) {
    case 'draft':
      return 'upcoming';
    case 'sold':
      return 'sold';
    case 'rejected':
    case 'paused':
      return 'withdrawn';
    default:
      return 'active';
  }
}

const CONFIRMED_ACQUISITION_STAGES = ['token_to_seller', 'documentation', 'seller_payout'];
const SELLER_ANSWERED_STATUSES = ['seller_accepted', 'seller_countered', 'seller_rejected', 'accepted', 'countered', 'rejected', 'negotiation'];

export function stageFromSellStatus(
  status?: string,
  activity?: SellActivityApi | null,
): number {
  const reg = activity?.registration as
    | { status?: string; appointment?: unknown }
    | undefined;
  const acquisitionStage = String(activity?.acquisition?.stage || '');
  if (status === 'sold' || reg?.status === 'completed' || acquisitionStage === 'acquired') return 12;
  // The deal is confirmed only when Builtglory moves the acquisition past negotiation;
  // the payout schedule the API projects from an offer amount means nothing before that.
  if (CONFIRMED_ACQUISITION_STAGES.includes(acquisitionStage)) {
    const appointment = reg?.appointment as { date?: string | null } | null | undefined;
    if (appointment?.date) return 11;
    return acquisitionStage === 'token_to_seller' ? 8 : 10;
  }
  // A valuation figure is not an offer until Builtglory opens negotiation.
  if (acquisitionStage === 'site_inspection') return 3;
  if (acquisitionStage === 'valuation') return 5;

  const offer = activity?.offer;
  if (offer) {
    if (offer.status && SELLER_ANSWERED_STATUSES.includes(offer.status)) return 7;
    return 6;
  }

  switch (status) {
    case 'draft':
      return 0;
    case 'new':
      return 1;
    case 'under_review':
    case 'changes_requested':
      return 2;
    case 'accepted':
    case 'approved':
      return 5;
    case 'active':
      return 6;
    case 'negotiating':
      return 7;
    case 'sold':
      return 12;
    case 'rejected':
      return 2;
    default:
      return 1;
  }
}

export function mapSellRequestToMyListing(sr: SellRequestApi): MyListing {
  const photos = Array.isArray(sr.photos) ? sr.photos : [];
  const specs = (sr.specifications || {}) as Record<string, unknown>;
  const addr = sr.address || {};
  const status = mapSellStatusToUi(sr.status);
  const bhkRaw = specs.bhk;
  const bhk = typeof bhkRaw === 'number' ? bhkRaw : parseInt(String(bhkRaw || '0'), 10) || 0;
  const area = Number(specs.builtUpArea || specs.carpetArea || specs.plotArea || 0) || 0;
  const price = Number(sr.askingPrice || 0) || 0;

  return {
    id: sr._id,
    title: sr.propertyTitle || 'Untitled property',
    price,
    type: String(sr.propertyType || 'apartment'),
    bhk,
    area,
    floor: specs.floor != null ? String(specs.floor) : '',
    flatNo: specs.unitNo != null ? String(specs.unitNo) : '',
    location: String(addr.locality || ''),
    city: String(addr.city || ''),
    images: photos,
    amenities: Array.isArray(sr.amenities) ? (sr.amenities as string[]) : [],
    verified: ['active', 'accepted', 'approved', 'negotiating', 'sold'].includes(
      String(sr.status),
    ),
    negotiable: Boolean(sr.negotiable),
    views: Number((sr as { views?: number }).views || 0),
    enquiries: Number((sr as { enquiries?: number }).enquiries || 0),
    posted: sr.submittedAt ? formatDateShort(new Date(sr.submittedAt)) : '',
    rating: 0,
    sqftPrice: area > 0 && price > 0 ? Math.round(price / area) : 0,
    builder: '',
    desc: String(sr.description || ''),
    badge: '',
    status,
    date: sr.submittedAt
      ? formatDateShort(new Date(sr.submittedAt))
      : formatDateShort(new Date()),
    stage: statusLabel(sr),
    rejected: sr.status === 'rejected',
    soldPrice: status === 'sold' ? price : undefined,
    soldOn:
      status === 'sold' && sr.submittedAt
        ? formatDateShort(new Date(sr.submittedAt))
        : undefined,
  };
}

function statusLabel(sr: SellRequestApi): string {
  if (sr.status === 'rejected') {
    return String(sr.rejectionReason || 'Rejected');
  }
  const labels: Record<string, string> = {
    draft: 'Draft',
    new: 'Submitted',
    under_review: 'Under review',
    changes_requested: 'Changes requested',
    accepted: 'Accepted',
    approved: 'Approved',
    active: 'Active',
    negotiating: 'Offer / negotiation',
    paused: 'Paused',
    sold: 'Sold',
  };
  return labels[String(sr.status)] || String(sr.status || 'In progress');
}

export function listingRecordFromSellRequest(
  sr: SellRequestApi,
  activity?: SellActivityApi | null,
): ListingRecord {
  const listing = mapSellRequestToMyListing(sr);
  const offer = activity?.offer;
  return {
    id: sr._id,
    pid: sr._id,
    title: listing.title,
    location: listing.location,
    city: listing.city,
    price: listing.price,
    area: listing.area,
    type: listing.type,
    bhk: listing.bhk,
    photo: listing.images[0] || sr._id,
    submittedAt: sr.submittedAt ? new Date(sr.submittedAt).getTime() : Date.now(),
    stage: stageFromSellStatus(sr.status, activity),
    at: {},
    rejected: sr.status === 'rejected',
    offer: offer?.amount,
    referenceId: sr.referenceId,
    sellRequestId: sr._id,
    apiDriven: true,
  };
}

export function relativeNotifTime(iso?: string): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return formatDateShort(new Date(iso));
}

/** Best-effort support hours check (Mon–Sat 9–19 IST). */
export function isSupportOpenNow(now = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: 'numeric',
    hour12: false,
  }).formatToParts(now);
  const weekday = parts.find(p => p.type === 'weekday')?.value || '';
  const hour = Number(parts.find(p => p.type === 'hour')?.value || '0');
  if (weekday === 'Sun') return false;
  return hour >= 9 && hour < 19;
}
