// Keeps the buyer journey (journeyStore) on the server's sales deals. The admin moves a deal through
// its stages on the Dashboard; the app learns about it from GET /me/deals and the `records:changed`
// socket event, never by advancing itself.
import { useCallback, useEffect, useState } from 'react';
import { mapProperty } from '../api/mappers';
import type { PropertyApi } from '../api/types';
import { getAccessToken } from '../lib/session';
import * as deals from '../services/deals.service';
import type { BuyerDealDetailApi } from '../services/deals.service';
import { listMyEnquiries } from '../services/enquiry.service';
import { onRecordChange, onRecordTypesChange } from '../services/socket.service';
import type { BuyEnquiry } from '../types/enquiry';
import type { Visit as ApiVisit } from '../types/visit';
import { formatDateShort } from '../utils/dates';
import { errorMessage } from '../utils/errorMessage';
import { cacheProperty, getCachedProperty } from '../utils/propertyCache';
import { jSyncBuyDeal, jSyncBuyEnquiry, type ServerBuyEnquiry } from './journeyStore';

const BUY_REF_TYPES = ['sales_deal', 'payment', 'buy_enquiry'];

let inFlight: Promise<void> | null = null;
let again = false;

const latestVisit = (visits: ApiVisit[] = []): ServerBuyEnquiry['visit'] => {
  const visit = [...visits].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
  if (!visit) return null;
  const day = new Date(visit.visitDate);
  return {
    visitId: visit._id,
    ref: visit.referenceId,
    date: Number.isNaN(day.getTime()) ? String(visit.visitDate) : formatDateShort(day),
    slot: visit.visitTime || '',
    status: visit.status === 'completed' ? 'completed' : visit.status === 'cancelled' ? 'cancelled' : 'scheduled',
  };
};

/** Open enquiries come back after an app restart; closed ones stay off the journey. */
async function pullBuyerEnquiries() {
  const { data } = await listMyEnquiries({ sort: 'newest', limit: 50 });
  for (const row of (data || []) as BuyEnquiry[]) {
    if (!row.propertyId || row.status === 'closed') continue;
    const pid = String(row.propertyId);
    if (!getCachedProperty(pid) && row.propertySnapshot?.title) {
      cacheProperty(mapProperty({ _id: pid, title: row.propertySnapshot.title, price: row.propertySnapshot.price } as PropertyApi));
    }
    jSyncBuyEnquiry(pid, {
      enquiryId: row._id,
      referenceId: row.referenceId,
      submittedAt: Date.parse(row.submittedAt || row.createdAt || '') || Date.now(),
      visit: latestVisit(row.visits),
    });
  }
}

async function pullBuyerDeals() {
  await pullBuyerEnquiries();
  const { items } = await deals.listMyDeals({ limit: 50 });
  for (const row of items) {
    if (row.side !== 'buyer' || !row.propertyId) continue;
    const pid = String(row.propertyId);
    // Reserved and sold homes are not on the public detail API; the deal row has what the journey shows.
    if (!getCachedProperty(pid)) {
      cacheProperty(mapProperty({
        _id: pid,
        title: row.title,
        price: row.price,
        media: { coverPhoto: typeof row.coverPhoto === 'string' ? row.coverPhoto : undefined },
      } as PropertyApi));
    }
    jSyncBuyDeal(pid, { dealId: row.id, stage: row.stage, tokenPaid: Boolean(row.tokenPaid) });
  }
}

/** Refresh every buyer deal into the journey store. Concurrent calls share one request. */
export function syncBuyerDeals(): Promise<void> {
  if (!getAccessToken()) return Promise.resolve();
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    do {
      again = false;
      await pullBuyerDeals();
    } while (again);
  })()
    .catch(() => undefined)
    .finally(() => { inFlight = null; });
  return inFlight;
}

/** Sync buyer deals on mount and whenever the API reports a deal, payment or enquiry change. */
export function useBuyerDealSync(): void {
  useEffect(() => {
    void syncBuyerDeals();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = onRecordTypesChange(BUY_REF_TYPES, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void syncBuyerDeals(); }, 300);
    });
    return () => {
      if (timer) clearTimeout(timer);
      off();
    };
  }, []);
}

/** GET /me/deals/:id, refetched when the API reports a change to this deal. */
export function useBuyerDealDetail(dealId: string | null | undefined, pid?: string | null) {
  const [deal, setDeal] = useState<BuyerDealDetailApi | null>(null);
  const [loading, setLoading] = useState(Boolean(dealId));
  const [error, setError] = useState('');

  const apply = useCallback((detail: BuyerDealDetailApi) => {
    setDeal(detail);
    if (pid && detail.stage) {
      jSyncBuyDeal(pid, { dealId: detail._id, stage: detail.stage, tokenPaid: Boolean(detail.financials?.tokenPaid) });
    }
  }, [pid]);

  const reload = useCallback(async () => {
    if (!dealId) {
      setDeal(null);
      setLoading(false);
      return;
    }
    try {
      apply(await deals.getMyDeal(dealId));
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [dealId, apply]);

  useEffect(() => {
    setLoading(Boolean(dealId));
    void reload();
  }, [dealId, reload]);

  useEffect(() => (dealId ? onRecordChange('sales_deal', dealId, () => { void reload(); }) : undefined), [dealId, reload]);

  return { deal, loading, error, reload, apply };
}
