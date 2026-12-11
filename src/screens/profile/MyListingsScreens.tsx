import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Icon } from '../../components/icons/Icon';
import { AppScreen } from '../../components/layout/AppScreen';
import { PhotoPlaceholder } from '../../components/PhotoPlaceholder';
import { Grid } from '../../components/layout/Grid';
import { typeLabelOf } from '../../components/PropertyCard';
import { Badge, type BadgeColor } from '../../components/ui/Badge';
import { Btn } from '../../components/ui/Btn';
import { EmptyState } from '../../components/ui/EmptyState';
import { SwipeAction } from '../../components/ui/Gestures';
import { DragSheet } from '../../components/ui/Sheet';
import { Stagger } from '../../components/ui/Motion';
import { buzz, Press } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import { SELL_STEPS } from '../../config/myListings';
import { deleteDraft, getDrafts, setDrafts, type Draft } from '../../context/draftStore';
import { SELL_STAGES, jUpsertListing } from '../../context/journeyStore';
import { sellResumeDraft } from '../../context/sellStore';
import type { ScreenName, ScreenProps } from '../../navigation/types';
import * as sellRequests from '../../services/sellRequests.service';
import type { SellRequestApi } from '../../services/sellRequests.service';
import { colors, elev, ring } from '../../theme';
import { formatDateShort } from '../../utils/dates';
import { errorMessage } from '../../utils/errorMessage';
import { formatINR, groupIN } from '../../utils/format';
import { listingRecordFromSellRequest, mapSellRequestToMyListing, stageFromSellStatus } from '../../utils/sellApi';

type Go = (s: ScreenName, ctx?: Record<string, unknown>) => void;

function DraftCard({ d, go, onDelete }: { d: Draft; go: Go; onDelete: () => void }) {
  const total = SELL_STEPS.length;
  const stepIdx = Math.min(Math.max(d.step - 1, 0), total - 1);
  const pct = Math.round((Math.min(d.step, total) / total) * 100);
  const next = SELL_STEPS[stepIdx];
  return (
    <SwipeAction label="Delete" icon="trash-2" action={onDelete}>
      <View style={styles.draft}>
        <View style={styles.row12}>
          <PhotoPlaceholder tag={d.photo || d.id} src={d.photo || undefined} noPhoto={!d.photo} style={styles.thumb72}>
            <View style={[StyleSheet.absoluteFill, styles.wash]} />
            <View style={styles.tl4}><Badge color="ink">Draft</Badge></View>
          </PhotoPlaceholder>
          <View style={styles.flex1}>
            <T s={13.5} w={700} truncate>{d.title}</T>
            <T s={11} c={colors.ink500} style={[styles.mt2, styles.capitalize]}>{d.type}{d.area ? ` · ${d.area} sqft` : ''}{d.price ? ` · ${formatINR(d.price)}` : ''}</T>
            <View style={styles.progressRow}>
              <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
              <T num s={10.5} w={700} c={colors.ink500}>{pct}%</T>
            </View>
            <T s={10.5} c={colors.ink400} style={styles.mt4}>Saved {d.updated} · Next: {next[1]}</T>
          </View>
        </View>
        <View style={styles.draftActions}>
          <Press onPress={onDelete} style={styles.deleteBtn}>
            <Icon name="trash-2" size={13} color={colors.ink600} />
            <T s={12} w={700} c={colors.ink600}>Delete</T>
          </Press>
          <Press onPress={() => {
            void sellResumeDraft(d.id, d.type).catch(() => undefined)
              .finally(() => go(next[0] as ScreenName, { draft: d, type: d.type, sellRequestId: d.id, lid: d.id }));
          }} style={styles.continueBtn}>
            <T s={12} w={700} c="#FFFFFF">Continue listing</T>
            <Icon name="arrow-right" size={13} color="white" />
          </Press>
        </View>
      </View>
    </SwipeAction>
  );
}

function DraftList({ go }: { go: Go }) {
  const [list, setList] = useState<Draft[]>(getDrafts());
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const { items } = await sellRequests.listMySellRequests({ status: 'draft', limit: 100, sort: 'newest' });
      const mapped: Draft[] = items.map(sr => {
        const card = mapSellRequestToMyListing(sr);
        const step = Number((sr as { draftStep?: number }).draftStep) || 1;
        return {
          id: sr._id,
          title: card.title,
          type: card.type,
          step,
          photo: card.images[0] || '',
          price: card.price || null,
          area: card.area || null,
          updated: card.date,
        };
      });
      setDrafts(mapped);
      setList(mapped);
    } catch (e) {
      setErr(errorMessage(e));
      setList(getDrafts());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const remove = async (id: string) => {
    try {
      await sellRequests.withdrawSellRequest(id);
    } catch {
      // Still drop from local cache if withdraw fails for a pure draft.
    }
    deleteDraft(id);
    setList(getDrafts());
    buzz();
  };

  if (loading) {
    return <View style={styles.selfCenter}><ActivityIndicator color={colors.brand600} /></View>;
  }
  if (err && list.length === 0) {
    return <EmptyState icon="file-pen" title="Couldn’t load drafts" body={err} action={<Btn style={styles.selfCenter} onPress={() => void load()}>Retry</Btn>} />;
  }
  if (list.length === 0) {
    return (
      <EmptyState icon="file-pen" title="No drafts" body="Listings you save before submitting will appear here."
        action={<Btn icon="plus" style={styles.selfCenter} onPress={() => go('sellType')}>List a property</Btn>} />
    );
  }
  return (
    <Stagger style={styles.gap12} step={50}>
      {list.map(d => <DraftCard key={d.id} d={d} go={go} onDelete={() => void remove(d.id)} />)}
      <T s={11} c={colors.ink400} align="center" style={styles.pt4}>Swipe a draft left to delete it.</T>
    </Stagger>
  );
}

/** P-04c My Drafts */
export function MyDraftsScreen({ go, back, onNav }: ScreenProps) {
  return (
    <AppScreen title="My Drafts" sub="Finish and submit when you're ready" onBack={back} nav="profile" onNav={onNav}>
      <View style={styles.pad}><DraftList go={go} /></View>
    </AppScreen>
  );
}

type ShStatus = 'review' | 'verified' | 'offer' | 'sold';
const SH_META: Record<ShStatus, [string, BadgeColor, string]> = {
  review: ['In review', 'amber', 'loader'],
  verified: ['Verified · offer on the way', 'brand', 'badge-check'],
  offer: ['Offer received', 'green', 'hand-coins'],
  sold: ['Sold to Builtglory', 'ink', 'circle-check'],
};
const DAY = 86400000;

interface SellRow {
  id: string;
  photo?: string;
  title: string;
  location: string;
  city: string;
  type: string;
  bhk: number;
  area: number;
  price: number;
  submitted: number;
  status: ShStatus;
  stepN: number;
  stepLabel: string;
  offerBy: string;
  soldPrice: number;
  soldOn: string;
  ref?: string;
  days: number;
}

/** One row per sell request with a single status: In review → Verified → Offer received → Sold to Builtglory. */
function sellRow(sr: SellRequestApi): SellRow {
  const card = mapSellRequestToMyListing(sr);
  const st = stageFromSellStatus(sr.status);
  const submitted = sr.submittedAt ? new Date(sr.submittedAt).getTime() : Date.now();
  const sale = (sr.sale || {}) as { salePrice?: number; saleDate?: string };
  const soldAt = sale.saleDate ? new Date(sale.saleDate).getTime() : Date.now();
  return {
    id: sr._id, photo: card.images[0], title: card.title, location: card.location, city: card.city || '',
    type: card.type, bhk: card.bhk, area: card.area, price: card.price, submitted,
    status: st >= 12 ? 'sold' : st >= 6 ? 'offer' : st >= 5 ? 'verified' : 'review',
    stepN: Math.min(st + 1, SELL_STAGES.length), stepLabel: SELL_STAGES[Math.min(st, SELL_STAGES.length - 1)][1],
    offerBy: formatDateShort(submitted + 7 * DAY),
    soldPrice: sale.salePrice || card.price, soldOn: formatDateShort(soldAt), ref: sr.referenceId,
    days: Math.max(1, Math.round((soldAt - submitted) / DAY)),
  };
}

type ShFilter = 'All' | 'In progress' | 'Sold';

/** P-04 Sell History (replaces My Listings): every property the seller asked Builtglory to buy, newest first. */
export function SellHistoryScreen({ go, back, onNav, ctx }: ScreenProps) {
  const [filter, setFilter] = useState<ShFilter>(ctx?.tab === 'sold' ? 'Sold' : 'All');
  const [rows, setRows] = useState<SellRow[]>([]);
  const [drafts, setDraftList] = useState<Draft[]>(getDrafts());
  const [delId, setDelId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const [allRes, draftRes] = await Promise.all([
        sellRequests.listMySellRequests({ limit: 100, sort: 'newest' }),
        sellRequests.listMySellRequests({ status: 'draft', limit: 100, sort: 'newest' }),
      ]);
      const live = allRes.items.filter(sr => sr.status !== 'draft' && sr.status !== 'rejected');
      live.forEach(sr => jUpsertListing(listingRecordFromSellRequest(sr)));
      setRows(live.map(sellRow).sort((x, y) => y.submitted - x.submitted));
      const ds: Draft[] = draftRes.items.map(sr => {
        const c = mapSellRequestToMyListing(sr);
        return { id: sr._id, title: c.title, type: c.type, step: Number((sr as { draftStep?: number }).draftStep) || 1, photo: c.images[0] || '', price: c.price || null, area: c.area || null, updated: c.date };
      });
      setDrafts(ds);
      setDraftList(ds);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const removeDraft = async (id: string) => {
    try { await sellRequests.withdrawSellRequest(id); } catch { /* still drop a pure draft locally */ }
    deleteDraft(id);
    setDraftList(getDrafts());
    setDelId(null);
    buzz();
  };
  const soldN = rows.filter(r => r.status === 'sold').length;
  const shown = rows.filter(r => filter === 'All' || (filter === 'Sold' ? r.status === 'sold' : r.status !== 'sold'));
  const open = (r: SellRow) => go(r.status === 'sold' ? 'dealComplete' : 'listingDetail', { lid: r.id, sellRequestId: r.id });
  const facts = (r: SellRow) => [typeLabelOf(r.type), r.bhk > 0 ? `${r.bhk} BHK` : null, r.area ? `${groupIN(r.area)} sqft` : null].filter(Boolean) as string[];
  const tabs: [ShFilter, number][] = [['All', rows.length], ['In progress', rows.length - soldN], ['Sold', soldN]];

  return (
    <AppScreen
      title="Sell History"
      sub={loading ? 'Loading…' : `${rows.length} sell requests · ${soldN} sold to Builtglory`}
      onBack={back}
      nav="profile"
      onNav={onNav}
      onRefresh={!loading ? load : undefined}
      right={<Btn size="sm" icon="plus" onPress={() => go('sellType')}>Sell a property</Btn>}
      overlay={delId ? (
        <DragSheet title="Delete this draft?" onClose={() => setDelId(null)}>
          <T s={13.5} c={colors.ink600}>The details you've entered will be lost.</T>
          <View style={styles.sheetRow}>
            <Btn variant="outline" flex onPress={() => setDelId(null)}>Keep</Btn>
            <Btn variant="danger" flex onPress={() => { void removeDraft(delId); }}>Delete draft</Btn>
          </View>
        </DragSheet>
      ) : null}>
      <View style={styles.pad}>
        {drafts.length > 0 && (
          <View style={styles.mb20}>
            <T s={13} w={700} style={styles.mb8}>Not submitted yet</T>
            <View style={styles.gap10}>
              {drafts.map(d => {
                const next = SELL_STEPS[Math.min(Math.max(d.step, 1), SELL_STEPS.length) - 1];
                return (
                  <View key={d.id} style={styles.shDraft}>
                    <View style={styles.shDraftIcon}><Icon name="file-text" size={18} color="#64748B" /></View>
                    <View style={styles.flex1}>
                      <T s={13.5} w={700} truncate>{d.title}</T>
                      <T s={11.5} c={colors.ink500} truncate>{typeLabelOf(d.type)} · Step {Math.min(d.step, SELL_STEPS.length)} of {SELL_STEPS.length} · edited {d.updated}</T>
                    </View>
                    <Btn size="sm" onPress={() => { void sellResumeDraft(d.id, d.type).catch(() => undefined).finally(() => go(next[0] as ScreenName, { draft: d, type: d.type, sellRequestId: d.id, lid: d.id })); }}>Continue</Btn>
                    <Press onPress={() => setDelId(d.id)} accessibilityLabel={`Delete ${d.title}`} style={styles.shTrash}><Icon name="trash-2" size={16} color="#E11D48" /></Press>
                  </View>
                );
              })}
            </View>
          </View>
        )}
        <View style={styles.shTabs} accessibilityRole="tablist">
          {tabs.map(([t, n]) => (
            <Press key={t} onPress={() => { buzz(); setFilter(t); }} accessibilityRole="tab" accessibilityState={{ selected: filter === t }}
              style={[styles.shTab, filter === t ? styles.shTabOn : styles.shTabOff]}>
              <T s={13} w={700} c={filter === t ? colors.brand700 : colors.ink900}>{t} ({n})</T>
            </Press>
          ))}
        </View>
        {loading ? <ActivityIndicator color={colors.brand600} style={styles.selfCenter} />
          : err && rows.length === 0 ? <EmptyState icon="history" title="Couldn’t load your sell history" body={err} action={<Btn style={styles.selfCenter} onPress={() => void load()}>Retry</Btn>} />
          : shown.length === 0 ? <EmptyState icon="history" title="Nothing here yet" body="Properties you send to Builtglory appear here with their status." action={<Btn icon="plus" style={styles.selfCenter} onPress={() => go('sellType')}>Sell a property</Btn>} />
          : (
            <Stagger style={styles.gap12} step={50}>
              {shown.map(r => {
                const [label, tone, ic] = SH_META[r.status];
                return (
                  <View key={r.id} style={styles.shCard}>
                    <Press onPress={() => open(r)} style={styles.shTop}>
                      <PhotoPlaceholder tag={r.photo || r.id} src={r.photo} noShade style={styles.thumb76} />
                      <View style={styles.flex1}>
                        <Badge color={tone} icon={ic}>{label}</Badge>
                        <T s={14} w={700} truncate style={styles.mt4}>{r.title}</T>
                        <T s={12} c={colors.ink500} truncate>{[r.location, r.city].filter(Boolean).join(', ')} · Requested {formatDateShort(r.submitted)}</T>
                        <View style={styles.specs}>{facts(r).map(c => <View key={c} style={styles.spec}><T s={11} w={600} c={colors.ink700}>{c}</T></View>)}</View>
                      </View>
                      <Icon name="chevron-right" size={18} color="#94A3B8" style={styles.selfCenter} />
                    </Press>
                    <View style={styles.shFoot}>
                      {r.status === 'review' && (
                        <View>
                          <View style={styles.progressRow}>
                            <View style={styles.track}><View style={[styles.amberFill, { width: `${Math.round((r.stepN / SELL_STAGES.length) * 100)}%` }]} /></View>
                            <T s={11.5} w={600} c={colors.amber800}>Step {r.stepN} of {SELL_STAGES.length}</T>
                          </View>
                          <T s={12.5} c={colors.ink700} style={styles.mt6}>{r.stepLabel} · Your price <T w={700} c={colors.ink900}>{formatINR(r.price)}</T></T>
                          <T s={12.5} c={colors.ink700}>Offer expected by <T w={700} c={colors.ink900}>{r.offerBy}</T></T>
                        </View>
                      )}
                      {r.status === 'verified' && <T s={12.5} c={colors.ink700}>Your price <T w={700} c={colors.ink900}>{formatINR(r.price)}</T> · Builtglory's offer arrives within 48 hours</T>}
                      {r.status === 'offer' && (
                        <View style={styles.offerRow}>
                          <View style={styles.flex1}>
                            <T s={12.5} c={colors.ink700}>Your price <T w={700} c={colors.ink900}>{formatINR(r.price)}</T></T>
                            <T s={12.5} w={600} c={colors.emerald700}>Builtglory has sent you an offer</T>
                          </View>
                          <Btn size="sm" onPress={() => go('offer', { lid: r.id, sellRequestId: r.id })}>View offer</Btn>
                        </View>
                      )}
                      {r.status === 'sold' && (
                        <Grid cols={2} gap={12} rowGap={4}>
                          <T s={12.5} c={colors.ink700}>Sold for <T s={14} w={800} c={colors.ink900}>{formatINR(r.soldPrice)}</T></T>
                          <T s={12.5} c={colors.ink700}>on <T w={700} c={colors.ink900}>{r.soldOn}</T></T>
                          {r.ref ? <T s={12.5} c={colors.ink700}>Ref. <T w={700} c={colors.ink900}>{r.ref}</T></T> : null}
                          <T s={12.5} c={colors.ink700}>{r.days} days from request</T>
                        </Grid>
                      )}
                    </View>
                  </View>
                );
              })}
            </Stagger>
          )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  mb8: { marginBottom: 8 },
  mb20: { marginBottom: 20 },
  mt6: { marginTop: 6 },
  gap10: { gap: 10 },
  sheetRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  shDraft: { borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.ink300, backgroundColor: colors.ink50, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  shDraftIcon: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, alignItems: 'center', justifyContent: 'center' },
  shTrash: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  shTabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  shTab: { height: 36, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  shTabOn: { borderColor: colors.brand600, backgroundColor: colors.brand50 },
  shTabOff: { borderColor: colors.ink300 },
  shCard: { borderRadius: 8, borderWidth: 1, borderColor: colors.ink200, backgroundColor: colors.white, overflow: 'hidden' },
  shTop: { flexDirection: 'row', gap: 12, padding: 12 },
  thumb76: { width: 76, height: 76, borderRadius: 6 },
  shFoot: { paddingHorizontal: 12, paddingBottom: 12 },
  amberFill: { height: '100%', borderRadius: 9999, backgroundColor: colors.amber500 },
  offerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex1: { flex: 1, minWidth: 0 },
  selfCenter: { alignSelf: 'center' },
  capitalize: { textTransform: 'capitalize' },
  gap12: { gap: 12 },
  row12: { flexDirection: 'row', gap: 12 },
  inline4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  pt4: { paddingTop: 4 },
  p12: { padding: 12 },
  pad: { paddingHorizontal: 16, paddingTop: 12 },
  dimText: { opacity: 0.7 },
  draft: { borderRadius: 16, boxShadow: ring('rgba(226,232,240,0.7)'), backgroundColor: colors.white, padding: 12 },
  thumb72: { width: 72, height: 72, borderRadius: 12 },
  thumb84: { width: 84, height: 84, borderRadius: 12 },
  wash: { backgroundColor: 'rgba(255,255,255,0.35)' },
  tl4: { position: 'absolute', top: 4, left: 4 },
  tl8: { position: 'absolute', top: 8, left: 8 },
  progressRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 6, borderRadius: 9999, backgroundColor: colors.ink100, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 9999, backgroundColor: colors.brand600 },
  draftActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  deleteBtn: { height: 36, paddingHorizontal: 12, borderRadius: 9999, borderWidth: 1, borderColor: colors.ink200, flexDirection: 'row', alignItems: 'center', gap: 6 },
  continueBtn: { flex: 1, height: 36, borderRadius: 9999, backgroundColor: colors.brand600, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  specs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  spec: { backgroundColor: colors.ink100, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  card: { width: '100%', borderRadius: 16, backgroundColor: colors.white, overflow: 'hidden' },
  daysBox: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, boxShadow: elev.e2 },
  facts: { marginTop: 12, flexDirection: 'row', gap: 1, backgroundColor: colors.ink100, borderRadius: 12, overflow: 'hidden', boxShadow: ring(colors.ink100) },
  fact: { flex: 1, minWidth: 0, backgroundColor: colors.ink50, paddingHorizontal: 8, paddingVertical: 6 },
  soldTop: { flexDirection: 'row', gap: 12, padding: 12 },
  soldOverlay: { backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center' },
  soldStamp: { borderWidth: 2, borderColor: colors.white, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, transform: [{ rotate: '-12deg' }] },
  soldTags: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  soldTag: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.emerald50, boxShadow: ring(colors.emerald100), borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  activeCard: { flexDirection: 'row', gap: 12, padding: 12, boxShadow: ring('rgba(226,232,240,0.7)') },
  activeMeta: { flexDirection: 'row', gap: 12, marginTop: 4, alignItems: 'center' },
  tabsBleed: { marginHorizontal: -16 },
  tabs: { gap: 8, paddingHorizontal: 16 },
  resume: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.ink50, boxShadow: ring('rgba(226,232,240,0.7)') },
  resumeIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.white, boxShadow: ring(colors.ink200), alignItems: 'center', justifyContent: 'center' },
});

