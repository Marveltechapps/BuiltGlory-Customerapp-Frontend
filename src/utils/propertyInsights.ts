// Location and advantage facts derived from property data.
import type { Property } from '../types/property';
export interface Nearby { icon: string; label: string; color: string; distance: string }

/** Icon and colour per nearby-place type from the API; anything else is a map pin. */
const NEARBY_LOOK: Record<string, [string, string]> = {
  school: ['school', '#1A6FFF'], hospital: ['hospital', '#F43F5E'], metro: ['train-front', '#8B5CF6'], bus: ['train-front', '#8B5CF6'],
  airport: ['plane', '#8B5CF6'], mall: ['shopping-bag', '#F59E0B'], office: ['briefcase', '#0EA5E9'], park: ['trees', '#10B981'], temple: ['landmark', '#10B981'],
};

/** Nearby places only when the listing itself includes them, nearest first. Distances are never invented. */
export const nearbyFor = (p: Pick<Property, 'nearbyPlaces'>): Nearby[] => (p.nearbyPlaces || [])
  .flatMap(place => {
    const label = place.label || place.name;
    const km = place.km ?? place.distanceKm;
    const distance = km != null && km !== '' ? `${km} km` : place.distance?.trim();
    if (!label || !distance) return [];
    const [icon, color] = NEARBY_LOOK[place.type || ''] || ['map-pin', '#1A6FFF'];
    return [{ icon: place.icon || icon, label, color, distance, sort: kmOf(distance) }];
  })
  .sort((x, y) => x.sort - y.sort)
  .map(({ sort: _sort, ...n }) => n);

/** "1.2 km" or "800 m" in km, for sorting; text without a number goes last. */
const kmOf = (d: string): number => {
  const n = parseFloat(d);
  if (Number.isNaN(n)) return Number.MAX_VALUE;
  return /\d\s*m(et|\b)/i.test(d) ? n / 1000 : n;
};

export interface Advantage { icon: string; color: string; title: string; body: string }

/** Listing facts worth highlighting. Prices are not shown; `_peers` is accepted for existing callers. */
export const advantagesFor = (p: Property, _peers?: Property[]): Advantage[] => {
  const list: (Advantage | false | 0 | undefined)[] = [
    p.verified && { icon: 'shield-check', color: '#10B981', title: 'Legally verified title', body: 'Documents checked by the Builtglory legal team' },
    p.amenities && p.amenities.length ? { icon: 'sparkles', color: '#8B5CF6', title: `${p.amenities.length} amenities`, body: p.amenities.join(' · ') } : undefined,
    p.enquiries ? { icon: 'flame', color: '#F43F5E', title: 'In demand', body: `${p.enquiries} enquiries and ${p.views} views` } : undefined,
    p.rating ? { icon: 'star', color: '#EAB308', title: `Rated ${p.rating} / 5`, body: 'Average rating from site visitors' } : undefined,
  ];
  return list.filter(Boolean) as Advantage[];
};
