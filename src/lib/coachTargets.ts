import { useEffect, useState, type RefObject } from 'react';
import type { View } from 'react-native';

// Whether the coach-mark overlay is showing: Home holds its hero banner on the Buy & Sell slide
// meanwhile, since the first step spotlights the search box.
let coachOpen = false;
const coachSubs = new Set<(open: boolean) => void>();
export function setCoachOpen(open: boolean) {
  coachOpen = open;
  coachSubs.forEach(fn => fn(open));
}
export function useCoachOpen(): boolean {
  const [open, setOpen] = useState(coachOpen);
  useEffect(() => {
    coachSubs.add(setOpen);
    setOpen(coachOpen);
    return () => { coachSubs.delete(setOpen); };
  }, []);
  return open;
}

// Home's scroll position while the overlay is open, so a step can bring its target above the bottom nav.
let scroller: ((y: number) => void) | null = null;
let scrolledTo = 0;
export function setCoachScroller(fn: ((y: number) => void) | null) {
  scroller = fn;
  scrolledTo = 0;
}
export function coachScrollTo(y: number) {
  scrolledTo = Math.max(0, Math.round(y));
  scroller?.(scrolledTo);
}
export const coachScrollY = () => scrolledTo;

// Screen rectangles of the Home elements the coach marks spotlight.
// Home registers the views; the overlay re-measures them when it opens.
export interface Rect { x: number; y: number; w: number; h: number }
export type CoachKey = 'search' | 'buy' | 'sell';

export const coachTargets: Partial<Record<CoachKey, Rect>> = {};
export const coachViews: Partial<Record<CoachKey, RefObject<View | null>>> = {};

/**
 * Measure a registered target in page coordinates (relative to the full-screen root).
 * measureInWindow is avoided: on Android it leaves out the translucent status bar.
 */
export function measureCoachTarget(key: CoachKey, done: (r: Rect) => void) {
  coachViews[key]?.current?.measure((_x, _y, w, h, x, y) => {
    if (!w || !h) return;
    const r = { x, y, w, h };
    coachTargets[key] = r;
    done(r);
  });
}
