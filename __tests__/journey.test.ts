import {
  BUY_STAGES, buyCeiling, buyStage, getJ, jAdvanceBuy, jEnquire, jSet, jSyncBuyDeal, jSyncBuyEnquiry,
} from '../src/context/journeyStore';
import type { Property } from '../src/types/property';

const property = { id: 'p1', title: 'Green Haven Senior Living Villa' } as Property;
const reset = () => jSet({ buys: [], compare: [], activeBuy: null, activeListing: null, listings: [] });
const buy = () => getJ().buys.find(b => b.pid === 'p1');

describe('buyer journey follows the server', () => {
  beforeEach(reset);

  it('does not mark the advisor call done on its own after an enquiry', () => {
    jest.useFakeTimers({ now: Date.parse('2026-12-10T09:00:00Z') });
    try {
      jEnquire(property, { types: ['buy'] });
      jest.setSystemTime(Date.parse('2026-12-10T10:00:00Z'));
      expect(buyStage(buy())).toBe(1);
      expect(buy()?.at.call).toBeUndefined();
    } finally {
      jest.useRealTimers();
    }
  });

  it('cannot pass the admin stage: payment steps stay locked during negotiation', () => {
    jSyncBuyDeal('p1', { dealId: 'd1', stage: 'negotiation', tokenPaid: false });
    jAdvanceBuy('p1', 8);
    expect(buyStage(buy())).toBe(3);
    expect(buyCeiling(buy())).toBe(3);
    // The deal list shows the current step's name; during negotiation it must not claim the deal is confirmed.
    expect(BUY_STAGES[buyStage(buy())][1]).toBe('Price agreement');

    jSyncBuyDeal('p1', { dealId: 'd1', stage: 'token_payment', tokenPaid: false });
    jAdvanceBuy('p1', 8);
    expect(buyStage(buy())).toBe(6);

    jSyncBuyDeal('p1', { dealId: 'd1', stage: 'token_payment', tokenPaid: true });
    expect(buyStage(buy())).toBe(8);
  });

  it('restores an open enquiry and its booked visit from the API after a restart', () => {
    jSyncBuyEnquiry('p1', {
      enquiryId: 'e1',
      referenceId: 'BG-ENQ-1',
      submittedAt: Date.parse('2026-12-09T08:00:00Z'),
      visit: { visitId: 'v1', ref: 'BG-VIS-1', date: '12 Dec 2026', slot: '4:30 PM', status: 'scheduled' },
    });
    const restored = buy();
    expect(restored?.enquiry).toEqual(expect.objectContaining({ enquiryId: 'e1', referenceId: 'BG-ENQ-1' }));
    expect(restored?.visit).toEqual(expect.objectContaining({ visitId: 'v1', status: 'scheduled', slot: '4:30 PM' }));
    expect(buyStage(restored)).toBe(2);

    // Syncing again (socket event, screen focus) does not duplicate or move the journey.
    jSyncBuyEnquiry('p1', { enquiryId: 'e1', submittedAt: Date.parse('2026-12-09T08:00:00Z'), visit: null });
    expect(getJ().buys).toHaveLength(1);
    expect(buyStage(buy())).toBe(2);
  });

  it('a cancelled visit does not advance a restored enquiry', () => {
    jSyncBuyEnquiry('p1', {
      enquiryId: 'e1',
      submittedAt: Date.parse('2026-12-09T08:00:00Z'),
      visit: { visitId: 'v1', ref: 'BG-VIS-1', date: '12 Dec 2026', slot: '4:30 PM', status: 'cancelled' },
    });
    expect(buyStage(buy())).toBe(1);
  });

  it('a lost deal closes the journey', () => {
    jSyncBuyDeal('p1', { dealId: 'd1', stage: 'lost', tokenPaid: false });
    expect(buy()?.cancelled).toBe(true);
  });
});
