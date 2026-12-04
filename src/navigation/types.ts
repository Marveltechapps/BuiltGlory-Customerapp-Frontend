// Every screen the navigator can show. 'samples' is the starter feature that
// reads GET /api/samples; the rest are the Builtglory design screens.
export type ScreenName =
  | 'samples'
  // Auth & Onboarding
  | 'splash' | 'onboarding' | 'login' | 'otp' | 'profileSetup' | 'createPassword' | 'locationType' | 'terms' | 'permissions'
  // Home & Navigation
  | 'home' | 'search' | 'featured' | 'upcoming' | 'help' | 'coachMarks'
  // Buy Flow
  | 'buyTypes' | 'filters' | 'buyList' | 'propertyDetail' | 'floorPlan' | 'specs' | 'locationView' | 'advantages'
  | 'vrTour' | 'aerial' | 'shareProperty' | 'enquiry' | 'enquirySuccess' | 'visitCalendar' | 'rescheduleVisit'
  | 'visitConfirmation' | 'nriVideoCall' | 'nriVideoConfirm' | 'buyerDeal' | 'documentsShared' | 'buyerKyc'
  | 'payment' | 'paymentSuccess' | 'paymentFailure' | 'registrationDetails' | 'cancelEnquiry' | 'propertyWithdrawn' | 'soldOut'
  | 'organic'
  // Sell Flow
  | 'sellIntent' | 'sellAddress' | 'sellType' | 'sellDetails' | 'sellAmenities' | 'sellPhotos' | 'sellPrice'
  | 'sellSuccess' | 'draftSuccess' | 'editListing' | 'verificationStatus' | 'reupload' | 'offer' | 'acceptNegotiate'
  | 'negotiationStatus' | 'offerAccepted' | 'dealConfirmed' | 'paymentSchedule' | 'sellRegistration' | 'dealComplete' | 'rejectedListing'
  // Profile & Account
  | 'guestProfile' | 'profile' | 'profileEdit' | 'changePhone' | 'myListings' | 'myDrafts' | 'myVisits' | 'myDeals'
  | 'listingDetail' | 'noListings' | 'myEnquiries' | 'enquiryDetail' | 'noEnquiries' | 'notifications' | 'pdfViewer' | 'termsOfUse'
  // Settings & Help
  | 'settingsMain' | 'notificationSettings' | 'appSettings' | 'accountSettings' | 'accountDeletion' | 'helpFaqs'
  | 'faqTopic' | 'customerSupport' | 'liveChat' | 'callUs' | 'aboutUs'
  // Global
  | 'offline' | 'forceUpdate' | 'maintenance' | 'sessionExpiry'
  // Extras
  | 'favorites' | 'compare' | 'advancedFilters' | 'mapView' | 'sellEnquiries' | 'sellVisitMgmt' | 'sellChat'
  | 'offers' | 'newsInsights' | 'generalInfo' | 'helpFeedback';

export type TabId = 'home' | 'buy' | 'sell' | 'profile';
export type Flow = string;
export type ResumeTarget = ScreenName;
export type ScreenParamMap = Ctx;

/** Free-form context passed between screens (selected property, origin, form values). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Ctx = Record<string, any>;

export interface NavEntry {
  screen: ScreenName;
  ctx: Ctx;
}

export interface GateInfo {
  reason: string;
  target?: ScreenName;
  ctx?: Ctx;
}

/** Props every design screen receives from the navigator. The type argument names the screen for older callers. */
export interface ScreenProps<_Name extends string = ScreenName> {
  go: (screen: ScreenName, ctx?: Ctx) => void;
  params: Ctx;
  back: () => void;
  jump: (screen: ScreenName) => void;
  ctx: Ctx;
  fav: Set<string>;
  toggleFav: (id: string) => void;
  onNav: (tab: TabId) => void;
  guest: boolean;
  /** Open login for a guest; `mode` picks the Sign in or Sign up tab. */
  signIn: (resume?: GateInfo | null, mode?: 'signin' | 'signup') => void;
  onGuest: () => void;
  onNext: () => void;
  onDone: () => void;
}
