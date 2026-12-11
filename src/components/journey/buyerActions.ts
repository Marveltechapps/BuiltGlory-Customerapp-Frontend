// Stage-based next steps for a buyer record (journey-buy2.jsx).
import { BUY_STAGES, buyStage, type BuyRecord } from '../../context/journeyStore';
import type { Ctx, ScreenName } from '../../navigation/types';
import type { Property } from '../../types/property';
import type { BadgeColor } from '../ui/Badge';

type Go = (s: ScreenName, ctx?: Ctx) => void;

export const buyNext = (b: BuyRecord): { label: string; key: ScreenName | null } | null => {
  const s = buyStage(b);
  if (b.cancelled) return null;
  const steps: ({ label: string; key: ScreenName | null } | null)[] = [
    null, null,
    b.visit ? (b.visit.status === 'scheduled' ? { label: 'Visit booked', key: null } : null) : { label: 'Schedule visit', key: 'visitCalendar' },
    { label: 'View offer', key: 'buyerDeal' },
    { label: 'Review documents', key: 'documentsShared' },
    { label: 'Complete KYC', key: 'buyerKyc' },
    { label: 'Pay token', key: 'payment' },
    { label: 'Pay token', key: 'payment' },
    { label: 'Registration', key: 'registrationDetails' },
    null,
  ];
  return steps[s] || null;
};

export interface JourneyAction { label: string; icon: string; fn: () => void; primary?: boolean }

/** One set of actions per stage, used on My Enquiries cards and the tracker dock. */
export const enquiryActions = (b: BuyRecord, p: Property, go: Go): JourneyAction[] => {
  const st = buyStage(b);
  const A = (label: string, icon: string, fn: () => void, primary?: boolean): JourneyAction => ({ label, icon, fn, primary });
  if (b.cancelled) return [A('Enquire again', 'rotate-ccw', () => go('enquiry', { p }), true), A('Similar', 'search', () => go('buyList', { type: p.type }))];
  switch (st) {
    case 0: case 1: return [A('Schedule visit', 'calendar-plus', () => go('visitCalendar', { p }), true), A('Call advisor', 'phone', () => go('callUs'))];
    case 2: return b.visit && b.visit.status === 'scheduled'
      ? [A('Reschedule', 'calendar-clock', () => go('rescheduleVisit', { p }), true), A('Call advisor', 'phone', () => go('callUs'))]
      : [A('Schedule visit', 'calendar-plus', () => go('visitCalendar', { p }), true), A('Call advisor', 'phone', () => go('callUs'))];
    case 3: return [A('View offer', 'handshake', () => go('buyerDeal', { p }), true), A('Call advisor', 'phone', () => go('callUs'))];
    case 4: return [A('Review docs', 'folder-open', () => go('documentsShared', { p }), true), A('View deal', 'handshake', () => go('buyerDeal', { p }))];
    case 5: return [A('Complete KYC', 'shield-check', () => go('buyerKyc', { p }), true), A('Documents', 'folder-open', () => go('documentsShared', { p }))];
    case 6: case 7: return b.payment
      ? [A('Payment status', 'clock', () => go('paymentSuccess', { p, dealId: b.dealId }), true), A('KYC details', 'id-card', () => go('buyerKyc', { p }))]
      : [A('Pay token', 'credit-card', () => go('payment', { p }), true), A('KYC details', 'id-card', () => go('buyerKyc', { p }))];
    case 8: return [A('Appointment', 'map-pin', () => go('registrationDetails', { p }), true), A('Receipt', 'receipt', () => go('pdfViewer', { title: 'Token Receipt' }))];
    default: return [A('Sale deed', 'file-down', () => go('pdfViewer', { title: 'Sale Deed' }), true), A('Receipt', 'receipt', () => go('pdfViewer', { title: 'Token Receipt' }))];
  }
};

export const buyStatus = (b: BuyRecord): [string, BadgeColor] =>
  b.cancelled ? ['Cancelled', 'rose'] : buyStage(b) >= 9 ? ['Completed', 'green'] : [BUY_STAGES[buyStage(b)][1], 'brand'];
