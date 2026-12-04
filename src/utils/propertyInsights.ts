// Location and advantage facts derived from property data.
import type { Property } from '../types/property';
import { formatINR } from './format';

export interface Nearby { icon: string; label: string; color: string; km: string }

/** Nearby places only when the listing itself includes them. Distances are never invented. */
export const nearbyFor = (p: Property & { nearbyPlaces?: Array<{ label?: string; name?: string; km?: string | number; distanceKm?: number; icon?: string }> }): Nearby[] => {
  const places = p.nearbyPlaces;
  if (!Array.isArray(places)) return [];
  return places.flatMap(place => {
    const label = place.label || place.name;
    const km = place.km ?? place.distanceKm;
    if (!label || km == null || km === '') return [];
    return [{ icon: place.icon || 'map-pin', label, color: '#1A6FFF', km: String(km) }];
  });
};

export interface Advantage { icon: string; color: string; title: string; body: string }

/** Pass live catalogue peers when available; otherwise skip average comparison. */
export const advantagesFor = (p: Property, peers?: Property[]): Advantage[] => {
  const same = (peers || []).filter(x => x.type === p.type && x.sqftPrice);
  const avg = same.length
    ? same.reduce((a, x) => a + x.sqftPrice, 0) / same.length
    : 0;
  const diff = avg > 0 ? Math.round(((p.sqftPrice - avg) / avg) * 100) : 0;
  const list: (Advantage | false | 0 | undefined)[] = [
    p.verified && { icon: 'shield-check', color: '#10B981', title: 'Legally verified title', body: 'Documents checked by the Builtglory legal team' },
    p.sqftPrice && avg > 0 ? {
      icon: diff <= 0 ? 'trending-down' : 'trending-up', color: '#1A6FFF',
      title: diff < 0 ? `${-diff}% below ${p.type} average` : diff > 0 ? `${diff}% above ${p.type} average` : `At ${p.type} average`,
      body: `${formatINR(p.sqftPrice)}/sqft vs ${formatINR(Math.round(avg))}/sqft across Builtglory ${p.type} listings`,
    } : p.sqftPrice ? {
      icon: 'trending-up', color: '#1A6FFF',
      title: `${formatINR(p.sqftPrice)}/sqft`,
      body: 'Price per square foot for this listing',
    } : undefined,
    p.negotiable && { icon: 'handshake', color: '#F59E0B', title: 'Price negotiable', body: 'Builtglory is open to offers on this price' },
    p.amenities && p.amenities.length ? { icon: 'sparkles', color: '#8B5CF6', title: `${p.amenities.length} amenities`, body: p.amenities.join(' · ') } : undefined,
    p.enquiries ? { icon: 'flame', color: '#F43F5E', title: 'In demand', body: `${p.enquiries} enquiries and ${p.views} views` } : undefined,
    p.rating ? { icon: 'star', color: '#EAB308', title: `Rated ${p.rating} / 5`, body: 'Average rating from site visitors' } : undefined,
  ];
  return list.filter(Boolean) as Advantage[];
};
