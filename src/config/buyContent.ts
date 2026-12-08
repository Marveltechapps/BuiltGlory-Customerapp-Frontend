// Buy-side UI copy from the design (data.jsx): Built Glory Bytes category stories
// and the NRI enquiry options. Catalogue content, not listing data.

export const RETURNS_NOTE = 'Returns are not guaranteed. Past appreciation does not indicate future performance.';

export interface Bytes {
  name: string;
  why: string;
  tint: string;
  border: string;
  ink: string;
  title: string;
  line: string;
  stats?: [string, string][];
  points: [string, string, string][];
  note?: string;
}

/** Built Glory Bytes: category story shown on Buy results and on each property page. */
export const BYTES: Record<string, Bytes> = {
  plot: {
    name: 'Plots & Land', why: 'Why invest in this land', tint: '#FFFBEB', border: '#FDE68A', ink: '#92400E',
    title: "We support 'Financial Peace' through land investment",
    line: 'Our plots sit in prime locations, each with a clear legal title and statutory approvals from the government. Land has historically been one of the highest-appreciating assets.',
    points: [['map-pin', 'Prime locations', 'Plots in high-growth pockets of Chennai'], ['file-check', 'Clear legal title', 'Title verified by Builtglory before listing'], ['landmark', 'Government approvals', 'Statutory approvals in place'], ['trending-up', 'High-appreciating asset', 'Prime land has historically appreciated well']],
    note: RETURNS_NOTE,
  },
  commercial: {
    name: 'Commercial', why: 'Why this commercial property', tint: '#EFF6FF', border: '#BFDBFE', ink: '#1E40AF',
    title: 'Find financial peace with Comminfra',
    line: 'Commercial property built for asset appreciation and rental income, with strong return potential over a 10-year horizon. Investment · Financial peace · Solution.',
    points: [['map-pin', 'Location advantage', 'Business districts and IT corridors'], ['calendar-clock', 'Long-term rental income', 'Steady rent from long leases'], ['globe', 'International tenant demand', 'Space suited to international clients'], ['file-text', 'Transparent investment terms', 'Clear terms, no hidden costs'], ['wrench', 'Property management', 'Builtglory manages the property for you'], ['key-round', 'Freehold ownership', 'You own the property outright'], ['trending-up', 'Property appreciation', 'Built for long-term value growth']],
    note: RETURNS_NOTE,
  },
  '3d': {
    name: '3D Home', why: 'Why a 3D printed home', tint: '#F0FDFA', border: '#99F6E4', ink: '#115E59',
    title: 'We build in just months',
    line: "3D printing isn't just a method. It's a movement toward smarter, faster and greener construction. Homes are designed for resilience, lower carbon impact and comfort, with stunning interior and exterior design, modern architectural curves, elegance and cost savings.",
    stats: [['5×', 'Faster build'], ['40%', 'Less labour & waste'], ['100 yr', 'Lifespan'], ['±2 mm', 'Print accuracy']],
    points: [['timer', 'Speed', 'Automated wall printing runs continuously, cutting weeks or months from build time'], ['piggy-bank', 'Cost savings', '30–40% less labour and material waste'], ['shield-check', 'Strength', 'Monolithic structure with fewer joints'], ['pen-tool', 'Design freedom', 'Complex curves and custom shapes, built easily'], ['leaf', 'Eco-friendly', 'Lower carbon footprint, less cement and water'], ['hourglass', 'Durability', '80–100 year lifespan'], ['award', 'Quality', 'Consistent, precision-controlled results'], ['crosshair', 'Precision', 'Computer-controlled printing within ±2 mm, no formwork errors']],
  },
  residential: {
    name: 'Residential', why: 'Why this home', tint: '#F5F3FF', border: '#DDD6FE', ink: '#5B21B6',
    title: 'Trusted foundations for timeless homes',
    line: 'Residents live in bright, quiet, energy-efficient homes, and projects are handed over faster.',
    stats: [['30–40%', 'Faster handover'], ['45%', 'Lower energy use'], ['95%+', 'Client satisfaction']],
    points: [['layers', 'Isolated footing', 'Proven foundation for every column'], ['columns-3', 'Pile foundation', 'Deep support where the soil needs it'], ['brick-wall', 'Brick & mortar masonry', 'Time-tested, solid walls']],
  },
  organic: {
    name: 'Organic Home', why: 'Why an organic home', tint: '#F0FDF4', border: '#BBF7D0', ink: '#166534',
    title: 'We specialise in organic home construction',
    line: "Together, we save the next generation. If you care about your family's health and future, Builtglory is your next move. We deliver a home that protects your children's health and future.",
    points: [['sprout', 'Organic construction', 'Homes built the natural way'], ['gauge', 'Air & water monitoring', 'Indoor sensors track air and water quality'], ['wind', 'Better air quality', 'Cross-ventilation, earth walls and indoor plants'], ['sun', 'Energizing light', 'Rooms planned around natural daylight'], ['baby', "Children's health", 'A healthier home for your family'], ['heart-handshake', 'Next generation', 'Building for the future, together']],
  },
};

/**
 * Organic screen (OR-01) tabs: [key, label, photo, property types shown (null = all)].
 * The API's generic `residential` type joins the Residential tab. `senior` is not a property type:
 * it matches senior-friendly homes (see inOrganicTab).
 */
export const ORGANIC_SUBS: [string, string, string, string[] | null][] = [
  ['all', 'All', 'p11', null],
  ['residential', 'Residential', 'p6', ['residential', 'apartment', 'villa', 'ceo-mansion', 'interior', 'organic', '3d-print', 'holiday', 'fractional']],
  ['commercial', 'Commercial', 'p4', ['commercial']],
  ['plot', 'Plot', 'p3', ['plot', 'land']],
  ['farmhouse', 'Farmhouse', 'p14', ['farmhouse']],
  ['apartment', 'Apartment', 'p1', ['apartment', 'interior']],
  ['villa', 'Villa', 'p2', ['villa', 'fractional']],
  ['homes', 'Homes', 'p11', ['organic', '3d-print', 'ceo-mansion', 'holiday']],
  ['3d', '3D Homes', 'p10', ['3d-print']],
  ['senior', 'Senior Citizen', 'senior', ['senior']],
];

const BYTES_FOR: Record<string, string> = {
  plot: 'plot', land: 'plot', commercial: 'commercial', '3d-print': '3d', apartment: 'residential', villa: 'residential',
  residential: 'residential', 'ceo-mansion': 'residential', interior: 'residential', organic: 'organic',
};

export const bytesFor = (type?: string): Bytes | null => (type && BYTES[BYTES_FOR[type]]) || null;

/** NRI buyers (enquiry form): Builtglory Maintenance services. */
export const NRI_SERVICES: [string, string][] = [
  ['sparkles', 'Cleaning & upkeep'], ['camera', 'Inspections with photo reports'], ['receipt', 'Electricity, water & tax payments'],
  ['wrench', 'Plumbing & electrical repairs'], ['building', 'Society maintenance dues'], ['users', 'Tenant search & rent collection'],
  ['key-round', 'Safe key custody'], ['file-text', 'Document custody'],
];
export const NRI_DEFAULT_SVC = NRI_SERVICES.map(x => x[1]).filter(x => x !== 'Tenant search & rent collection');

/** Country of residence → dial code. */
export const NRI_COUNTRIES: [string, string][] = [
  ['UAE', '+971'], ['USA', '+1'], ['UK', '+44'], ['Singapore', '+65'],
  ['Canada', '+1'], ['Australia', '+61'], ['Saudi Arabia', '+966'], ['Other', '+'],
];

export type NriPlan = 'self' | 'maintain';
export const NRI_PLAN_LABEL: Record<NriPlan, string> = { self: 'Buy only', maintain: 'Buy + Builtglory Maintenance' };

/** NRI choice on an enquiry. */
export interface NriChoice {
  plan: NriPlan;
  services: string[];
  country?: string;
  dial?: string;
}
