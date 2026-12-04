import { apiRequest } from '../api';

export type CallbackSource =
  | 'help_support'
  | 'profile_support'
  | 'property_detail'
  | 'payment'
  | 'interior'
  | string;

export type CallbackCategory =
  | 'property_inquiry'
  | 'pricing'
  | 'technical_issue'
  | 'complaint'
  | 'general'
  | 'stage_payment'
  | 'interior'
  | string;

export type CreateCallbackInput = {
  source: CallbackSource;
  sourceScreen?: string;
  category: CallbackCategory;
  bestTimePreference?: 'morning' | 'afternoon' | 'evening';
  propertyId?: string;
  reason?: string;
};

export type CallbackApi = {
  _id: string;
  status?: string;
  [key: string]: unknown;
};

export async function requestCallback(
  body: CreateCallbackInput,
): Promise<CallbackApi> {
  const { data } = await apiRequest<CallbackApi>('/callbacks', {
    method: 'POST',
    body,
  });
  return data;
}

export type CallbackSlot = 'morning' | 'afternoon' | 'evening';

/** Customer-support callback. Name and phone stay on the signed-in account; the slot is the preferred time. */
export async function submitCallback(input: {
  name?: string;
  phone?: string;
  slot: CallbackSlot;
  source: CallbackSource;
  sourceScreen?: string;
  category?: CallbackCategory;
  reason?: string;
}): Promise<CallbackApi> {
  const note = [input.reason, input.name, input.phone].filter(Boolean).join(' · ');
  return requestCallback({
    source: input.source,
    sourceScreen: input.sourceScreen,
    category: input.category || 'general',
    bestTimePreference: input.slot,
    reason: note || undefined,
  });
}
