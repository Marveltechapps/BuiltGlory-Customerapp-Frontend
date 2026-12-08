import { mapProperty } from '../src/api/mappers';
import type { PropertyApi } from '../src/api/types';
import { typeLabelOf } from '../src/components/PropertyCard';
import { ORGANIC_SUBS } from '../src/config/buyContent';
import { BF_DEFAULT, getBF, inOrganicTab, openBuyType, searchBuy, setBF } from '../src/context/journeyStore';

describe('organic routing', () => {
  beforeEach(() => setBF({ ...BF_DEFAULT }));

  it('opens the Organic screen on the Homes tab for the Organic Home category', () => {
    const go = jest.fn();
    openBuyType(go, 'organic');
    expect(go).toHaveBeenCalledWith('organic', { sub: 'homes' });
  });

  it('keeps other categories on the Buy results', () => {
    const go = jest.fn();
    openBuyType(go, 'villa');
    expect(go).toHaveBeenCalledWith('buyList', { type: 'all' });
    expect(getBF().types).toEqual(['villa']);
  });

  it('sends an "organic" search to the Organic screen and anything else to Buy results', () => {
    const go = jest.fn();
    searchBuy(go, 'Organic villas');
    expect(go).toHaveBeenLastCalledWith('organic', { sub: 'homes' });
    searchBuy(go, 'Adyar');
    expect(go).toHaveBeenLastCalledWith('buyList', { type: 'all', q: 'Adyar' });
    expect(getBF().location).toBe('Adyar');
  });

  it('has a tab per design category, with All first', () => {
    expect(ORGANIC_SUBS.map(s => s[0])).toEqual(['all', 'residential', 'commercial', 'plot', 'farmhouse', 'apartment', 'villa', 'homes', '3d', 'senior']);
    expect(ORGANIC_SUBS[0][3]).toBeNull();
  });

  it('shows 3D printed homes in 3D Homes and senior-friendly homes of any type in Senior Citizen', () => {
    const tab = (k: string) => inOrganicTab(ORGANIC_SUBS.find(s => s[0] === k)![3]);
    const printed = { type: '3d-print', amenities: ['Solar'], floor: '2nd of 3' };
    const withLift = { type: 'apartment', amenities: ['Lift', 'Gym'], floor: '7th of 12' };
    const plot = { type: 'plot', amenities: ['Street lights'], floor: '' };
    expect([printed, withLift, plot].map(tab('3d'))).toEqual([true, false, false]);
    expect([printed, withLift, plot].map(tab('senior'))).toEqual([false, true, false]);
    expect([printed, withLift, plot].map(tab('all'))).toEqual([true, true, true]);
  });
});

describe('property type names', () => {
  it('uses the full category name', () => {
    expect(typeLabelOf('ceo-mansion')).toBe('Luxury Mansion');
    expect(typeLabelOf('3d-print')).toBe('3D Print Home');
    expect(typeLabelOf('apartment')).toBe('Apartment');
    expect(typeLabelOf('land')).toBe('Land Bank');
  });
});

describe('listing offers', () => {
  const api = (offer?: PropertyApi['offer']): PropertyApi =>
    ({ _id: 'p1', title: 'Skyline', type: 'apartment', status: 'available', price: 7400000, offer } as PropertyApi);

  it('maps an offer with a lower price', () => {
    expect(mapProperty(api({ label: 'Pre-launch ₹1.5 L off', price: 7250000 })).offer).toEqual(
      { label: 'Pre-launch ₹1.5 L off', price: 7250000, perk: undefined, note: undefined, until: undefined },
    );
  });

  it('drops an offer price that is not below the list price, and offers without a label', () => {
    expect(mapProperty(api({ label: 'Free solar', price: 9000000 })).offer?.price).toBeUndefined();
    expect(mapProperty(api({ price: 7000000 })).offer).toBeUndefined();
    expect(mapProperty(api()).offer).toBeUndefined();
  });
});
