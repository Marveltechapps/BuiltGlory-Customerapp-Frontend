/**
 * Mounts every registered screen once with realistic params while the API is unavailable (503),
 * to catch render-time crashes in loading / error states. Navigation calls are recorded, not executed.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CatTile } from '../src/components/PropertyTypeGrid';
import { AppConfigProvider } from '../src/context/AppConfigContext';
import { AuthProvider } from '../src/context/AuthContext';
import { FavoritesProvider } from '../src/context/FavoritesContext';
import { SellFlowProvider } from '../src/context/SellFlowContext';
import { ToastProvider } from '../src/context/ToastContext';
import type { PropertyView } from '../src/interfaces/PropertyView';
import {
  NavContext,
  ScreenContext,
  type Navigator,
} from '../src/navigation/NavContext';
import { flowOf, SCREENS } from '../src/navigation/screens';
import type { Ctx, ScreenName } from '../src/navigation/types';
import type { BuyEnquiry } from '../src/types/enquiry';
import type { SellRequest } from '../src/types/sellRequest';
import type { Visit } from '../src/types/visit';

const property: PropertyView = {
  id: '665f1c2e9b1e8a0012345678',
  referenceId: 'PR-1001',
  title: 'Sunrise Heights',
  type: 'apartment',
  typeTag: 'apartment',
  typeLabel: 'Apartment',
  status: 'available',
  price: 8500000,
  pricePerSqft: 5862,
  bhk: 3,
  bhkLabel: '3',
  area: 1450,
  floor: '7 of 12',
  age: '1–5 years',
  facing: 'East',
  furnishing: 'Semi-furnished',
  location: 'Adyar',
  city: 'Chennai',
  fullAddress: 'Adyar, Chennai',
  latitude: 13.0,
  longitude: 80.25,
  images: [],
  amenities: ['Lift'],
  highlights: [],
  description: '',
  verified: true,
  negotiable: true,
  featured: false,
  upcoming: false,
  launchDate: null,
  views: 0,
  enquiries: 0,
  savedCount: 0,
  posted: '2 days ago',
  createdAt: null,
  soldAt: null,
  floorPlanUrl: null,
  videoUrl: null,
  droneImageUrl: null,
  tour3dUrl: null,
  advantages: { investment: [], location: [], connectivity: [] },
  nearbyPlaces: [],
  savedByUsers: [],
};
const visit: Visit = {
  _id: '665f1c2e9b1e8a0012345679',
  referenceId: 'VS-1',
  buyerId: 'u1',
  propertyId: property.id,
  enquiryId: '665f1c2e9b1e8a0012345680',
  visitDate: '2026-12-24T00:00:00.000Z',
  visitTime: '11:00 AM',
  visitType: 'physical',
  status: 'scheduled',
};
const enquiry: BuyEnquiry = {
  _id: '665f1c2e9b1e8a0012345680',
  referenceId: 'BE-1',
  buyerId: 'u1',
  propertyId: property.id,
  propertySnapshot: {
    title: 'Sunrise Heights',
    price: 8500000,
    location: 'Adyar',
  },
  preferredContact: 'phone',
  interestType: 'schedule_visit',
  status: 'visit_scheduled',
  visits: [visit],
};
const request = {
  _id: '665f1c2e9b1e8a0012345681',
  referenceId: 'SR-1',
  sellerId: 'u1',
  status: 'draft',
  propertyTitle: 'Sunrise Heights',
} as SellRequest;
const id = request._id;

const PARAMS: Partial<Record<ScreenName, Ctx>> = {
  splash: undefined,
  onboarding: undefined,
  login: undefined,
  otp: { phone: '9876543210', requestId: 'req' },
  profileSetup: undefined,
  createPassword: undefined,
  locationType: undefined,
  terms: undefined,
  permissions: undefined,
  home: undefined,
  search: undefined,
  featured: undefined,
  upcoming: undefined,
  help: undefined,
  coachMarks: undefined,
  buyTypes: undefined,
  filters: { filters: {} },
  buyList: { filters: { typeId: 'apartment', apiType: 'apartment' } },
  propertyDetail: { id: property.id, property },
  floorPlan: { property },
  specs: { property },
  locationView: { property },
  advantages: { property },
  vrTour: { property },
  aerial: { property },
  shareProperty: { property },
  enquiry: { property },
  enquirySuccess: { property, enquiry },
  visitCalendar: { property, enquiryId: enquiry._id },
  rescheduleVisit: { visit, property },
  visitConfirmation: { visit, property },
  nriVideoCall: { property },
  nriVideoConfirm: { property, visit, language: 'tamil' },
  buyerDeal: { enquiryId: enquiry._id },
  documentsShared: { enquiryId: enquiry._id },
  buyerKyc: { enquiryId: enquiry._id },
  payment: { enquiryId: enquiry._id },
  paymentSuccess: { enquiryId: enquiry._id },
  paymentFailure: {
    enquiryId: enquiry._id,
    reason: 'Bank declined the transaction.',
  },
  registrationDetails: { enquiryId: enquiry._id },
  cancelEnquiry: { visit, title: 'Sunrise Heights' },
  propertyWithdrawn: { enquiry },
  soldOut: { property },
  organic: { sub: 'homes' },
  favorites: undefined,
  compare: { property },
  advancedFilters: { filters: {} },
  mapView: { property },
  sellType: undefined,
  sellIntent: { type: 'apartment' },
  sellAddress: undefined,
  sellDetails: undefined,
  sellAmenities: undefined,
  sellPhotos: undefined,
  sellPrice: undefined,
  sellSuccess: { request },
  draftSuccess: { request },
  editListing: { id },
  verificationStatus: { id },
  reupload: { id },
  offer: { id },
  acceptNegotiate: { id, mode: 'negotiate' },
  negotiationStatus: { id },
  offerAccepted: { id },
  dealConfirmed: { id },
  paymentSchedule: { id },
  sellRegistration: { id },
  dealComplete: { id },
  rejectedListing: { id },
  sellEnquiries: { id },
  sellVisitMgmt: { id },
  sellChat: { id },
  guestProfile: undefined,
  profile: undefined,
  profileEdit: undefined,
  changePhone: undefined,
  myListings: undefined,
  myDrafts: undefined,
  myVisits: undefined,
  myDeals: undefined,
  listingDetail: { id },
  noListings: undefined,
  myEnquiries: undefined,
  enquiryDetail: { id: enquiry._id },
  customerRequests: { entityType: 'sales_deal', entityId: '64b000000000000000000001', title: 'Test home' },
  noEnquiries: undefined,
  notifications: undefined,
  pdfViewer: {
    doc: { name: 'Sale Deed', url: 'https://example.com/sale-deed.pdf' },
  },
  termsOfUse: undefined,
  offers: undefined,
  newsInsights: undefined,
  generalInfo: undefined,
  helpFeedback: undefined,
  settingsMain: undefined,
  notificationSettings: undefined,
  appSettings: undefined,
  accountSettings: undefined,
  accountDeletion: undefined,
  helpFaqs: undefined,
  faqTopic: { topicId: 'buying' },
  customerSupport: undefined,
  liveChat: undefined,
  callUs: undefined,
  aboutUs: undefined,
  offline: undefined,
  forceUpdate: undefined,
  maintenance: undefined,
  sessionExpiry: undefined,
};

const nav: Navigator = {
  go: jest.fn(),
  back: jest.fn(),
  jump: jest.fn(),
  reset: jest.fn(),
  replace: jest.fn(),
  popTo: jest.fn(),
  onNav: jest.fn(),
  signIn: jest.fn(),
  finishSignIn: jest.fn(),
  stack: [],
};

jest.setTimeout(30000);

const metrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

beforeAll(() => {
  (globalThis as any).fetch = jest.fn(() =>
    Promise.resolve({
      status: 503,
      ok: false,
      text: () =>
        Promise.resolve(
          JSON.stringify({
            error: { code: 'UNAVAILABLE', message: 'Service unavailable' },
          }),
        ),
    }),
  );
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

/** Mounts a registered screen with its PARAMS entry. */
async function mount(name: ScreenName): Promise<ReactTestRenderer.ReactTestRenderer> {
  const entry = SCREENS[name]!;
  const Comp = entry.Comp!;
  const flow = flowOf(entry.group);
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <AppConfigProvider>
          <AuthProvider>
            <FavoritesProvider>
              <SellFlowProvider>
                <ToastProvider>
                  <NavContext.Provider value={nav}>
                    <ScreenContext.Provider
                      value={{
                        name,
                        key: name,
                        focused: true,
                        flow,
                        firstVisit: false,
                      }}
                    >
                      <Comp
                        params={PARAMS[name] ?? {}}
                        go={nav.go}
                        back={nav.back}
                        jump={nav.jump}
                        ctx={PARAMS[name] ?? {}}
                        fav={new Set()}
                        toggleFav={() => undefined}
                        onNav={() => undefined}
                        guest={false}
                        signIn={() => undefined}
                        onGuest={() => undefined}
                        onNext={() => undefined}
                        onDone={() => undefined}
                      />
                    </ScreenContext.Provider>
                  </NavContext.Provider>
                </ToastProvider>
              </SellFlowProvider>
            </FavoritesProvider>
          </AuthProvider>
        </AppConfigProvider>
      </SafeAreaProvider>,
    );
    await flush();
  });
  return tree!;
}

describe('screen registry', () => {
  it('registers a component for every route', () => {
    for (const name of Object.keys(PARAMS) as ScreenName[]) {
      if (name === 'coachMarks') expect(SCREENS[name]?.Comp).toBeNull();
      else expect(SCREENS[name]?.Comp).toBeTruthy();
    }
    expect(Object.keys(SCREENS).sort()).toEqual(Object.keys(PARAMS).sort());
  });

  it.each(Object.keys(PARAMS) as ScreenName[])('renders %s', async name => {
    const entry = SCREENS[name];
    if (!entry?.Comp) return;
    const tree = await mount(name);
    expect(tree.toJSON()).toBeTruthy();
    await act(async () => {
      tree.unmount();
    });
  });

  it('offers Organic Home when buying but not when selling', async () => {
    const tiles = async (name: ScreenName) => {
      const tree = await mount(name);
      const ids = new Set(tree.root.findAllByType(CatTile).map(t => t.props.t.id as string));
      await act(async () => {
        tree.unmount();
      });
      return [...ids];
    };
    const buy = await tiles('buyTypes');
    expect(buy).toContain('organic');
    expect(await tiles('sellType')).toEqual(buy.filter(id => id !== 'organic'));
  });
});
