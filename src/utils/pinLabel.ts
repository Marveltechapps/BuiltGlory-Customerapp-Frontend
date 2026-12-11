import { typeLabelOf } from '../components/PropertyCard';

const MAX = 14;

/** Short map-pin label for a listing: "3 BHK", else its (truncated) type label. */
export function pinLabel(p: { bhk?: number | null; type?: string }): string {
  if (p.bhk && p.bhk > 0) return `${p.bhk} BHK`;
  const t = typeLabelOf(p.type);
  return t.length > MAX ? `${t.slice(0, MAX - 1).trimEnd()}…` : t;
}
