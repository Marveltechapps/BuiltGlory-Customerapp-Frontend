import { apiRequest } from '../api';
import type { ApiMeta, QueryParams } from '../api/types';

export type DealSide = 'buyer' | 'seller';

export type DealApi = {
  side: DealSide;
  id: string;
  title: string;
  price: number;
  stage: string;
  stageLabel?: string;
  progressPercent?: number;
  enquiryId?: string | null;
  propertyId?: string | null;
  tokenPaid?: boolean;
  sellRequestId?: string | null;
  updatedAt?: string;
  [key: string]: unknown;
};

export type BuyerDealOffer = {
  offerId: string;
  amount: number;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'superseded';
  createdAt?: string | null;
  respondedAt?: string | null;
  responseNotes?: string | null;
};

export type BuyerTokenPayment = {
  _id: string;
  referenceId?: string | null;
  amount: number;
  method?: string | null;
  status: 'initiated' | 'pending' | 'verified' | 'rejected' | 'refunded' | string;
  submittedAt?: string | null;
  verifiedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
};

export type BuyerDealDocument = {
  _id?: string;
  documentId: string;
  referenceId?: string | null;
  name: string;
  meta?: string;
  purpose?: string | null;
  documentType?: string | null;
  url?: string | null;
  status?: string | null;
  createdAt?: string | null;
};

export type BuyerDealRegistration = {
  appointment?: {
    date?: string | null;
    time?: string | null;
    office?: string | null;
    address?: string | null;
  };
  status?: string | null;
  checklist?: string[];
};

export type BuyerDealDocumentsApi = {
  dealId: string;
  propertyId?: string | null;
  propertyTitle?: string | null;
  stage?: string;
  documents: BuyerDealDocument[];
  registration?: BuyerDealRegistration | null;
  documentation?: Record<string, unknown> | null;
};

export type BuyerDealDetailApi = {
  _id: string;
  referenceId?: string | null;
  stage?: string;
  propertyId?: string | null;
  propertySnapshot?: { title?: string; price?: number; [key: string]: unknown } | null;
  financials?: Record<string, unknown> | null;
  sourceEnquiryId?: string | null;
  registration?: BuyerDealRegistration | null;
  documents?: BuyerDealDocument[];
  /** Builtglory price offers, newest last; the buyer answers the pending one. */
  offers?: BuyerDealOffer[];
  /** Latest token payment the buyer submitted for this deal. */
  tokenPayment?: BuyerTokenPayment | null;
  lastActivityAt?: string | null;
};

export async function listMyDeals(
  query: QueryParams = {},
  signal?: AbortSignal,
): Promise<{ items: DealApi[]; meta?: ApiMeta }> {
  const { data, meta } = await apiRequest<DealApi[]>('/me/deals', {
    query,
    signal,
  });
  return { items: data || [], meta };
}

export async function getMyDeal(
  dealId: string,
  signal?: AbortSignal,
): Promise<BuyerDealDetailApi> {
  const { data } = await apiRequest<BuyerDealDetailApi>(`/me/deals/${dealId}`, { signal });
  return data;
}

/** POST /me/deals/:id/offer-decision — accept or decline Builtglory's pending price offer. */
export async function decideDealOffer(
  dealId: string,
  body: { offerId: string; decision: 'accepted' | 'rejected'; notes?: string },
): Promise<BuyerDealDetailApi> {
  const { data } = await apiRequest<BuyerDealDetailApi>(`/me/deals/${dealId}/offer-decision`, {
    method: 'POST',
    body,
  });
  return data;
}

export async function listBuyerDealDocuments(
  dealId: string,
  signal?: AbortSignal,
): Promise<BuyerDealDocumentsApi> {
  const { data } = await apiRequest<BuyerDealDocumentsApi>(
    `/me/deals/${dealId}/documents`,
    { signal },
  );
  return data;
}
