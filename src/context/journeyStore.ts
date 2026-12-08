// Buyer / seller journey state, buy filters and the compare list (the design's
// journey-store.jsx). The design persists this in localStorage; here it lives in
// memory for the session, since the app has no persistence layer.
import { useEffect, useState } from 'react';
import type { Property } from '../types/property';
import { NRI_PLAN_LABEL, type NriChoice } from '../config/buyContent';
import { getCachedProperty } from '../utils/propertyCache';
import { readJson, writeJson } from '../utils/storage';

/** Legacy prototype cadence; API-driven sell listings ignore this for stage progress. */
export const J_AUTO = 6000;

export const BUY_STAGES: [string, string][] = [
  ['submitted', 'Enquiry submitted'], ['call', 'Advisor call'], ['visit', 'Site visit'], ['deal', 'Deal confirmed'],
  ['docs', 'Documents shared'], ['kyc', 'KYC & verification'], ['token', 'Token payment'], ['method', 'Payment method'],
  ['registration', 'Registration'], ['completed', 'Completed'],
];
export const SELL_STAGES: [string, string][] = [
  ['submitted', 'Submitted'], ['call', 'Verification call'], ['docs', 'Document verification'], ['inspection', 'Site inspection'],
  ['legal', 'Legal verification'], ['valuation', 'Valuation'], ['offer', 'Offer sent'], ['negotiation', 'Negotiation / accepted'],
  ['deal', 'Deal confirmed'], ['bank', 'Bank details'], ['schedule', 'Payment schedule'], ['registration', 'Registration'], ['sold', 'Sold'],
];

const DEFAULT_TOKEN_AMOUNT = 250000;
/** Prefer appConfig.payment.tokenAmount via setTokenAmount / getTokenAmount. */
export let TOKEN_AMOUNT = DEFAULT_TOKEN_AMOUNT;

export function setTokenAmount(amount?: number | null) {
  if (typeof amount === 'number' && amount > 0) TOKEN_AMOUNT = amount;
}

export function getTokenAmount(): number {
  return TOKEN_AMOUNT > 0 ? TOKEN_AMOUNT : DEFAULT_TOKEN_AMOUNT;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Visit {
  date: string;
  slot: string;
  at: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  ref: string;
  /** API visit id when booked against BG-Service */
  visitId?: string;
  visitDateIso?: string;
  rescheduled: boolean;
  doneAt?: number;
}
export interface BuyRecord {
  id: string;
  pid: string;
  stage: number;
  at: Record<string, number>;
  docsViewed: Record<string, boolean>;
  created: number;
  enquiry?: { at: number; [k: string]: any };
  visit?: Visit;
  direct?: boolean;
  cancelled?: boolean;
  cancelReason?: string;
  cancelledAt?: number;
  [k: string]: any;
}
export interface ListingRecord {
  id: string;
  pid?: string;
  title: string;
  location: string;
  city: string;
  price: number;
  area: number;
  type: string;
  bhk: number;
  photo: string;
  submittedAt: number;
  stage: number;
  at: Record<string, number>;
  rejected?: boolean;
  [k: string]: any;
}
export interface JourneyState {
  buys: BuyRecord[];
  compare: string[];
  activeBuy: string | null;
  activeListing: string | null;
  listings: ListingRecord[];
}

export const jFind = (pid: string): Property | undefined => getCachedProperty(pid);

let refSeq = 0;
export const jRef = (pre: string) => {
  refSeq += 1;
  return `${pre}-${Date.now().toString(36).toUpperCase()}-${refSeq}`;
};

const jSeed = (): JourneyState => ({
  buys: [],
  compare: [],
  activeBuy: null,
  activeListing: null,
  listings: [],
});

let J: JourneyState = jSeed();
const jSubs = new Set<(s: JourneyState) => void>();

export function getJ(): JourneyState {
  return J;
}

export function jSet(fn: JourneyState | ((s: JourneyState) => JourneyState)) {
  J = typeof fn === 'function' ? fn(J) : fn;
  jSubs.forEach(f => f(J));
}

/** Subscribe a component to journey state. */
export function useJ(): JourneyState {
  const [s, setS] = useState(J);
  useEffect(() => {
    jSubs.add(setS);
    setS(J);
    return () => { jSubs.delete(setS); };
  }, []);
  return s;
}

/** Re-render every `ms` while `on` (for time-based stage progress). */
export function useTick(on: boolean, ms = 1000) {
  const [, f] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => f(x => x + 1), ms);
    return () => clearInterval(t);
  }, [on, ms]);
}

// ─── Buyer records ───────────────────────────────────────────
export const jBuy = (pid?: string | null): BuyRecord | undefined => J.buys.find(b => b.pid === pid && !b.cancelled);

export const buyStage = (b?: BuyRecord | null): number => {
  if (!b) return -1;
  let s = b.stage;
  if (s === 1 && b.enquiry && Date.now() - b.enquiry.at > J_AUTO) s = 2;
  return s;
};

export const buyStepTime = (b: BuyRecord, k: number): number | null => {
  const key = BUY_STAGES[k][0];
  if (b.at && b.at[key]) return b.at[key];
  if (key === 'call' && b.enquiry && buyStage(b) > 1) return b.enquiry.at + J_AUTO;
  return null;
};

export const jUpsertBuy = (pid: string, patch: Partial<BuyRecord> | ((b: BuyRecord) => Partial<BuyRecord>)) => jSet(s => {
  const i = s.buys.findIndex(b => b.pid === pid && !b.cancelled);
  const base: BuyRecord = i >= 0 ? s.buys[i] : { id: jRef('BG'), pid, stage: 0, at: {}, docsViewed: {}, created: Date.now() };
  const next = { ...base, ...(typeof patch === 'function' ? patch(base) : patch) };
  const buys = [...s.buys];
  if (i >= 0) buys[i] = next; else buys.unshift(next);
  return { ...s, buys, activeBuy: pid };
});

export const jAdvanceBuy = (pid: string, to: number) => jUpsertBuy(pid, b => {
  const at = { ...b.at };
  for (let k = 0; k < to && k < BUY_STAGES.length; k++) if (!at[BUY_STAGES[k][0]]) at[BUY_STAGES[k][0]] = buyStepTime(b, k) || Date.now();
  return { stage: Math.max(buyStage(b), to), at };
});

export const jEnquire = (p: Property, info: Record<string, any>) => jUpsertBuy(p.id, b => ({
  enquiry: { at: Date.now(), ...info }, stage: Math.max(b.stage, 1), at: { ...b.at, submitted: b.at.submitted || Date.now() },
}));

export const jScheduleVisit = (
  p: Property,
  date: string,
  slot: string,
  rescheduled?: boolean,
  meta?: { visitId?: string; ref?: string; visitDateIso?: string },
) => jUpsertBuy(p.id, b => ({
  visit: {
    date,
    slot,
    at: Date.now(),
    status: 'scheduled',
    ref: meta?.ref || (b.visit && b.visit.ref) || jRef('VG'),
    visitId: meta?.visitId || b.visit?.visitId,
    visitDateIso: meta?.visitDateIso || b.visit?.visitDateIso,
    rescheduled: !!rescheduled,
  },
  direct: !b.enquiry, stage: Math.max(buyStage(b), 2),
  at: { ...b.at, submitted: b.at.submitted || Date.now(), call: b.at.call || buyStepTime(b, 1) || Date.now() },
}));

export const jCompleteVisit = (pid: string) => {
  jUpsertBuy(pid, b => ({ visit: b.visit ? { ...b.visit, status: 'completed', doneAt: Date.now() } : b.visit }));
  jAdvanceBuy(pid, 3);
};

export const jCancelBuy = (pid: string, reason: string) => jSet(s => ({
  ...s,
  buys: s.buys.map(b => (b.pid === pid && !b.cancelled)
    ? { ...b, cancelled: true, cancelReason: reason, cancelledAt: Date.now(), visit: b.visit ? { ...b.visit, status: 'cancelled' } : b.visit }
    : b),
}));

export const jVisitRef = (pid: string) => { const b = jBuy(pid); return b && b.visit ? '#' + b.visit.ref : '—'; };
export const jActiveBuyPid = (ctx?: Record<string, any> | null): string | null => (ctx && ctx.p && ctx.p.id) || (ctx && ctx.pid) || J.activeBuy;

// ─── Seller records ──────────────────────────────────────────
export const sellStage = (l?: ListingRecord | null): number => {
  if (!l) return 0;
  if (l.rejected) return l.stage || 2;
  return Math.max(0, l.stage || 0);
};

export const sellStepTime = (l: ListingRecord, k: number): number | null => {
  const key = SELL_STAGES[k][0];
  if (l.at && l.at[key]) return l.at[key];
  if (k === 0) return l.submittedAt || null;
  return null;
};

/** Upsert an API-backed sell listing into journey state. */
export const jUpsertListing = (rec: ListingRecord) => jSet(s => {
  const i = s.listings.findIndex(l => l.id === rec.id || l.sellRequestId === rec.id);
  const listings = [...s.listings];
  if (i >= 0) listings[i] = { ...listings[i], ...rec };
  else listings.unshift(rec);
  return { ...s, listings, activeListing: rec.id };
});

export const jListing = (id?: string | null) => J.listings.find(l => l.id === id);
export const jActiveListing = (ctx?: Record<string, any> | null): ListingRecord | null =>
  jListing((ctx && ctx.lid) || J.activeListing) || J.listings[0] || null;

export const jAddListing = (rec: Partial<ListingRecord>): string => {
  const id = jRef('L');
  jSet(s => ({ ...s, activeListing: id, listings: [{ id, submittedAt: Date.now(), stage: 1, at: {}, ...rec } as ListingRecord, ...s.listings] }));
  return id;
};

export const jSetListingStage = (id: string, to: number, patch: Partial<ListingRecord> = {}) => jSet(s => ({
  ...s,
  listings: s.listings.map(l => {
    if (l.id !== id) return l;
    const at = { ...l.at };
    for (let k = 0; k < to && k < SELL_STAGES.length; k++) if (!at[SELL_STAGES[k][0]]) at[SELL_STAGES[k][0]] = sellStepTime(l, k) || Date.now();
    return { ...l, ...patch, stage: Math.max(sellStage(l), to), at };
  }),
}));

export const jAdvanceActiveListing = (to: number, patch?: Partial<ListingRecord>) => {
  const l = jActiveListing();
  if (l) jSetListingStage(l.id, to, patch);
};

// ─── Compare ─────────────────────────────────────────────────
export const jToggleCompare = (pid: string): boolean => {
  const has = J.compare.includes(pid);
  if (!has && J.compare.length >= 3) return false;
  jSet(s => ({ ...s, compare: has ? s.compare.filter(x => x !== pid) : [...s.compare, pid] }));
  return true;
};

// ─── NRI mode ────────────────────────────────────────────────
// NRI = signed up as NRI (S-06) or came in through NRI Services; everyone else gets a switch on the enquiry.
let NRI_MODE = false;
const nriSubs = new Set<(v: boolean) => void>();
const NRI_KEY = 'bg.userType';

export function setNriMode(v: boolean, persist = true) {
  NRI_MODE = !!v;
  nriSubs.forEach(fn => fn(NRI_MODE));
  if (persist) void writeJson(NRI_KEY, NRI_MODE ? 'nri' : null);
}

export const nriModeOn = () => NRI_MODE;

/** Restore NRI mode chosen on an earlier launch (S-06 user type or NRI Services). */
export async function restoreNriMode() {
  const t = await readJson<string | null>(NRI_KEY, null);
  if (t === 'nri' && !NRI_MODE) setNriMode(true, false);
}

export function useNriMode(): boolean {
  const [v, setV] = useState(NRI_MODE);
  useEffect(() => {
    nriSubs.add(setV);
    setV(NRI_MODE);
    return () => { nriSubs.delete(setV); };
  }, []);
  return v;
}

/** NRI choice on an enquiry: { plan: 'self' | 'maintain', services, country, dial }. */
export const jSetNri = (pid: string, patch: Partial<NriChoice>) => jUpsertBuy(pid, b => ({
  enquiry: { ...(b.enquiry || { at: Date.now() }), nri: { ...((b.enquiry && b.enquiry.nri) || {}), ...patch } },
}));

/** "NRI · Buy + Builtglory Maintenance" for an enquiry that carries an NRI choice. */
export const nriNoteOf = (b?: BuyRecord | null): string => {
  const n = b?.enquiry?.nri as NriChoice | undefined;
  return n && n.plan ? 'NRI · ' + NRI_PLAN_LABEL[n.plan] : '';
};

// ─── Buy filters ─────────────────────────────────────────────
/** Budget slider max, in lakhs (₹10 Cr). */
export const BF_MAX = 1000;
export interface BuyFilters {
  types: string[];
  budget: [number, number];
  area: [number, number];
  bhk: (number | string)[];
  sort: string;
  location: string;
  /** Senior-friendly homes only (lift or ground floor). */
  senior?: boolean;
  amenities: string[];
  /** Verified listings only. */
  verified?: boolean;
}
// Web parity: locality/project search, max price (to ₹10 Cr), beds 1–5+, home type, amenities, verified only, senior-friendly.
export const BF_DEFAULT: BuyFilters = { types: [], budget: [10, BF_MAX], area: [0, 4000], bhk: [], sort: 'relevance', location: '', senior: false, amenities: [], verified: false };
export const BF_AMENITIES = ['Lift', 'Gym', 'Pool', 'Parking', 'Security', 'Power Backup'];
export const BF_SORTS: [string, string][] = [['relevance', 'Relevance'], ['price-asc', 'Price (low to high)'], ['price-desc', 'Price (high to low)'], ['area', 'Largest area']];

const LIFT_RE = /\b(lift|elevator)s?\b/i;
const GROUND_RE = /^(g|ground|0)\b/i;
/**
 * Senior-friendly = step-free access: a lift in the amenities or a ground-floor home.
 * The API has no senior-specific field, so this is derived from listing data.
 */
export const isSeniorFriendly = (p: Pick<Property, 'amenities' | 'floor'>): boolean =>
  (p.amenities || []).some(a => LIFT_RE.test(a)) || GROUND_RE.test(String(p.floor || '').trim());
/** Short access note for senior buyers, e.g. "Lift · ground floor". */
export const seniorAccessNote = (p: Pick<Property, 'amenities' | 'floor'>): string =>
  [
    (p.amenities || []).some(a => LIFT_RE.test(a)) && 'Lift',
    GROUND_RE.test(String(p.floor || '').trim()) && 'Ground floor',
  ].filter(Boolean).join(' · ');

/** Whether a listing belongs to an Organic (OR-01) tab: by type, or senior-friendly for the Senior Citizen tab. */
export const inOrganicTab = (types: string[] | null) => (p: Pick<Property, 'type' | 'amenities' | 'floor'>): boolean =>
  !types || types.includes(p.type) || (types.includes('senior') && isSeniorFriendly(p));

let BF: BuyFilters = { ...BF_DEFAULT };
const bfSubs = new Set<(f: BuyFilters) => void>();

export function getBF(): BuyFilters {
  return BF;
}

export function setBF(v: Partial<BuyFilters>) {
  BF = { ...BF_DEFAULT, ...v };
  bfSubs.forEach(fn => fn(BF));
}

export function useBF(): BuyFilters {
  const [f, setF] = useState(BF);
  useEffect(() => {
    bfSubs.add(setF);
    setF(BF);
    return () => { bfSubs.delete(setF); };
  }, []);
  return f;
}

type BuyGo = (screen: 'buyList' | 'organic', ctx?: Record<string, unknown>) => void;

/**
 * Buy-side category routing (Home, Search, B-01): NRI Services opens the normal Buy results in NRI mode,
 * Senior Citizen opens senior-friendly homes, Organic Home opens OR-01 on the Homes tab,
 * any other type filters the results to that type.
 */
export const openBuyType = (go: BuyGo, type: string) => {
  if (type === 'nri') { setBF({ ...BF_DEFAULT }); setNriMode(true); go('buyList', { type: 'all', nri: true }); return; }
  if (type === 'senior') { setBF({ ...BF_DEFAULT, senior: true }); go('buyList', { type: 'all' }); return; }
  if (type === 'organic') { go('organic', { sub: 'homes' }); return; }
  setBF({ ...BF_DEFAULT, types: [type] });
  go('buyList', { type: 'all' });
};

/** Home / Search box: a search for "organic" opens OR-01 on the Homes tab, anything else the Buy results. */
export const searchBuy = (go: BuyGo, q: string) => {
  if (/organic/i.test(q)) { go('organic', { sub: 'homes' }); return; }
  setBF({ ...BF_DEFAULT, location: q });
  go('buyList', { type: 'all', q });
};

/** Filters behind the "More" pill: amenities, verified only, senior-friendly. */
export const bfMoreCount = (f: BuyFilters) => (f.amenities || []).length + (f.verified ? 1 : 0) + (f.senior ? 1 : 0);
export const bfCount = (f: BuyFilters) => f.types.length + f.bhk.length + bfMoreCount(f) + (f.budget[1] < BF_MAX ? 1 : 0) + (f.location.trim() ? 1 : 0);

export const applyBF = (list: Property[], f: BuyFilters, typeLabel: (t: string) => string = t => t): Property[] => {
  const q = f.location.trim().toLowerCase();
  const r = list.filter(p =>
    (!f.types.length || f.types.includes(p.type)) &&
    p.price >= f.budget[0] * 1e5 && (f.budget[1] >= BF_MAX || p.price <= f.budget[1] * 1e5) &&
    (!f.bhk.length || f.bhk.some(b => (b === '5+' ? p.bhk >= 5 : p.bhk === b))) &&
    (!f.senior || isSeniorFriendly(p)) &&
    (!f.verified || p.verified) &&
    (!(f.amenities || []).length || f.amenities.every(a => (p.amenities || []).some(x => x.toLowerCase() === a.toLowerCase()))) &&
    (!q || [p.title, p.location, p.city, typeLabel(p.type)].join(' ').toLowerCase().includes(q)));
  if (f.sort === 'price-asc') r.sort((a, b) => a.price - b.price);
  if (f.sort === 'price-desc') r.sort((a, b) => b.price - a.price);
  if (f.sort === 'area') r.sort((a, b) => b.area - a.area);
  return r;
};
