import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { mapProperties } from '../../api/mappers';
import { EmptyGlyph } from '../../components/hero/StatusHero';
import { Icon } from '../../components/icons/Icon';
import { Grid } from '../../components/layout/Grid';
import { Screen, StickyHeader } from '../../components/layout/Screen';
import { FloatingLeaf, LeafShape, OG, OrganicPitch, PulseDot, ZoomPhoto } from '../../components/OrganicParts';
import { PropertyCard, typeLabelOf } from '../../components/PropertyCard';
import { buzz, Press } from '../../components/ui/Press';
import { DragSheet } from '../../components/ui/Sheet';
import { T } from '../../components/ui/T';
import { ORGANIC_SUBS } from '../../config/buyContent';
import { BF_DEFAULT, inOrganicTab, setBF } from '../../context/journeyStore';
import { useReduceMotion } from '../../lib/useReduceMotion';
import type { ScreenProps } from '../../navigation/types';
import * as properties from '../../services/properties.service';
import { colors } from '../../theme';
import type { Property } from '../../types/property';
import { errorMessage } from '../../utils/errorMessage';
import { photoFor } from '../../utils/photos';
import { cacheProperties } from '../../utils/propertyCache';

// OR-01 Organic (web parity, screens-organic.jsx): nature hero · "Find your organic space" photo tabs ·
// Why organic band · Wellness built in · the same listings as Buy · closing call to action.

/** Hero leaves, placed in the gaps around the text on a phone's width: [left %, top %, size, delay s, colour]. */
const OG_LEAVES: [number, number, number, number, string][] = [[66, 11, 24, 0, '#86EFAC'], [89, 17, 30, 0.6, '#BBF7D0'], [52, 22, 18, 1.2, '#4ADE80'], [84, 46, 28, 1.8, '#86EFAC'], [88, 32, 18, 2.4, '#DCFCE7'], [60, 47, 20, 0.9, '#4ADE80']];
const OG_WHY: [string, string, string][] = [
  ['brick-wall', 'Earth-block walls', 'Compressed earth blocks keep rooms naturally cool'],
  ['paint-roller', 'Lime plaster', 'A breathable, natural lime finish'],
  ['sprout', 'Kitchen gardens', 'Grow your own greens at home'],
  ['droplets', 'Rainwater harvesting', 'Every drop collected and reused'],
  ['sun', 'Solar-ready roofs', 'Clean power from day one'],
  ['baby', "Children's health", 'A healthier home for your family'],
];
const OG_WELLNESS: [string, string, string][] = [
  ['gauge', 'Air & water monitoring', 'Indoor sensors track air and water quality, with readings in your Builtglory app'],
  ['wind', 'Better air quality', 'Natural cross-ventilation, earth walls and indoor plants for fresher air'],
  ['sun', 'Energizing light', 'Rooms planned around daylight, with warm, low-glare lighting after dark'],
  ['moon', 'Restful sleep', 'Thick, quiet walls and naturally cool bedrooms'],
  ['trees', 'Rejuvenating spaces', 'Courtyards, gardens and greenery woven into every home'],
  ['sparkles', 'Non-toxic cleaning', 'Natural, chemical-free cleaning for your home'],
  ['flower-2', 'Mindful corners', 'A quiet garden nook or meditation deck designed for calm'],
];
// Home health monitor: sample readings (labelled as such) until real sensor data is connected.
// [label, value, unit, spoken unit]
const OG_AIR: [string, string, string, string][] = [['PM2.5', '12', 'µg/m³', 'micrograms per cubic metre'], ['CO₂', '620', 'ppm', 'parts per million'], ['Humidity', '55', '%', 'percent'], ['Temp', '26', '°C', 'degrees Celsius']];
const OG_WATER: [string, string, string, string][] = [['TDS', '85', 'ppm', 'parts per million'], ['pH', '7.2', '', ''], ['Hardness', 'Low', '', '']];
const OG_AQI_SCALE = ['#10B981', '#A3E635', '#FBBF24', '#F97316', '#E11D48'];

/** Max price in lakh; the top step ("Any") does not filter. */
const ANY_PRICE = 1000;
const OG_PRICES: [number, string][] = [[50, '₹50 L'], [100, '₹1 Cr'], [200, '₹2 Cr'], [500, '₹5 Cr'], [ANY_PRICE, 'Any']];
const OG_BEDS: [string, string][] = [['any', 'Any'], ['1', '1 BHK'], ['2', '2 BHK'], ['3', '3 BHK'], ['4', '4+ BHK']];
const OG_SORTS: [string, string][] = [['relevance', 'Relevance'], ['low', 'Price (low to high)'], ['high', 'Price (high to low)'], ['area', 'Largest area']];

const priceOf = (p: Property) => p.offer?.price || p.price;

/** One reading tile, read as a single item ("PM2.5, 12 micrograms per cubic metre"). */
function OgReading({ k, v, u, say }: { k: string; v: string; u: string; say: string }) {
  return (
    <View style={styles.reading} accessible accessibilityLabel={`${k === 'CO₂' ? 'CO2' : k}, ${v}${say ? ' ' + say : ''}`}>
      <T s={11.5} c={colors.ink600}>{k}</T>
      <T num s={16} w={800} lh={1.25}>{v}{u ? <T s={11} w={600} c={colors.ink600}> {u}</T> : null}</T>
    </View>
  );
}

/** One choice chip (44pt tall). */
function OgChip({ on, onPress, children }: { on: boolean; onPress: () => void; children: string }) {
  return (
    <Press onPress={() => { buzz(); onPress(); }} accessibilityState={{ selected: on }} style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
      <T s={13} w={700} c={on ? colors.white : colors.ink800}>{children}</T>
    </Press>
  );
}

function Eyebrow({ icon, children }: { icon: string; children: string }) {
  return (
    <View style={styles.eyebrow}>
      <Icon name={icon} size={15} color={OG.leaf} />
      <T s={12.5} w={700} c={OG.leaf}>{children}</T>
    </View>
  );
}

export function OrganicScreen({ go, back, ctx, fav, toggleFav }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [sub, setSub] = useState<string>(ORGANIC_SUBS.some(s => s[0] === ctx?.sub) ? ctx.sub : 'all');
  const [q, setQ] = useState('');
  const [qFocus, setQFocus] = useState(false);
  const [budget, setBudget] = useState(ANY_PRICE);
  const [bhk, setBhk] = useState('any');
  const [sort, setSort] = useState('relevance');
  const [sheet, setSheet] = useState(false);
  const [all, setAll] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const listRef = useRef<View>(null);
  const catsRef = useRef<View>(null);
  const chipsRef = useRef<ScrollView>(null);
  const chipX = useRef<Record<string, number>>({});
  const scrollYRef = useRef(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const heroH = 640 - 44 + insets.top;

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        // The unfiltered list includes upcoming launches; 100 is the API's page-size cap.
        const res = await properties.listProperties({ limit: 100, page: 1 }, ac.signal);
        if (ac.signal.aborted) return;
        const mapped = mapProperties(res.items);
        cacheProperties(mapped);
        setAll([...mapped.filter(p => p.badge !== 'Upcoming'), ...mapped.filter(p => p.badge === 'Upcoming')]);
      } catch (err) {
        if (ac.signal.aborted) return;
        setError(errorMessage(err));
        setAll([]);
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    })();
    return () => ac.abort();
  }, []);

  const S = ORGANIC_SUBS.find(x => x[0] === sub) || ORGANIC_SUBS[0];
  const count = (k: string) => all.filter(inOrganicTab((ORGANIC_SUBS.find(x => x[0] === k) || ORGANIC_SUBS[0])[3])).length;
  const term = q.trim().toLowerCase();
  let list = all.filter(inOrganicTab(S[3]));
  if (term) list = list.filter(p => [p.title, p.location, p.city, typeLabelOf(p.type)].join(' ').toLowerCase().includes(term));
  if (bhk !== 'any') list = list.filter(p => (bhk === '4' ? p.bhk >= 4 : String(p.bhk) === bhk));
  if (budget < ANY_PRICE) list = list.filter(p => priceOf(p) <= budget * 1e5);
  if (sort === 'low') list = [...list].sort((a, c) => priceOf(a) - priceOf(c));
  if (sort === 'high') list = [...list].sort((a, c) => priceOf(c) - priceOf(a));
  if (sort === 'area') list = [...list].sort((a, c) => c.area - a.area);
  const nFilters = (budget < ANY_PRICE ? 1 : 0) + (bhk !== 'any' ? 1 : 0) + (sort !== 'relevance' ? 1 : 0);
  const cities = [...new Set(list.map(p => p.city).filter(Boolean))];

  const pick = (k: string) => { buzz(); setSub(k); };
  // Bring a section's heading to the top, just under the status bar.
  const scrollToView = (ref: React.RefObject<View | null>) => {
    ref.current?.measure((_x, _y, _w, _h, _px, py) => {
      scrollRef.current?.scrollTo({ y: Math.max(0, scrollYRef.current + py - insets.top), animated: !reduce });
    });
  };
  const toList = () => { buzz(); scrollToView(listRef); };
  const toCategories = () => { buzz(); scrollToView(catsRef); };
  // Picking a category tile opens its listings: filter, then scroll down to the results.
  const openSub = (k: string) => { pick(k); scrollToView(listRef); };
  // Keep the selected chip visible: the later categories start off-screen.
  const showChip = (animated: boolean) => chipsRef.current?.scrollTo({ x: Math.max(0, (chipX.current[sub] ?? 0) - 16), animated });
  useEffect(() => { showChip(!reduce); }, [sub]); // eslint-disable-line react-hooks/exhaustive-deps
  const showAll = () => { setBF({ ...BF_DEFAULT }); go('buyList', { type: 'all' }); };
  const nLabel = `${list.length} ${list.length === 1 ? 'property' : 'properties'}`;

  const footer = (
    <>
      {/* Status-bar backing once the hero has scrolled away */}
      <Animated.View pointerEvents="none" style={[styles.strip, {
        height: insets.top,
        opacity: scrollY.interpolate({ inputRange: [heroH - 110, heroH - 30], outputRange: [0, 1], extrapolate: 'clamp' }),
      }]} />
      {sheet && (
        <DragSheet title="Filters" onClose={() => setSheet(false)}>
          <ScrollView style={{ maxHeight: winH * 0.56 }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
            <View>
              <T s={13.5} w={700} style={styles.mb8}>Max price</T>
              <View style={styles.wrap}>{OG_PRICES.map(([v, l]) => <OgChip key={v} on={budget === v} onPress={() => setBudget(v)}>{l}</OgChip>)}</View>
            </View>
            <View>
              <T s={13.5} w={700} style={styles.mb8}>Bedrooms</T>
              <View style={styles.wrap}>{OG_BEDS.map(([v, l]) => <OgChip key={v} on={bhk === v} onPress={() => setBhk(v)}>{l}</OgChip>)}</View>
            </View>
            <View>
              <T s={13.5} w={700} style={styles.mb8}>Sort</T>
              <View style={styles.wrap}>{OG_SORTS.map(([v, l]) => <OgChip key={v} on={sort === v} onPress={() => setSort(v)}>{l}</OgChip>)}</View>
            </View>
          </ScrollView>
          <View style={styles.sheetBtns}>
            <Press onPress={() => { setBudget(ANY_PRICE); setBhk('any'); setSort('relevance'); buzz(); }} style={styles.reset}>
              <T s={14} w={700}>Reset</T>
            </Press>
            <Press onPress={() => setSheet(false)} style={styles.show}>
              <T s={14.5} w={700} c={colors.white}>{`Show ${nLabel}`}</T>
            </Press>
          </View>
        </DragSheet>
      )}
    </>
  );

  return (
    <Screen
      bleed
      background={OG.cream}
      scrollRef={scrollRef}
      onScrollY={y => { scrollYRef.current = y; scrollY.setValue(y); }}
      footer={footer}>
      {/* a) Hero */}
      <View style={[styles.hero, { minHeight: heroH }]}>
        <ZoomPhoto animate={!reduce} from={1.06} to={1.18} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.heroShadeX]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.heroShadeY]} />
        {!reduce && OG_LEAVES.map(([x, y, sz, d, c], i) => (
          <FloatingLeaf key={i} size={sz} color={c} period={6 + i} delay={d} style={{ left: `${x}%`, top: `${y}%` }} />
        ))}
        <Press onPress={back} accessibilityLabel="Back" style={[styles.back, { top: insets.top + 4 }]}>
          <Icon name="arrow-left" size={20} color={colors.white} />
        </Press>
        <View style={[styles.heroBody, { minHeight: heroH, paddingTop: insets.top + 52 }]}>
          <View style={styles.pill}>
            <Icon name="sprout" size={14} color="#BBF7D0" />
            <T s={12} w={700} c={colors.white}>Live Organic</T>
          </View>
          <OrganicPitch />
          <View style={styles.heroBtns}>
            <Press onPress={toList} style={styles.btnWhite}>
              <T s={15} w={700} c={OG.deep}>Explore listings</T>
              <Icon name="arrow-down" size={17} color={OG.deep} />
            </Press>
            <Press onPress={() => go('callUs')} style={styles.btnOutline}>
              <T s={15} w={700} c={colors.white}>Contact an organic expert</T>
            </Press>
          </View>
        </View>
        <Svg viewBox="0 0 375 40" preserveAspectRatio="none" width="100%" height={36} style={styles.wave} pointerEvents="none">
          <Path d="M0 26C62 4 125 4 188 20s125 18 187 0V40H0Z" fill={OG.cream} />
        </Svg>
      </View>

      {/* b) Find your organic space */}
      <View ref={catsRef} collapsable={false} style={styles.pt16}>
        <View style={styles.px16}>
          <T display s={21} w={800} ls={-0.02} c={OG.deep}>Find your organic space</T>
          <T s={13} c={colors.ink700} style={styles.mt2}>Residential, commercial, plots, farmhouses, apartments, villas and homes</T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={132} decelerationRate="fast" contentContainerStyle={styles.tiles} accessibilityLabel="Organic categories">
          {ORGANIC_SUBS.map(([k, l, img]) => {
            const on = sub === k;
            const n = count(k);
            return (
              <Press key={k} onPress={() => openSub(k)} accessibilityState={{ selected: on }} accessibilityLabel={`${l}: ${n} ${n === 1 ? 'listing' : 'listings'}, show them`} style={styles.tile}>
                <Image source={photoFor(img)} resizeMode="cover" style={styles.tileImg} />
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, on ? styles.tileShadeOn : styles.tileShadeOff]} />
                {on && <View pointerEvents="none" style={styles.tileRing} />}
                {on && <View style={styles.tileCheck}><Icon name="check" size={14} color={OG.leaf} strokeWidth={3} /></View>}
                <View style={styles.tileLabel}>
                  <T s={14} w={800} lh={1.25} c={colors.white}>{l}</T>
                  <View style={styles.tileCount}>
                    <T s={11.5} w={600} c="rgba(255,255,255,0.9)">{loading ? ' ' : `${n} ${n === 1 ? 'listing' : 'listings'}`}</T>
                    {!loading && <Icon name="arrow-right" size={12} color={colors.white} />}
                  </View>
                </View>
              </Press>
            );
          })}
        </ScrollView>
      </View>

      {/* c) Why organic */}
      <View style={styles.why}>
        <LeafShape size={130} color="#D9F99D" opacity={0.45} style={styles.whyLeafA} />
        <LeafShape size={110} color="#BBF7D0" opacity={0.5} flip style={styles.whyLeafB} />
        <View style={styles.whyBody}>
          <Eyebrow icon="leaf">Why organic</Eyebrow>
          <T display s={24} w={800} lh={1.25} ls={-0.02} c={OG.deep} style={styles.mt6} accessibilityRole="header">Together, we save the next generation</T>
          <T s={13.5} lh={1.625} c={colors.ink700} style={styles.mt8}>We deliver a home that protects your children's health and future, built with natural materials and designed to live lightly on the land.</T>
          <Grid cols={2} gap={10} style={styles.mt20}>
            {OG_WHY.map(([ic, t, d]) => (
              <View key={t} style={styles.whyCard}>
                <View style={styles.mintDot}><Icon name={ic} size={19} color={OG.leaf} /></View>
                <T s={13.5} w={800} lh={1.25} c={OG.deep} style={styles.mt10}>{t}</T>
                <T s={12} lh={1.375} c={colors.ink700} style={styles.mt4}>{d}</T>
              </View>
            ))}
          </Grid>
        </View>
      </View>

      {/* c2) Wellness built in: home health monitor + healthy-home features */}
      <View style={styles.wellness}>
        <Eyebrow icon="heart-pulse">Wellness built in</Eyebrow>
        <T display s={24} w={800} lh={1.25} ls={-0.02} c={OG.deep} style={styles.mt6} accessibilityRole="header">A healthier home you can measure</T>
        <T s={13.5} lh={1.625} c={colors.ink700} style={styles.mt8}>Builtglory organic homes come with air and water monitoring, and spaces designed for clean air, daylight, rest and calm.</T>

        {/* Home health monitor (sample readings) */}
        <View style={styles.monitor}>
          <View style={styles.rowBetween}>
            <View style={styles.row8}>
              <PulseDot animate={!reduce} />
              <T s={15} w={800}>Home health monitor</T>
            </View>
            <View style={styles.sample}><T s={11.5} w={700} c={colors.ink600}>Sample reading</T></View>
          </View>

          <View style={[styles.box, { backgroundColor: OG.soft }]}>
            <View style={styles.rowBetween}>
              <View style={styles.row8}><Icon name="wind" size={18} color={OG.leaf} /><T s={14} w={700}>Indoor air</T></View>
              <T s={13} w={800} c={OG.leaf}>Good · AQI 42</T>
            </View>
            <View style={styles.aqi} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <View style={styles.aqiBar}>{OG_AQI_SCALE.map(c => <View key={c} style={[styles.flex1, { backgroundColor: c }]} />)}</View>
              <View style={styles.aqiMark} />
            </View>
            <Grid cols={2} gap={8} style={styles.mt16}>
              {OG_AIR.map(([k, v, u, say]) => <OgReading key={k} k={k} v={v} u={u} say={say} />)}
            </Grid>
          </View>

          <View style={[styles.box, styles.mt12, { backgroundColor: colors.sky50 }]}>
            <View style={styles.rowBetween}>
              <View style={styles.row8}><Icon name="droplet" size={18} color="#0369A1" /><T s={14} w={700}>Drinking water</T></View>
              <T s={13} w={800} c="#00598A">Safe to drink</T>
            </View>
            <Grid cols={3} gap={8} style={styles.mt12}>
              {OG_WATER.map(([k, v, u, say]) => <OgReading key={k} k={k} v={v} u={u} say={say} />)}
            </Grid>
          </View>

          <View style={styles.alert}>
            <Icon name="bell" size={14} color={OG.leaf} style={styles.mt2} />
            <T s={12.5} lh={1.375} c={colors.ink700} style={styles.flex1}>You get an alert on your phone if any reading goes out of the healthy range.</T>
          </View>
        </View>

        {/* Healthy-home features */}
        <View style={styles.features}>
          {OG_WELLNESS.map(([ic, t, d]) => (
            <View key={t} style={styles.feature}>
              <View style={styles.mintDot}><Icon name={ic} size={18} color={OG.leaf} /></View>
              <View style={styles.flex1}>
                <T s={14} w={800} c={OG.deep}>{t}</T>
                <T s={12.5} lh={1.375} c={colors.ink700} style={styles.mt2}>{d}</T>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* d) Listings */}
      <View ref={listRef} collapsable={false} style={styles.listHead}>
        <T display s={21} w={800} ls={-0.02} c={OG.deep} accessibilityRole="header">{sub === 'all' ? 'All listings' : `${S[1]} listings`}</T>
        <T s={13} c={colors.ink700} style={styles.mt2}><T w={700}>{list.length}</T> {list.length === 1 ? 'property' : 'properties'}{cities.length === 1 ? ` in ${cities[0]}` : ''}</T>
        <Press onPress={toCategories} hitSlop={10} style={styles.toCats}>
          <Icon name="arrow-up" size={14} color={OG.leaf} />
          <T s={13} w={700} c={OG.leaf}>Back to categories</T>
        </Press>
      </View>
      {/* tab chips stay pinned while scrolling the listings */}
      <StickyHeader>
        <View style={styles.stickyBar}>
          <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => showChip(false)} contentContainerStyle={styles.chipRow} accessibilityLabel="Listing categories">
            {ORGANIC_SUBS.map(([k, l]) => (
              <Press key={k} onPress={() => pick(k)} onLayout={e => { chipX.current[k] = e.nativeEvent.layout.x; }} accessibilityRole="tab" accessibilityState={{ selected: sub === k }} style={[styles.chip, sub === k ? styles.chipOn : styles.chipOff]}>
                <T s={13} w={700} c={sub === k ? colors.white : colors.ink800}>{l}</T>
              </Press>
            ))}
          </ScrollView>
        </View>
      </StickyHeader>
      <View>
        <View style={styles.searchRow}>
          <View style={[styles.searchBox, qFocus && styles.searchBoxFocus]}>
            <TextInput
              value={q}
              onChangeText={setQ}
              onFocus={() => setQFocus(true)}
              onBlur={() => setQFocus(false)}
              placeholder="Locality or project"
              placeholderTextColor={colors.ink500}
              accessibilityLabel="Locality or project"
              returnKeyType="search"
              style={styles.searchInput}
            />
            {q ? (
              <Press onPress={() => setQ('')} accessibilityLabel="Clear search" style={styles.clear}><Icon name="x" size={15} color="#334155" /></Press>
            ) : (
              <Icon name="search" size={17} color="#334155" />
            )}
          </View>
          <Press onPress={() => { buzz(); setSheet(true); }} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ''}`} style={[styles.filterBtn, { borderColor: nFilters ? OG.leaf : colors.ink300 }]}>
            <Icon name="sliders-horizontal" size={16} color={nFilters ? OG.leaf : colors.ink900} />
            <T s={13.5} w={700} c={nFilters ? OG.mid : colors.ink900}>Filters{nFilters ? ` (${nFilters})` : ''}</T>
          </Press>
        </View>

        <View style={styles.list}>
          {loading ? (
            <View style={styles.state}><ActivityIndicator color={OG.leaf} /></View>
          ) : error ? (
            <View style={styles.state}>
              <EmptyGlyph name="wifi-off" />
              <T s={13} c={colors.ink500} align="center" style={styles.mt8}>{error}</T>
            </View>
          ) : list.length === 0 ? (
            <View style={styles.empty}>
              <Icon name="sprout" size={30} color={OG.leaf} />
              <T s={15} w={700} align="center" style={styles.mt12}>No listings here yet</T>
              <T s={13} c={colors.ink700} align="center" style={styles.mt4}>Try another category, a wider budget or fewer filters.</T>
            </View>
          ) : (
            list.map(p => <PropertyCard key={p.id} p={p} fav={fav.has(p.id)} onFav={() => toggleFav(p.id)} onPress={() => go('propertyDetail', { p })} />)
          )}
        </View>
      </View>

      {/* e) Closing banner */}
      <View style={styles.closing}>
        <View style={styles.banner}>
          <LeafShape size={150} color="#4ADE80" opacity={0.25} style={styles.bannerLeaf} />
          <T display s={22} w={800} lh={1.25} ls={-0.02} c={colors.white} accessibilityRole="header">Build your organic home with Builtglory</T>
          <T s={13.5} lh={1.625} c="rgba(255,255,255,0.95)" style={styles.mt8}>Tell us about your plot or the home you have in mind. Our organic construction team will plan it with you.</T>
          <View style={styles.bannerBtns}>
            <Press onPress={() => go('callUs')} style={styles.btnWhite}>
              <Icon name="phone" size={16} color={OG.deep} />
              <T s={14.5} w={700} c={OG.deep}>Talk to an organic expert</T>
            </Press>
            <Press onPress={showAll} style={styles.btnOutline}>
              <T s={14.5} w={700} c={colors.white}>Browse all homes</T>
            </Press>
          </View>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  px16: { paddingHorizontal: 16 },
  pt16: { paddingTop: 16 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mb8: { marginBottom: 8 },
  row8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  strip: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, backgroundColor: OG.deep },

  hero: { overflow: 'hidden', backgroundColor: OG.deep },
  heroShadeX: { experimental_backgroundImage: 'linear-gradient(90deg, rgba(20,83,45,0.95) 0%, rgba(20,83,45,0.83) 40%, rgba(20,83,45,0.5) 80%, rgba(20,83,45,0.35) 100%)' },
  heroShadeY: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(20,83,45,0.35) 0%, rgba(20,83,45,0.15) 40%, rgba(20,83,45,0.55) 100%)' },
  back: { position: 'absolute', left: 12, zIndex: 10, width: 44, height: 44, borderRadius: 9999, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  heroBody: { justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: 64 },
  pill: { alignSelf: 'flex-start', height: 28, paddingHorizontal: 12, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.15)', flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroBtns: { marginTop: 24, gap: 10 },
  btnWhite: { height: 48, borderRadius: 8, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnOutline: { height: 48, borderRadius: 8, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center' },
  wave: { position: 'absolute', bottom: 0, left: 0 },

  tiles: { gap: 12, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, marginTop: 10 },
  tile: { width: 120, height: 150, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.ink200 },
  tileImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  tileShadeOn: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(21,128,61,0.25) 15%, rgba(20,83,45,0.92) 100%)' },
  tileShadeOff: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.8) 100%)' },
  tileRing: { ...StyleSheet.absoluteFillObject, borderRadius: 16, borderWidth: 3, borderColor: '#4ADE80' },
  tileCheck: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 9999, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { position: 'absolute', left: 10, right: 10, bottom: 10 },
  tileCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  why: { marginTop: 32, overflow: 'hidden', backgroundColor: OG.sand },
  whyLeafA: { position: 'absolute', right: -24, top: -24 },
  whyLeafB: { position: 'absolute', left: -32, bottom: -8 },
  whyBody: { paddingHorizontal: 16, paddingVertical: 32 },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  whyCard: { flex: 1, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.white, backgroundColor: 'rgba(255,255,255,0.8)' },
  mintDot: { width: 40, height: 40, borderRadius: 9999, backgroundColor: OG.mint, alignItems: 'center', justifyContent: 'center' },

  wellness: { paddingHorizontal: 16, paddingTop: 36 },
  monitor: { marginTop: 20, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, padding: 16, boxShadow: '0 14px 40px -12px rgba(20,83,45,0.35)' },
  sample: { backgroundColor: colors.ink100, borderRadius: 9999, paddingHorizontal: 10, paddingVertical: 4 },
  box: { marginTop: 16, borderRadius: 16, padding: 14 },
  aqi: { marginTop: 14 },
  aqiBar: { height: 8, borderRadius: 9999, overflow: 'hidden', flexDirection: 'row' },
  aqiMark: { position: 'absolute', top: -6, left: '17%', marginLeft: -2, width: 4, height: 20, borderRadius: 4, backgroundColor: colors.ink900 },
  reading: { flex: 1, borderRadius: 12, backgroundColor: colors.white, padding: 10, minHeight: 56 },
  alert: { marginTop: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  features: { marginTop: 24, gap: 16 },
  feature: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },

  listHead: { paddingTop: 32, paddingBottom: 12, paddingHorizontal: 16 },
  toCats: { alignSelf: 'flex-start', marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  stickyBar: { paddingVertical: 8, backgroundColor: OG.cream },
  chipRow: { gap: 8, paddingHorizontal: 16 },
  chip: { height: 44, paddingHorizontal: 16, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: OG.leaf, borderColor: 'transparent' },
  chipOff: { backgroundColor: colors.white, borderColor: colors.ink200 },
  searchRow: { paddingHorizontal: 16, marginTop: 8, flexDirection: 'row', gap: 8 },
  searchBox: { flex: 1, minWidth: 0, height: 44, paddingLeft: 14, paddingRight: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.ink300, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchBoxFocus: { borderColor: colors.emerald700 },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 0, fontFamily: 'Inter-Regular', fontSize: 14, color: colors.ink900 },
  clear: { width: 36, height: 36, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  filterBtn: { height: 44, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { paddingHorizontal: 16, marginTop: 16, gap: 14 },
  state: { paddingVertical: 32, alignItems: 'center' },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#86EFAC', backgroundColor: OG.soft },

  closing: { paddingHorizontal: 16, paddingTop: 40, paddingBottom: 16 },
  banner: { overflow: 'hidden', borderRadius: 24, padding: 24, experimental_backgroundImage: `linear-gradient(120deg, ${OG.deep}, ${OG.leaf})` },
  bannerLeaf: { position: 'absolute', right: -16, bottom: -24 },
  bannerBtns: { marginTop: 20, gap: 10 },

  sheetBody: { gap: 20 },
  sheetBtns: { marginTop: 20, flexDirection: 'row', gap: 10 },
  reset: { height: 48, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.ink300, alignItems: 'center', justifyContent: 'center' },
  show: { flex: 1, height: 48, borderRadius: 8, backgroundColor: OG.leaf, alignItems: 'center', justifyContent: 'center' },
});
