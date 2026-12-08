import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { mapProperties } from '../../api/mappers';
import { Icon } from '../../components/icons/Icon';
import { BytesPanel } from '../../components/journey/BuyPanels';
import { DockBar } from '../../components/layout/AppScreen';
import { Grid } from '../../components/layout/Grid';
import { Screen, TopBar } from '../../components/layout/Screen';
import { MapCanvas } from '../../components/MapCanvas';
import { PhotoPlaceholder } from '../../components/PhotoPlaceholder';
import { PropertyCard, typeLabelOf } from '../../components/PropertyCard';
import { TileMap } from '../../components/TileMap';
import { Btn } from '../../components/ui/Btn';
import { EmptyState } from '../../components/ui/EmptyState';
import { SwipeGallery } from '../../components/ui/Gestures';
import { buzz, Press } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import { Toast } from '../../components/ui/Toast';
import { bytesFor } from '../../config/buyContent';
import { PROPERTY_TYPES, SPECS } from '../../config/sampleData';
import { getJ, jToggleCompare } from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import * as properties from '../../services/properties.service';
import { colors } from '../../theme';
import type { Property } from '../../types/property';
import { formatINR, groupIN } from '../../utils/format';
import { mapsUrl, openUrl } from '../../utils/links';
import { galleryFor } from '../../utils/photos';
import { cacheProperties } from '../../utils/propertyCache';
import { useResolvedProperty } from '../../utils/useResolvedProperty';

/** Indicative EMI: 80% loan, 8.5% p.a., 20 years. */
export const emiOf = (price: number) => {
  const P = price * 0.8, r = 0.085 / 12, n = 240;
  return Math.round((P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
};
const AMEN_ICON: Record<string, string> = Object.fromEntries(SPECS.map(x => [x.label.toLowerCase(), x.icon]));
const DETAIL_TABS: [string, string][] = [['overview', 'Overview'], ['facts', 'Facts & features'], ['amenities', 'Amenities'], ['floor', 'Floor plans'], ['location', 'Location'], ['similar', 'Similar homes']];
const PLANS: [string, string][] = [['Plan 1', '#34D399,#10B981'], ['Plan 2', '#FBBF24,#F59E0B'], ['Plan 3', '#FB7185,#EC4899']];
const TABS_H = 44;

function H2({ children }: { children: React.ReactNode }) {
  return <T display s={19} w={800} ls={-0.02} style={styles.h2}>{children}</T>;
}

function PhotoViewer({ p, gallery, index, onIndex, onClose }: { p: Property; gallery: string[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const n = gallery.length;
  return (
    <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal accessibilityLabel="Photos">
      <View style={styles.viewerHead}>
        <View style={styles.flex1}>
          <T s={14} w={700} c={colors.white} truncate>{p.title}</T>
          <T s={12} c="rgba(255,255,255,0.7)" truncate>{[p.location, p.city].filter(Boolean).join(', ')}</T>
        </View>
        <T num s={13} w={600} c="rgba(255,255,255,0.8)">{index + 1} / {n}</T>
        <Pressable onPress={onClose} style={styles.viewerClose} accessibilityLabel="Close photos"><Icon name="x" size={20} color="#fff" /></Pressable>
      </View>
      <View style={styles.flex1}>
        <SwipeGallery count={n} index={index} onIndex={onIndex} style={styles.flex1}>
          {gallery.map((k, i) => (
            <View key={i} style={styles.viewerSlide}>
              <PhotoPlaceholder tag={k} noShade style={styles.viewerPhoto} />
            </View>
          ))}
        </SwipeGallery>
        <Pressable onPress={() => onIndex((index - 1 + n) % n)} style={[styles.viewerNav, styles.left12]} accessibilityLabel="Previous photo"><Icon name="chevron-left" size={22} color="#fff" /></Pressable>
        <Pressable onPress={() => onIndex((index + 1) % n)} style={[styles.viewerNav, styles.right12]} accessibilityLabel="Next photo"><Icon name="chevron-right" size={22} color="#fff" /></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
        {gallery.map((k, i) => (
          <Pressable key={i} onPress={() => onIndex(i)} accessibilityLabel={`Photo ${i + 1}`} accessibilityState={{ selected: i === index }}
            style={[styles.thumb, i === index ? styles.thumbOn : styles.thumbOff]}>
            <PhotoPlaceholder tag={k} noShade style={StyleSheet.absoluteFill} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/** B-04 Property detail (web parity): 1 large + 4 small photos · price header · pinned section tabs · sticky contact bar. */
export function PropertyDetailScreen({ go, back, ctx, fav, toggleFav }: ScreenProps) {
  const { property: p, loading, error } = useResolvedProperty(ctx);
  const insets = useSafeAreaInsets();
  const narrow = useWindowDimensions().width < 400;
  const [img, setImg] = useState(0);
  const [viewer, setViewer] = useState(false);
  const [tab, setTab] = useState('overview');
  const [toast, setToast] = useState('');
  const [similar, setSimilar] = useState<Property[]>([]);
  const [dockH, setDockH] = useState(150);
  const scroll = useRef<ScrollView>(null);
  const secY = useRef<Record<string, number>>({});
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 1800); return () => clearTimeout(t); }, [toast]);

  useEffect(() => {
    if (p?.soldOut) go('soldOut', { p });
  }, [p, go]);

  // Similar homes: same type first, then others.
  const pid = p?.id;
  const ptype = p?.type;
  useEffect(() => {
    if (!pid) return;
    const ac = new AbortController();
    properties.listProperties({ limit: 20, page: 1 }, ac.signal)
      .then(res => {
        if (ac.signal.aborted) return;
        const list = mapProperties(res.items).filter(x => x.id !== pid && x.badge !== 'Sold');
        cacheProperties(list);
        setSimilar([...list.filter(x => x.type === ptype), ...list.filter(x => x.type !== ptype)].slice(0, 4));
      })
      .catch(() => { if (!ac.signal.aborted) setSimilar([]); });
    return () => ac.abort();
  }, [pid, ptype]);

  if (loading) {
    return (
      <Screen>
        <TopBar onBack={back} title="Property" />
        <View style={styles.centerLoad}><ActivityIndicator color={colors.brand600} size="large" /></View>
      </Screen>
    );
  }
  if (!p) {
    return (
      <Screen>
        <TopBar onBack={back} title="Property" />
        <EmptyState icon="building-2" title="Property not found" body={error || 'This listing may have been removed.'}
          action={<Btn onPress={back}>Go back</Btn>} />
      </Screen>
    );
  }

  const gallery = galleryFor(p);
  const isFav = fav.has(p.id);
  const up = p.badge === 'Upcoming';
  const kind = PROPERTY_TYPES.find(x => x.id === p.type);
  const typeLabel = kind ? `${kind.label}${kind.sub ? ' ' + kind.sub : ''}` : typeLabelOf(p.type);
  const bytes = bytesFor(p.type);
  const tabs: [string, string][] = [DETAIL_TABS[0], ...(bytes ? [['why', bytes.why] as [string, string]] : []), ...DETAIL_TABS.slice(1)];
  const highlights: [string, string, string][] = [
    ['home', 'Type', typeLabel], ['bed-double', 'Configuration', p.bhk > 0 ? `${p.bhk} BHK` : '—'],
    ['ruler', 'Built-up area', `${groupIN(p.area)} sqft`], ['building', 'Floor', p.floor || '—'],
    ['compass', 'Facing', p.facing || '—'], ['trending-up', 'Price per sqft', p.sqftPrice ? formatINR(p.sqftPrice) : '—'],
  ];
  // Facts & features: the listing's own details from the API.
  const facts: [string, string][] = ([
    ['Property type', typeLabel],
    ['Configuration', p.bhk > 0 ? `${p.bhk} BHK` : null],
    ['Built-up area', p.area ? `${groupIN(p.area)} sqft` : null],
    ['Floor', p.floor && p.floor !== '—' ? p.floor : null],
    ['Unit', p.flatNo && p.flatNo !== '—' ? p.flatNo : null],
    ['Facing', p.facing || null],
    ['Furnishing', p.furnishing || null],
    ['Age of property', p.propertyAge || null],
    ['Parking', p.parking != null ? String(p.parking) : null],
    ['Builder', p.builder || null],
    ['Price', p.negotiable ? 'Negotiable' : 'Fixed'],
  ] as [string, string | null][]).filter((x): x is [string, string] => !!x[1]);
  const inCompare = getJ().compare.includes(p.id);
  const hasCoords = typeof p.latitude === 'number' && typeof p.longitude === 'number';
  const place = [p.location, p.city].filter(Boolean).join(', ');

  const goSec = (id: string) => {
    const y = secY.current[id];
    if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - TABS_H - 8), animated: true });
    setTab(id);
    buzz();
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + TABS_H + 16;
    let cur = 'overview';
    tabs.forEach(([k]) => { const sy = secY.current[k]; if (sy != null && sy <= y) cur = k; });
    if (cur !== tab) setTab(cur);
  };
  const sec = (id: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => { secY.current[id] = e.nativeEvent.layout.y; } });
  const openAt = (i: number) => { setImg(i); setViewer(true); };

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top }} />
      {/* Own scroll view (not <Screen>): this page pins its section tabs */}
      <ScrollView
        ref={scroll}
        style={styles.flex1}
        contentContainerStyle={{ paddingBottom: dockH + 24 }}
        stickyHeaderIndices={[3]}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}>
        {/* Top row: back to search, save, share */}
        <View style={styles.topRow}>
          <Press onPress={back} style={styles.backLink} accessibilityLabel="Back to search">
            <Icon name="chevron-left" size={18} color={colors.brand700} />
            <T s={14} w={700} c={colors.brand700}>Back to search</T>
          </Press>
          <View style={styles.row}>
            <Press onPress={() => toggleFav(p.id)} accessibilityState={{ selected: isFav }} style={styles.topBtn}>
              <Icon name="heart" size={18} color={isFav ? '#E11D48' : colors.ink900} fill={isFav ? '#E11D48' : 'none'} />
              <T s={14} w={700}>{isFav ? 'Saved' : 'Save'}</T>
            </Press>
            <Press onPress={() => go('shareProperty', { p })} style={styles.topBtn}>
              <Icon name="share-2" size={18} />
              <T s={14} w={700}>Share</T>
            </Press>
          </View>
        </View>

        {/* Photos: 1 large + 4 small */}
        <View style={styles.px12}>
          <View style={styles.hero}>
            <Press onPress={() => openAt(0)} scaleTo={1} accessibilityLabel={`Open photo 1 of ${gallery.length}`}>
              <PhotoPlaceholder tag={gallery[0]} height={230} noShade />
            </Press>
            <View pointerEvents="none" style={styles.heroBadges}>
              {up ? (
                <View style={styles.badge}><Icon name="rocket" size={12} color="#B45309" /><T s={11} w={700} lh={1.2}>Upcoming launch</T></View>
              ) : p.verified ? (
                <View style={styles.badge}><Icon name="badge-check" size={12} color="#047857" /><T s={11} w={700} lh={1.2}>Legally verified</T></View>
              ) : null}
            </View>
            <View style={styles.heroActions}>
              {([['scan', '360° tour', 'vrTour'], ['plane', 'Aerial view', 'aerial']] as const).map(([ic, l, to]) => (
                <Press key={l} onPress={() => go(to, { p })} style={styles.heroAction}>
                  <Icon name={ic} size={14} color="#1259D4" />
                  <T s={12} w={700}>{l}</T>
                </Press>
              ))}
            </View>
          </View>
          {gallery.length > 1 && <Grid cols={Math.min(4, gallery.length - 1)} gap={6} style={styles.mt6}>
            {gallery.slice(1, 5).map((k, i) => (
              <Press key={k + i} onPress={() => openAt(i + 1)} scaleTo={1} accessibilityLabel={`Open photo ${i + 2} of ${gallery.length}`} style={styles.small}>
                <PhotoPlaceholder tag={k} height={62} noShade />
                {i === 3 && <View style={styles.seeAll}><T s={11} w={700} c={colors.white} align="center" lh={1.25}>See all {gallery.length} photos</T></View>}
              </Press>
            ))}
          </Grid>}
        </View>

        {/* Header: price, beds, sqft, address, status, EMI, negotiable */}
        <View style={styles.header}>
          <View style={styles.priceRow}>
            <T num s={30} w={800} lh={1.05}>{formatINR(p.price)}</T>
            <View style={styles.bedsRow}>
              {p.bhk > 0 && <T s={13}><T s={19} w={800}>{p.bhk}</T> beds</T>}
              <T s={13}><T s={19} w={800}>{groupIN(p.area)}</T> sqft</T>
            </View>
          </View>
          <T s={14} style={styles.mt8}>{p.title}{p.flatNo && p.flatNo !== '—' ? ` · ${p.flatNo}` : ''}{place ? `, ${place}` : ''}</T>
          <View style={styles.statusRow}>
            <View style={styles.row6}>
              <View style={[styles.statusDot, { backgroundColor: up ? colors.amber500 : colors.rose600 }]} />
              <T s={13} w={700}>{up ? 'Upcoming launch' : `${typeLabel} for sale`}</T>
            </View>
            <T s={13} c={colors.ink700}>Est. EMI: <T w={700} c={colors.ink900}>₹ {groupIN(emiOf(p.price))}/mo</T></T>
            <T s={13} c={colors.ink700}>{p.negotiable ? 'Price negotiable' : 'Fixed price'}</T>
          </View>
        </View>

        {/* Pinned section tabs */}
        <View style={styles.tabsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
            {tabs.map(([k, l]) => (
              <Pressable key={k} onPress={() => goSec(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={[styles.tab, tab === k && styles.tabOn]}>
                <T s={13} w={700} c={tab === k ? colors.brand700 : colors.ink700}>{l}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View {...sec('overview')} style={styles.section}>
          <H2>{'Overview'}</H2>
          <Grid cols={2} gap={8}>
            {highlights.map(([ic, l, v]) => (
              <View key={l} style={styles.hl}>
                <Icon name={ic} size={17} color="#1259D4" style={styles.mt2} />
                <View style={styles.flex1}>
                  <T s={11.5} c={colors.ink500}>{l}</T>
                  <T s={13.5} w={700} truncate>{v}</T>
                </View>
              </View>
            ))}
          </Grid>
          {p.desc ? <T s={14} lh={1.625} style={styles.mt16}>{p.desc}</T> : null}
          <View style={styles.meta}>
            {p.posted ? <T s={12.5} c={colors.ink700}>Posted {p.posted}</T> : null}
            <T s={12.5} c={colors.ink700}><T w={700} c={colors.ink900}>{groupIN(p.views)}</T> views</T>
            <T s={12.5} c={colors.ink700}><T w={700} c={colors.ink900}>{p.enquiries}</T> enquiries</T>
            <T s={12.5} c={colors.ink700}>Listed by <T w={700} c={colors.ink900}>Builtglory</T></T>
          </View>
        </View>

        {bytes && (
          <View {...sec('why')} style={styles.sectionGap}>
            <H2>{bytes.why}</H2>
            <BytesPanel b={bytes} />
          </View>
        )}

        <View {...sec('facts')} style={styles.sectionGap}>
          <H2>{'Facts & features'}</H2>
          {facts.map(([k, v]) => (
            <View key={k} style={styles.fact}>
              <T s={13.5} c={colors.ink700}>{k}</T>
              <T s={13.5} w={700} align="right" style={styles.factVal}>{v}</T>
            </View>
          ))}
          {(p.highlights || []).map(h => (
            <View key={h} style={styles.fact}>
              <T s={13.5} c={colors.ink700}>Highlight</T>
              <T s={13.5} w={700} align="right" style={styles.factVal}>{h}</T>
            </View>
          ))}
          <Press onPress={() => go('specs', { p })} style={styles.linkRow}>
            <T s={13.5} w={700} c={colors.brand700}>See full specifications</T>
            <Icon name="arrow-right" size={15} color={colors.brand700} />
          </Press>
        </View>

        <View {...sec('amenities')} style={styles.sectionGap}>
          <H2>{'Amenities'}</H2>
          {p.amenities.length ? (
            <Grid cols={2} gap={16} rowGap={12}>
              {p.amenities.map(a => (
                <View key={a} style={styles.amen}>
                  <Icon name={AMEN_ICON[a.toLowerCase()] || 'circle-check-big'} size={18} color="#1259D4" />
                  <T s={13.5} style={styles.flex1}>{a}</T>
                </View>
              ))}
            </Grid>
          ) : <T s={13.5} c={colors.ink500}>No amenities listed yet.</T>}
        </View>

        <View {...sec('floor')} style={styles.sectionGap}>
          <H2>{'Floor plans'}</H2>
          <Grid cols={3} gap={8}>
            {PLANS.map(([f, grad]) => (
              <Press key={f} onPress={() => go('floorPlan', { p })} accessibilityLabel={`Open ${f}`} style={[styles.plan, { experimental_backgroundImage: `linear-gradient(135deg, ${grad})` }]}>
                <Svg viewBox="0 0 200 140" width="60%" height="60%" opacity={0.8}>
                  <Rect x={10} y={10} width={120} height={80} fill="none" stroke="#fff" strokeWidth={3} />
                  <Rect x={130} y={10} width={60} height={50} fill="none" stroke="#fff" strokeWidth={3} />
                  <Rect x={130} y={60} width={60} height={30} fill="none" stroke="#fff" strokeWidth={3} />
                </Svg>
                <View style={styles.planLabel}><T s={11} w={700} c={colors.white}>{f}</T></View>
              </Press>
            ))}
          </Grid>
        </View>

        <View {...sec('location')} style={styles.sectionGap}>
          <H2>{'Location'}</H2>
          <View style={styles.locBox}>
            {hasCoords ? (
              <TileMap latitude={p.latitude} longitude={p.longitude} zoom={15} style={StyleSheet.absoluteFill} />
            ) : <MapCanvas style={StyleSheet.absoluteFill} />}
            <View pointerEvents="none" style={styles.homePinWrap}>
              <View style={styles.homePin}><Icon name="home" size={17} color="#fff" /></View>
            </View>
            <View style={styles.locCard}>
              <Icon name="map-pin" size={17} color="#1259D4" />
              <T s={13} w={700} truncate style={styles.flex1}>{place || p.title}</T>
              <Press onPress={() => { void openUrl(mapsUrl({ latitude: p.latitude, longitude: p.longitude, query: `${p.title}, ${place}` })); }}>
                <T s={12.5} w={700} c={colors.brand700}>Get directions</T>
              </Press>
            </View>
          </View>
          <Press onPress={() => go('locationView', { p })} style={styles.linkRow}>
            <T s={13.5} w={700} c={colors.brand700}>Nearby places & advantages</T>
            <Icon name="arrow-right" size={15} color={colors.brand700} />
          </Press>
        </View>

        <View {...sec('similar')} style={styles.sectionGap}>
          <H2>{'Similar homes'}</H2>
          {similar.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={282} decelerationRate="fast" style={styles.bleed} contentContainerStyle={styles.similar}>
              {similar.map(x => (
                <PropertyCard key={x.id} p={x} style={styles.similarCard} fav={fav.has(x.id)} onFav={() => toggleFav(x.id)} onPress={() => go('propertyDetail', { p: x })} />
              ))}
            </ScrollView>
          ) : <T s={13.5} c={colors.ink500}>No similar homes right now.</T>}
        </View>

        {/* Buying from abroad? */}
        <View style={styles.sectionGap}>
          <View style={styles.abroad}>
            <View style={styles.row12}>
              <View style={styles.abroadIcon}><Icon name="globe" size={20} color="#1259D4" /></View>
              <View style={styles.flex1}>
                <T s={14} w={700}>Buying from abroad?</T>
                <T s={12.5} c={colors.ink700} style={styles.mt2}>Enquire as an NRI and choose Buy only, or Buy + Builtglory Maintenance (charges apply).</T>
              </View>
            </View>
            <Btn variant="outline" size="sm" icon="globe" full style={styles.mt14} onPress={() => go('enquiry', { p, nri: true })}>Enquire as NRI</Btn>
          </View>
          <View style={styles.assured}>
            <Icon name="shield-check" size={21} color="#047857" />
            <View style={styles.flex1}>
              <T s={13} w={700} c={colors.emerald800}>Builtglory Assured</T>
              <T s={12} c={colors.emerald800} style={styles.mt2}>Title, legal & encumbrance verified. Payments protected by escrow.</T>
            </View>
          </View>
        </View>
      </ScrollView>
      <DockBar onHeight={setDockH} summary={
        <>
          <View style={styles.advisor}>
            <View style={styles.avatar}><T s={12} w={700} c="#FFFFFF">RS</T></View>
            <View style={styles.flex1}>
              <T s={13} w={700} truncate>Rajesh Subramanian</T>
              <T s={11.5} c={colors.ink700}>Builtglory Advisor · 4.9 ★</T>
            </View>
          </View>
          <Press onPress={() => setToast('Calling Rajesh Subramanian')} accessibilityLabel="Call advisor" style={styles.call}><Icon name="phone" size={17} color="#1259D4" /></Press>
        </>
      }>
        <View style={styles.dockRow}>
          <Btn flex compact={narrow} icon="send" onPress={() => go('enquiry', { p })}>Enquire</Btn>
          {/* Natural width so the label never truncates; Enquire takes the rest (tighter padding below 400dp so it fits too) */}
          <Btn variant="outline" compact={narrow} icon="video" onPress={() => go('nriVideoCall', { p })}>NRI video tour</Btn>
          <Btn variant="outline" icon="git-compare" style={styles.compareBtn} accessibilityLabel={inCompare ? 'Open compare' : 'Compare'}
            onPress={() => { if (!getJ().compare.includes(p.id)) jToggleCompare(p.id); go('compare', { p }); }} />
        </View>
      </DockBar>
      <Toast message={toast} />
      {viewer && <PhotoViewer p={p} gallery={gallery} index={img} onIndex={setImg} onClose={() => setViewer(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.white, overflow: 'hidden' },
  flex1: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row12: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  mt2: { marginTop: 2 },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt14: { marginTop: 14 },
  mt16: { marginTop: 16 },
  px12: { paddingHorizontal: 12 },
  left12: { left: 12 },
  right12: { right: 12 },
  centerLoad: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  topRow: { paddingHorizontal: 12, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  backLink: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  topBtn: { height: 40, paddingHorizontal: 10, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  hero: { borderRadius: 8, overflow: 'hidden' },
  heroBadges: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 },
  badge: { height: 24, paddingHorizontal: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.95)', flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroActions: { position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', gap: 8 },
  heroAction: { height: 32, paddingHorizontal: 10, borderRadius: 8, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0 1px 3px rgba(0,0,0,0.15)' },
  small: { borderRadius: 6, overflow: 'hidden' },
  seeAll: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  header: { paddingHorizontal: 16, marginTop: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap', columnGap: 20, rowGap: 4 },
  bedsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, marginTop: 8 },
  statusDot: { width: 10, height: 10, borderRadius: 9999 },
  tabsWrap: { marginTop: 16, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.ink200 },
  tabs: { paddingHorizontal: 8 },
  tab: { height: TABS_H, paddingHorizontal: 10, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.brand600 },
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionGap: { paddingHorizontal: 16, paddingTop: 32 },
  h2: { marginBottom: 12 },
  hl: { borderRadius: 8, backgroundColor: colors.ink50, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: 12 },
  fact: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.ink200 },
  factVal: { flexShrink: 1 },
  linkRow: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  amen: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  plan: { aspectRatio: 4 / 3, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  planLabel: { position: 'absolute', bottom: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  locBox: { height: 220, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.ink200 },
  homePinWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 40, alignItems: 'center', justifyContent: 'center' },
  homePin: { width: 40, height: 40, borderRadius: 9999, backgroundColor: colors.brand700, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.white, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)' },
  locCard: { position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: colors.white, borderRadius: 8, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.12)' },
  bleed: { marginHorizontal: -16 },
  similar: { gap: 12, paddingHorizontal: 16, paddingBottom: 4 },
  similarCard: { width: 270 },
  abroad: { borderRadius: 8, borderWidth: 1, borderColor: colors.ink200, padding: 16 },
  abroadIcon: { width: 44, height: 44, borderRadius: 9999, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  assured: { marginTop: 12, backgroundColor: colors.emerald50, borderRadius: 8, borderWidth: 1, borderColor: colors.emerald100, padding: 14, flexDirection: 'row', gap: 12 },
  advisor: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 9999, backgroundColor: colors.brand700, alignItems: 'center', justifyContent: 'center' },
  call: { width: 40, height: 40, borderRadius: 9999, borderWidth: 1, borderColor: colors.ink300, alignItems: 'center', justifyContent: 'center' },
  dockRow: { flexDirection: 'row', gap: 8 },
  compareBtn: { width: 52 },
  viewer: { ...StyleSheet.absoluteFillObject, zIndex: 60, backgroundColor: '#000000' },
  viewerHead: { height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  viewerClose: { width: 40, height: 40, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  viewerSlide: { flex: 1, paddingHorizontal: 8, justifyContent: 'center' },
  viewerPhoto: { width: '100%', height: '70%', borderRadius: 8 },
  viewerNav: { position: 'absolute', top: '50%', marginTop: -20, width: 40, height: 40, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  thumbs: { gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, flexGrow: 1, justifyContent: 'center' },
  thumb: { width: 64, height: 48, borderRadius: 6, overflow: 'hidden', borderWidth: 2 },
  thumbOn: { borderColor: colors.white },
  thumbOff: { borderColor: 'transparent', opacity: 0.5 },
});
