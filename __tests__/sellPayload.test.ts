import { API_BASE_URL } from '../src/api/config';
import { getSD, sdReset, sdSet, sellEnsureDraft, sellResumeDraft } from '../src/context/sellStore';
import { clearSession, saveTokens } from '../src/lib/session';
import { buildSellWizardPayload, sellDraftFromRequest } from '../src/utils/sellApi';

/** Defaults SellDetailsScreen starts every type with (parking 1, Unfurnished), whether or not the type shows them. */
const screenDefaults = {
  title: '', propType: '', ownership: 'Freehold', facing: 'East', age: '', furnish: 'Unfurnished', furnishDetails: '',
  bhk: '', builtUp: '', carpetArea: '', floor: '', totalFloors: '', parking: 1, parkingType: '',
  area: '', landArea: '', share: '', totalValue: '', scope: '',
};
const address = { door: '12', street: 'Lake Road', area: 'Peelamedu', city: 'Coimbatore', state: 'Tamil Nadu', pin: '641004' };
const photos = ['p1', 'p2', 'p3', 'p4', 'p5'].map(p => `https://cdn.test/${p}.jpg`);

describe('buildSellWizardPayload (live sell wizard → POST /sell-requests/drafts, PATCH /me/sell-requests/:id)', () => {
  it('sends a furnished apartment with parking the way submit validation requires', () => {
    const body = buildSellWizardPayload({
      type: 'apartment',
      address,
      amenities: ['Lift', 'Security'],
      photos,
      details: {
        ...screenDefaults, title: 'Lakeview 2 BHK flat', bhk: '2', builtUp: '1150', carpetArea: '980', floor: '3', totalFloors: '8',
        age: '1 – 5 years', facing: 'North', furnish: 'Semi-Furnished', furnishDetails: ' Wardrobes, ACs ', parking: 1, parkingType: 'Covered',
      },
    }, { askingPrice: 7_200_000, negotiable: true, draftStep: 7 });

    expect(body).toEqual({
      propertyType: 'apartment',
      propertyTitle: 'Lakeview 2 BHK flat',
      askingPrice: 7_200_000,
      negotiable: true,
      address: { street: '12, Lake Road', locality: 'Peelamedu', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641004' },
      specifications: {
        bhk: '2', builtUpArea: 1150, carpetArea: 980, floor: '3', totalFloors: 8, propertyAge: '1 – 5 years', facing: 'North',
        furnishing: 'Semi-Furnished', furnishDetails: 'Wardrobes, ACs', parking: 1, parkingType: 'Covered',
      },
      amenities: ['Lift', 'Security'],
      ownershipType: 'Freehold',
      photos,
      draftStep: 7,
    });
  });

  it('sends plot area as plotArea and drops the hidden parking/furnishing defaults', () => {
    const body = buildSellWizardPayload({ type: 'plot', address, details: { ...screenDefaults, title: 'Corner plot near ring road', area: '2400', facing: 'South' } });
    expect(body.specifications).toEqual({ plotArea: 2400, facing: 'South' });
    expect(body.ownershipType).toBe('Freehold');
  });

  it("sends a villa's land area as plotArea next to its built-up area", () => {
    const body = buildSellWizardPayload({ type: 'villa', details: { ...screenDefaults, title: 'Garden villa in Saravanampatti', bhk: '4', builtUp: '2600', landArea: '3200', parking: 0 } });
    expect(body.specifications).toMatchObject({ bhk: '4', builtUpArea: 2600, plotArea: 3200, parking: 0 });
    expect(body.specifications).not.toHaveProperty('parkingType');
  });

  it('sends fractional share and total value, and interior scope without ownership', () => {
    const fractional = buildSellWizardPayload({ type: 'fractional', details: { ...screenDefaults, title: 'Beach villa 10% share', share: '10', totalValue: '25000000' } });
    expect(fractional.specifications).toEqual({ sharePercentage: 10, totalPropertyValue: 25_000_000 });
    expect(fractional.ownershipType).toBe('Freehold');

    const interior = buildSellWizardPayload({ type: 'interior', details: { ...screenDefaults, title: 'Full home interior project', scope: 'Full Home' } });
    expect(interior.specifications).toEqual({ scopeOfWork: 'Full Home' });
    expect(interior.ownershipType).toBeUndefined();
  });

  it('never sends empty address, specifications or photos, so a PATCH cannot wipe saved data', () => {
    const body = buildSellWizardPayload({ sellRequestId: 'x', type: 'apartment' }, { draftStep: 2 });
    expect(JSON.parse(JSON.stringify(body))).toEqual({ propertyType: 'apartment', draftStep: 2 });
  });

  it('round-trips a saved draft through sellDraftFromRequest', () => {
    const saved = {
      _id: 'a'.repeat(24), status: 'draft', propertyType: 'villa', propertyTitle: 'Garden villa in Saravanampatti', askingPrice: 18_500_000, negotiable: false,
      ownershipType: 'Leasehold', photos,
      address: { street: '12, Lake Road', locality: 'Peelamedu', city: 'Coimbatore', pincode: '641004' },
      specifications: { bhk: '4', builtUpArea: 2600, plotArea: 3200, facing: 'East', furnishing: 'Furnished', furnishDetails: 'Teak', parking: 2, parkingType: 'Covered' },
    };
    const draft = { ...sellDraftFromRequest(saved), type: 'villa' };
    const body = buildSellWizardPayload(draft);
    expect(body).toMatchObject({
      propertyTitle: saved.propertyTitle, askingPrice: saved.askingPrice, negotiable: false, ownershipType: 'Leasehold', photos,
      address: { street: '12, Lake Road', locality: 'Peelamedu', city: 'Coimbatore', pincode: '641004' },
      specifications: saved.specifications,
    });
  });
});

describe('sell draft store against the API client', () => {
  const calls: { url: string; method: string; body?: unknown }[] = [];
  const respond = (status: number, body: unknown) =>
    Promise.resolve({ status, ok: status < 300, text: () => Promise.resolve(JSON.stringify(body)) } as unknown as Response);

  beforeEach(async () => {
    calls.length = 0;
    sdReset();
    await clearSession();
    await saveTokens('A1', 'R1');
  });

  it('creates the draft once on the first photo upload and reuses it', async () => {
    (globalThis as any).fetch = jest.fn((url: string, init: RequestInit) => {
      calls.push({ url, method: String(init.method || 'GET'), body: init.body ? JSON.parse(String(init.body)) : undefined });
      return respond(201, { data: { _id: 'b'.repeat(24), status: 'draft' } });
    });
    sdSet({ type: 'plot', address, details: { ...screenDefaults, title: 'Corner plot near ring road', area: '2400' } });
    expect(await sellEnsureDraft(6)).toBe('b'.repeat(24));
    expect(await sellEnsureDraft(6)).toBe('b'.repeat(24));
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ url: `${API_BASE_URL}/sell-requests/drafts`, method: 'POST' });
    expect((calls[0].body as any).specifications).toEqual({ plotArea: 2400, facing: 'East' });
  });

  it('resuming a draft loads it from the API before the wizard saves again', async () => {
    const id = 'c'.repeat(24);
    (globalThis as any).fetch = jest.fn((url: string) => {
      calls.push({ url, method: 'GET' });
      return respond(200, { data: { _id: id, status: 'draft', propertyType: 'apartment', propertyTitle: 'Lakeview 2 BHK flat', photos, address: { street: 'Lake Road', pincode: '641004' }, specifications: { bhk: '2', builtUpArea: 1150 } } });
    });
    await sellResumeDraft(id, 'apartment');
    expect(calls[0].url).toBe(`${API_BASE_URL}/me/sell-requests/${id}`);
    expect(getSD()).toMatchObject({ sellRequestId: id, type: 'apartment', photos, details: { title: 'Lakeview 2 BHK flat', bhk: '2', builtUp: '1150' }, address: { street: 'Lake Road', pin: '641004' } });
    expect(buildSellWizardPayload(getSD()).photos).toEqual(photos);
  });
});
