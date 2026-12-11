import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { mapProperties, mapPropertyTypeId } from '../../api/mappers';
import { Icon } from '../../components/icons/Icon';
import { CompareToggle } from '../../components/journey/BuyParts';
import { BuyFilterSheet, BFSection, type BFSectionId } from '../../components/journey/BuyFilterParts';
import { BuyMap, BytesPanel, NriModeBanner } from '../../components/journey/BuyPanels';
import { SeniorBuyBanner } from '../../components/journey/SeniorParts';
import { AppScreen } from '../../components/layout/AppScreen';
import { PropertyCard, typeLabelOf } from '../../components/PropertyCard';
import { Btn } from '../../components/ui/Btn';
import { EmptyState } from '../../components/ui/EmptyState';
import { RiseIn } from '../../components/ui/Motion';
import { buzz, Press } from '../../components/ui/Press';
import { DragSheet } from '../../components/ui/Sheet';
import { SkeletonCard } from '../../components/ui/Skeleton';
import { T } from '../../components/ui/T';
import { Toast } from '../../components/ui/Toast';
import { bytesFor } from '../../config/buyContent';
import { PROPERTY_TYPES } from '../../config/catalog';
import {
  applyBF, BF_DEFAULT, BF_SORTS, bfCount, bfMoreCount, getBF, isSeniorFriendly, setBF, setNriMode, useBF, useNriMode, type BuyFilters,
} from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import { GuestGate } from '../profile/GuestScreens';
import * as callbacks from '../../services/callbacks.service';
import * as properties from '../../services/properties.service';
import { colors } from '../../theme';
import type { Property } from '../../types/property';
import { errorMessage } from '../../utils/errorMessage';
import { cacheProperties } from '../../utils/propertyCache';
import { filtersFromBuyFilters } from '../../utils/propertyListParams';
import { writeJson } from '../../utils/storage';

const SAVED_SEARCH_KEY = 'bg.savedSearch';

/** B-03 Buy results (web parity): search, filter pills, sort, Map/List, NRI + Senior + category banners. */
export function BuyListScreen({ go, back, ctx, fav, toggleFav, guest, signIn }: ScreenProps) {
  // Older entry points pass a single type in ctx: fold it into the shared filters once.
  useEffect(() => {
    const t: string | undefined = ctx?.type;
    const cur = getBF();
    if (t === 'senior') setBF({ ...cur, senior: true });
    else if (t && t !== 'all' && PROPERTY_TYPES.some(x => x.id === t) && !cur.types.includes(t)) setBF({ ...cur, types: [t] });
    if (ctx?.nri) setNriMode(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on entry
  }, []);
  const f = useBF();
  const nri = useNriMode();
  const [view, setView] = useState<'list' | 'map'>(ctx?.view === 'map' ? 'map' : 'list');
  const [sheet, setSheet] = useState<BFSectionId | null>(null);
  const [raw, setRaw] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState('');
  const [gate, setGate] = useState<string | null>(null);
  const [calling, setCalling] = useState(false);
  const [q, setQ] = useState(f.location);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t); }, [toast]);
  // Debounce typing into the shared filters (each change reloads from the API).
  useEffect(() => { setQ(f.location); }, [f.location]);
  useEffect(() => {
    if (q === getBF().location) return;
    const t = setTimeout(() => setBF({ ...getBF(), location: q }), 350);
    return () => clearTimeout(t);
  }, [q]);

  const up = <K extends keyof BuyFilters>(k: K, v: BuyFilters[K]) => setBF({ ...f, [k]: v });
  const seniorMode = !!f.senior;
  const kind = f.types.length === 1 ? PROPERTY_TYPES.find(t => t.id === f.types[0]) : null;
  const title = seniorMode ? 'Senior-friendly homes' : kind ? `${kind.label}${kind.sub ? ' ' + kind.sub : ''} for sale` : 'Homes for sale';
  const nF = bfCount(f);
  const moreN = bfMoreCount(f);
  const bytes = f.types.length === 1 ? bytesFor(f.types[0]) : null;
  // Only homes on sale now; the API filters cover the rest, senior access and area sort are worked out here.
  const list = applyBF(raw.filter(p => p.badge === 'For Sale'), { ...f, location: '', types: [], bhk: [], amenities: [], verified: false }, typeLabelOf);
  const cities = [...new Set(list.map(p => p.city).filter(Boolean))];
  const where = cities.length === 1 ? ` in ${cities[0]}` : '';
  const loc = f.location.trim();

  const needSignIn = (reason: string, fn: () => void) => { if (guest) { buzz(10); setGate(reason); return; } fn(); };
  const saveSearch = () => needSignIn('save this search', () => {
    void writeJson(SAVED_SEARCH_KEY, f);
    setToast('Search saved on this device');
  });
  const callBack = () => needSignIn('request a call back', async () => {
    if (calling) return;
    setCalling(true);
    try {
      await callbacks.requestCallback({
        source: 'help_support',
        sourceScreen: 'buyList:senior',
        category: 'property_inquiry',
        reason: 'Senior Citizen assisted buying — call back request',
      });
      setToast('Your advisor will call you within 30 minutes');
    } catch (e) {
      setToast(errorMessage(e));
    } finally {
      setCalling(false);
    }
  });

  const load = useCallback(() => {
    void refreshKey; // bump identity so pull-to-refresh reloads
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    // The API takes one type per request: several ticked types load in parallel and merge (web parity).
    const base = { ...filtersFromBuyFilters(f), page: 1, limit: f.senior ? 100 : 50 };
    const queries = f.types.length > 1 ? f.types.map(t => ({ ...base, type: mapPropertyTypeId(t) })) : [base];
    Promise.all(queries.map(q => properties.listProperties(q, ac.signal)))
      .then(pages => {
        if (ac.signal.aborted) return;
        const seen = new Set<string>();
        let mapped = mapProperties(pages.flatMap(r => r.items).filter(p => !seen.has(p._id) && !!seen.add(p._id)));
        // The API has no senior field: step-free access is derived from amenities / floor.
        if (f.senior) mapped = mapped.filter(isSeniorFriendly);
        cacheProperties(mapped);
        setRaw(mapped);
      })
      .catch(err => {
        if (ac.signal.aborted) return;
        setRaw([]);
        setError(errorMessage(err));
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [f, refreshKey]);

  useEffect(() => {
    const cleanup = load();
    return cleanup;
  }, [load]);

  const pill = (id: BFSectionId, label: string, active: boolean) => (
    <Press key={id} onPress={() => { buzz(); setSheet(id); }} accessibilityLabel={`${label} filter`} style={[styles.pill, active ? styles.pillOn : styles.pillOff]}>
      <T s={13} w={700} c={active ? colors.brand700 : colors.ink900} numberOfLines={1}>{label}</T>
      <Icon name="chevron-down" size={15} color={active ? colors.brand700 : colors.ink900} />
    </Press>
  );
  const sortLabel = BF_SORTS.find(([k]) => k === f.sort)?.[1] || 'Relevance';

  return (
    <AppScreen
      title={title}
      sub={loading ? 'Loading…' : error ? 'Could not load' : `${list.length} results${where}${loc ? ` for "${loc}"` : ''}`}
      onBack={back}
      overlay={
        <>
          {sheet && sheet !== 'sort' && <BuyFilterSheet id={sheet} f={f} setF={setBF} count={loading ? null : list.length} onClose={() => setSheet(null)} />}
          {sheet === 'sort' && (
            <DragSheet title="Sort by" onClose={() => setSheet(null)}>
              <BFSection id="sort" f={f} setF={v => { setBF(v); setSheet(null); }} />
            </DragSheet>
          )}
          <Toast message={toast} />
          {gate && <GuestGate reason={gate} onClose={() => setGate(null)} onSignIn={() => { setGate(null); signIn({ reason: gate, target: 'buyList', ctx: { type: 'all' } }); }} />}
        </>
      }
      onRefresh={!loading ? () => setRefreshKey(k => k + 1) : undefined}
      right={
        <Press onPress={() => { buzz(); setView(v => (v === 'map' ? 'list' : 'map')); }} accessibilityLabel={view === 'map' ? 'Show list' : 'Show map'} style={styles.viewBtn}>
          <Icon name={view === 'map' ? 'layout-grid' : 'map'} size={15} />
          <T s={13} w={700}>{view === 'map' ? 'List' : 'Map'}</T>
        </Press>
      }
      sticky={
        <View style={styles.gap8}>
          <View style={styles.search}>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Locality or project"
              placeholderTextColor={colors.ink500}
              returnKeyType="search"
              onSubmitEditing={() => setBF({ ...getBF(), location: q })}
              accessibilityLabel="Locality or project"
              style={styles.input}
            />
            {q ? (
              <Press onPress={() => { setQ(''); up('location', ''); }} accessibilityLabel="Clear search" style={styles.clearX}><Icon name="x" size={15} color="#334155" /></Press>
            ) : <Icon name="search" size={17} color="#334155" />}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.pills} keyboardShouldPersistTaps="handled">
            <View style={[styles.pill, styles.pillOff]}>
              <View style={styles.dot} />
              <T s={13} w={700}>For sale</T>
            </View>
            {pill('beds', f.bhk.length ? `${f.bhk.join(', ')} BHK` : 'Beds', f.bhk.length > 0)}
            {pill('type', f.types.length ? `Home type (${f.types.length})` : 'Home type', f.types.length > 0)}
            {pill('more', moreN ? `More (${moreN})` : 'More', moreN > 0)}
            <Btn size="sm" onPress={saveSearch}>Save search</Btn>
            {nF > 0 && (
              <Press onPress={() => { setBF({ ...BF_DEFAULT }); setQ(''); }} style={styles.clearAll}>
                <T s={13} w={700} c={colors.brand700} style={styles.underline}>Clear filters</T>
              </Press>
            )}
          </ScrollView>
        </View>
      }>
      <View style={styles.countRow}>
        <T s={13} c={colors.ink700}><T w={700} c={colors.ink900}>{loading ? '…' : list.length}</T> results</T>
        <Press onPress={() => setSheet('sort')} accessibilityLabel={`Sort: ${sortLabel}`} style={styles.sort}>
          <T s={13} w={700} c={colors.brand700}>Sort: {sortLabel}</T>
          <Icon name="chevron-down" size={14} color={colors.brand700} />
        </Press>
      </View>
      {bytes && <View style={styles.banner}><BytesPanel b={bytes} compact /></View>}
      {nri && <View style={styles.banner}><NriModeBanner onOff={() => { buzz(); setNriMode(false); }} /></View>}
      {seniorMode && <View style={styles.banner}><SeniorBuyBanner onCallBack={() => { void callBack(); }} busy={calling} /></View>}
      {loading ? (
        <View style={styles.list}>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</View>
      ) : error ? (
        <EmptyState icon="wifi-off" title="Couldn’t load properties" body={error}
          action={<Btn onPress={() => setRefreshKey(k => k + 1)}>Retry</Btn>} />
      ) : list.length === 0 ? (
        <EmptyState icon="search-x" title="No homes match your search" body="Try fewer filters or another locality."
          action={<Btn variant="outline" onPress={() => { setBF({ ...BF_DEFAULT }); setQ(''); }}>Clear filters</Btn>} />
      ) : view === 'map' ? (
        <BuyMap list={list} onOpen={p => go('propertyDetail', { p })} />
      ) : (
        <View style={styles.list}>
          {list.map((p, i) => (
            <RiseIn key={p.id} delay={Math.min(i * 50, 300)} duration={550} distance={16}>
              <View>
                <PropertyCard p={p} access={seniorMode} fav={fav.has(p.id)} onFav={() => toggleFav(p.id)} onPress={() => go('propertyDetail', { p })} />
                <CompareToggle pid={p.id} />
              </View>
            </RiseIn>
          ))}
        </View>
      )}
      <T s={11.5} c={colors.ink500} style={styles.note}>Every listing is checked by Builtglory for title, legal and site details before it goes live.</T>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  gap8: { gap: 8 },
  underline: { textDecorationLine: 'underline' },
  viewBtn: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.ink300, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6 },
  search: { height: 44, paddingLeft: 14, paddingRight: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.ink300, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, paddingVertical: 0, fontFamily: 'Inter-Regular', fontSize: 14, color: colors.ink900 },
  clearX: { width: 32, height: 32, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  bleed: { marginHorizontal: -16 },
  pills: { gap: 8, paddingHorizontal: 16, alignItems: 'center' },
  pill: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  pillOn: { borderColor: colors.brand600, backgroundColor: colors.brand50 },
  pillOff: { borderColor: colors.ink300, backgroundColor: colors.white },
  dot: { width: 8, height: 8, borderRadius: 9999, backgroundColor: colors.rose600, marginRight: 2 },
  clearAll: { height: 36, paddingHorizontal: 4, justifyContent: 'center' },
  countRow: { paddingHorizontal: 16, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  list: { paddingHorizontal: 16, marginTop: 12, gap: 14 },
  banner: { paddingHorizontal: 16, marginTop: 12 },
  note: { paddingHorizontal: 16, marginTop: 20 },
});
