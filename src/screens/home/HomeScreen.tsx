import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Easing, Image, PanResponder, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mapProperties } from '../../api/mappers';
import { EmptyGlyph } from '../../components/hero/StatusHero';
import { Icon } from '../../components/icons/Icon';
import { HERO_VIDEOS, HeroVideo } from '../../components/HeroVideo';
import { BottomNav, NAV_HEIGHT } from '../../components/layout/BottomNav';
import { Grid } from '../../components/layout/Grid';
import { Screen } from '../../components/layout/Screen';
import { OG, OrganicPitch } from '../../components/OrganicParts';
import { PropertyCard } from '../../components/PropertyCard';
import { CatTile } from '../../components/PropertyTypeGrid';
import { buzz, Press } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import { PROPERTY_TYPES } from '../../config/catalog';
import { useAuth } from '../../context/AuthContext';
import { BF_DEFAULT, openBuyType, searchBuy, setBF } from '../../context/journeyStore';
import { coachViews, measureCoachTarget, setCoachScroller, useCoachOpen, type CoachKey } from '../../lib/coachTargets';
import { subscribeCatalog } from '../../lib/realtime';
import { useReduceMotion } from '../../lib/useReduceMotion';
import type { ScreenProps } from '../../navigation/types';
import * as notifications from '../../services/notifications.service';
import * as properties from '../../services/properties.service';
import { colors, gradients } from '../../theme';
import type { Property } from '../../types/property';
import { errorMessage } from '../../utils/errorMessage';
import { HERO_POSTER, ORGANIC_HERO, photoFor } from '../../utils/photos';
import { cacheProperties } from '../../utils/propertyCache';

const HOME_LOCALITIES = ['Adyar', 'Velachery', 'OMR', 'ECR', 'Anna Nagar'];
const ORGANIC_CHIPS: [string, string][] = [['wind', 'Clean air'], ['droplet', 'Pure water'], ['sun', 'Natural light'], ['flower-2', 'Calm spaces']];
/** Space the slides leave for the brand row and slide pill above them, and the dots below. */
const SLIDE_TOP = 56;
const PILL_SPACE = 52;
const SLIDE_BOTTOM = 44;
/** Slide content stops stretching past this width on tablets and foldables. */
const CONTENT_MAX = 560;
const ORGANIC = 0;
const BUY_SELL = 1;
const SLIDES = ['Organic homes', 'Buy and sell'];
const SWAP = Easing.bezier(0.4, 0, 0.2, 1);

/** Status-bar backing: invisible while the hero sits behind it, fades in once the hero scrolls away. */
function HomeStatusStrip({ scrollY, from }: { scrollY: Animated.Value; from: number }) {
  const insets = useSafeAreaInsets();
  const opacity = scrollY.interpolate({ inputRange: [from, from + 80], outputRange: [0, 1], extrapolate: 'clamp' });
  return <Animated.View pointerEvents="none" style={[styles.strip, { height: insets.top, opacity }]} />;
}

/** Bell that rings three times after 1.2s while there are unread notifications. */
function LiveBell({ live }: { live: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!live) return;
    const one = Animated.timing(t, { toValue: 1, duration: 1000, easing: Easing.bezier(0.34, 1.32, 0.44, 1), useNativeDriver: true });
    const anim = Animated.sequence([Animated.delay(1200), one, Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }), one, Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }), one]);
    anim.start();
    return () => anim.stop();
  }, [live, t]);
  const rotate = t.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], outputRange: ['0deg', '16deg', '-14deg', '10deg', '-6deg', '3deg', '0deg'] });
  return (
    <Animated.View style={{ transform: [{ translateY: -8 }, { rotate }, { translateY: 8 }] }}>
      <Icon name="bell" size={17} color="#ffffff" />
    </Animated.View>
  );
}

/**
 * H-01 Home (web parity): 2-slide hero (Organic · photo + search + locality chips) · entry shortcuts ·
 * photo categories · property grids · Buy / Sell / NRI tiles.
 */
export function HomeScreen({ go, fav, toggleFav, onNav, guest, signIn }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const [unread, setUnread] = useState(0);
  const [all, setAll] = useState<Property[]>([]);
  const [featured, setFeatured] = useState<Property[]>([]);
  const [upcoming, setUpcoming] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  // Web parity: the banner fills the first screen above the bottom nav (web: 100svh minus its header),
  // and grows only if the taller slide's copy needs more on short phones and large font sizes.
  const [copyH, setCopyH] = useState<[number, number]>([0, 0]);
  const onCopyLayout = (i: number) => (e: { nativeEvent: { layout: { height: number } } }) => {
    const h = Math.ceil(e.nativeEvent.layout.height);
    setCopyH(prev => (prev[i] === h ? prev : (i === 0 ? [h, prev[1]] : [prev[0], h])));
  };
  const heroH = Math.max(winH - NAV_HEIGHT - insets.bottom, insets.top + SLIDE_TOP + PILL_SPACE + Math.max(...copyH) + SLIDE_BOTTOM);
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Hero banner: crossfades every 7s and flips on a sideways swipe. Auto-play pauses while the hero
  // is touched, while the search box has focus, with Reduce Motion, in the background, and while the
  // coach marks are open (they point at the search box, so the banner holds the Buy & Sell slide).
  const [slide, setSlide] = useState(ORGANIC);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const reduce = useReduceMotion();
  const coachOpen = useCoachOpen();
  const autoPlay = !reduce && !touching && !focused;
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => setAppActive(s === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => { setSlide(coachOpen ? BUY_SELL : ORGANIC); }, [coachOpen]);
  useEffect(() => {
    setCoachScroller(y => scrollRef.current?.scrollTo({ y, animated: false }));
    return () => setCoachScroller(null);
  }, []);
  useEffect(() => {
    if (!autoPlay || coachOpen || !appActive) return;
    const t = setTimeout(() => setSlide(i => (i + 1) % 2), 7000);
    return () => clearTimeout(t);
  }, [autoPlay, coachOpen, appActive, slide]);
  const fade = useRef(new Animated.Value(0)).current;
  const dots = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: slide, duration: 700, easing: SWAP, useNativeDriver: true }).start();
    Animated.timing(dots, { toValue: slide, duration: 300, easing: SWAP, useNativeDriver: false }).start();
  }, [slide, fade, dots]);
  // Two slides: a swipe either way flips. Horizontal drags only, so taps and vertical scrolls pass through.
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 40) { buzz(); setSlide(i => (i + 1) % 2); } },
  }), []);
  const slideProps = (i: number) => ({
    pointerEvents: (slide === i ? 'box-none' : 'none') as 'box-none' | 'none',
    importantForAccessibility: (slide === i ? 'auto' : 'no-hide-descendants') as 'auto' | 'no-hide-descendants',
    accessibilityElementsHidden: slide !== i,
    style: [StyleSheet.absoluteFill, { zIndex: slide === i ? 2 : 1, opacity: fade.interpolate({ inputRange: [0, 1], outputRange: i === 0 ? [1, 0] : [0, 1] }) }],
  });

  const loadListings = React.useCallback((signal?: AbortSignal, soft = false) => {
    if (!soft) {
      setLoading(true);
      setError(null);
    }
    // Same three queries as the web home: every listing, featured (not upcoming), and upcoming launches.
    return Promise.all([
      properties.listProperties({ limit: 100, page: 1 }, signal),
      properties.listProperties({ featured: true, upcoming: false, limit: 6 }, signal),
      properties.listProperties({ upcoming: true, limit: 12 }, signal),
    ])
      .then(([res, feat, up]) => {
        if (signal?.aborted) return;
        const mapped = mapProperties(res.items);
        const featMapped = mapProperties(feat.items);
        const upMapped = mapProperties(up.items);
        cacheProperties([...mapped, ...featMapped, ...upMapped]);
        setAll([...mapped.filter(p => p.badge !== 'Upcoming'), ...mapped.filter(p => p.badge === 'Upcoming')]);
        setFeatured(featMapped);
        setUpcoming(upMapped);
        setError(null);
      })
      .catch(err => {
        if (signal?.aborted) return;
        setError(errorMessage(err));
        if (!soft) { setAll([]); setFeatured([]); setUpcoming([]); }
      })
      .finally(() => {
        if (!signal?.aborted && !soft) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    void loadListings(ac.signal);
    return () => ac.abort();
  }, [loadListings]);

  // Master Sheet / admin catalog updates (signed-in) + refresh when the app returns to foreground.
  // Guests have no chat token, so a 30s soft poll keeps the home feed aligned with new imports.
  useEffect(() => {
    const unsub = subscribeCatalog(() => { void loadListings(undefined, true); });
    const onApp = (state: string) => {
      if (state === 'active') void loadListings(undefined, true);
    };
    const sub = AppState.addEventListener('change', onApp);
    const poll = setInterval(() => { void loadListings(undefined, true); }, 30_000);
    return () => {
      unsub();
      sub.remove();
      clearInterval(poll);
    };
  }, [loadListings]);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    const ac = new AbortController();
    notifications
      .getUnreadCount(ac.signal)
      .then(res => {
        if (!ac.signal.aborted) setUnread(res?.count || 0);
      })
      .catch(() => {
        if (!ac.signal.aborted) setUnread(0);
      });
    return () => ac.abort();
  }, [isAuthenticated]);

  const searchRef = useRef<View>(null);
  const shortcutsRef = useRef<View>(null);
  const categoriesRef = useRef<View>(null);
  const measure = (ref: React.RefObject<View | null>, key: CoachKey) => () => {
    // Register the view so the coach-mark overlay can re-measure it when it opens, after Home's
    // entrance animations; this early measurement is only the first estimate.
    coachViews[key] = ref;
    setTimeout(() => measureCoachTarget(key, () => {}), 720);
  };

  const runSearch = (text: string) => searchBuy(go, text);
  const allHomes = () => { setBF({ ...BF_DEFAULT }); go('buyList', { type: 'all' }); };
  const cities = [...new Set(all.map(p => p.city).filter(Boolean))];
  const shortcuts: [string, string, () => void][] = [
    ['home', 'Buy', () => go('buyTypes')],
    ['tag', 'Sell', () => go('sellType')],
    ['sprout', 'Organic', () => go('organic', { sub: 'all' })],
    ['globe', 'NRI Services', () => openBuyType(go, 'nri')],
    ['heart-handshake', 'Senior Citizen', () => openBuyType(go, 'senior')],
  ];

  const gridSection = (title: string, sub: string, items: Property[], target: () => void) => (
    <View style={styles.section} key={title}>
      <View style={styles.sectionHead}>
        <View style={styles.flex1}>
          <T display s={20} w={800} ls={-0.02}>{title}</T>
          <T s={13} c={colors.ink700} style={styles.mt2}>{sub}</T>
        </View>
        <Press onPress={() => { buzz(); target(); }} style={styles.seeAll} accessibilityLabel={`See all ${title}`}>
          <T s={13} w={700} c={colors.brand700}>See all</T>
          <Icon name="arrow-right" size={14} color={colors.brand700} />
        </Press>
      </View>
      {loading ? (
        <View style={styles.empty}><ActivityIndicator color={colors.brand600} /></View>
      ) : error ? (
        <View style={styles.empty}>
          <EmptyGlyph name="wifi-off" />
          <T s={13} c={colors.ink500} align="center" style={styles.mt8}>{error}</T>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.empty}><EmptyGlyph name="building-2" /><T s={13} c={colors.ink500} align="center" style={styles.mt8}>Nothing here right now</T></View>
      ) : (
        <Grid cols={2} gap={10} style={styles.grid}>
          {items.slice(0, 6).map(p => (
            <PropertyCard key={p.id} p={p} variant="grid" fav={fav.has(p.id)} onFav={() => toggleFav(p.id)} onPress={() => go('propertyDetail', { p })} />
          ))}
        </Grid>
      )}
    </View>
  );

  return (
    <Screen
      padBottom
      bleed
      background={colors.white}
      scrollRef={scrollRef}
      onScrollY={y => scrollY.setValue(y)}
      footer={<><HomeStatusStrip scrollY={scrollY} from={heroH - 110} /><BottomNav legacy active="home" onNav={onNav} /></>}>
      {/* Hero: 2-slide banner, same height — 1) Organic  2) Buy & Sell */}
      <View
        style={[styles.hero, { height: heroH }]}
        accessibilityLabel="Highlights"
        onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTouching(false)}
        onTouchCancel={() => setTouching(false)}
        {...swipe.panHandlers}>
        {/* slide 1: organic — muted looping video, as on web */}
        <Animated.View {...slideProps(ORGANIC)}>
          <HeroVideo source={HERO_VIDEOS.organic} poster={ORGANIC_HERO} playing={slide === ORGANIC && appActive && !reduce} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.organicShade]} />
          <View pointerEvents="none" style={[styles.bottomShade, styles.organicBottom]} />
          <View pointerEvents="none" style={[styles.pillRow, { top: insets.top + SLIDE_TOP }]}>
            <View style={[styles.slidePill, styles.ogPill]}>
              <Icon name="sprout" size={16} color="#BBF7D0" />
              <T s={15} w={800} c="#FFFFFF" ls={-0.02} style={styles.textShadow}>Builtglory Organic</T>
            </View>
          </View>
          <View pointerEvents="box-none" style={[styles.slideBody, styles.center, { top: insets.top + SLIDE_TOP + PILL_SPACE }]}>
            <View pointerEvents="box-none" style={styles.content} onLayout={onCopyLayout(ORGANIC)}>
              <OrganicPitch />
              <View style={styles.ogChips}>
                {ORGANIC_CHIPS.map(([ic, l]) => (
                  <View key={l} style={styles.ogChip}>
                    <Icon name={ic} size={14} color="#BBF7D0" />
                    <T s={12.5} w={600} c="#FFFFFF">{l}</T>
                  </View>
                ))}
              </View>
              <View style={styles.ogBtns}>
                <Press onPress={() => { buzz(); go('organic', { sub: 'all' }); }} style={styles.ogPrimary}>
                  <T s={15} w={700} c={OG.deep}>Explore organic homes</T>
                  <Icon name="arrow-right" size={17} color={OG.deep} />
                </Press>
                <Press onPress={() => { buzz(); go('callUs'); }} style={styles.ogSecondary}>
                  <T s={15} w={700} c="#FFFFFF">Contact an expert</T>
                </Press>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* slide 2: buy & sell — muted looping video, as on web */}
        <Animated.View {...slideProps(BUY_SELL)}>
          <HeroVideo source={HERO_VIDEOS.buySell} poster={HERO_POSTER} playing={slide === BUY_SELL && appActive && !reduce} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.heroShade]} />
          <View pointerEvents="none" style={[styles.bottomShade, styles.heroBottom]} />
          <View pointerEvents="none" style={[styles.pillRow, { top: insets.top + SLIDE_TOP }]}>
            <View style={[styles.slidePill, styles.bsPill]}>
              <T s={15} w={800} c="#FFFFFF" ls={-0.02} style={styles.textShadow}>Buy & Sell Property</T>
            </View>
          </View>
          <View pointerEvents="box-none" style={[styles.slideBody, styles.center, { top: insets.top + SLIDE_TOP + PILL_SPACE }]}>
            <View pointerEvents="box-none" style={styles.content} onLayout={onCopyLayout(BUY_SELL)}>
              <T display s={40} w={800} c="#FFFFFF" lh={1.1} ls={-0.035} style={styles.textShadowLg} accessibilityRole="header">Buy smart.{'\n'}Sell fast.</T>
              <T s={16} w={500} c="#FFFFFF" lh={1.7} style={[styles.textShadowMd, styles.mt16]}>Verified homes to buy. Direct offers when you sell. Zero brokerage, every time.</T>
              {/* Spotlight target for the coach marks */}
              <View ref={searchRef} onLayout={measure(searchRef, 'search')} collapsable={false} style={styles.search}>
                <TextInput
                  value={q}
                  onChangeText={setQ}
                  placeholder="Enter a locality or project"
                  placeholderTextColor={colors.ink500}
                  returnKeyType="search"
                  onSubmitEditing={() => runSearch(q.trim())}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  accessibilityLabel="Search homes"
                  style={styles.searchInput}
                />
                <Press onPress={() => runSearch(q.trim())} accessibilityLabel="Search" style={styles.searchBtn}>
                  <Icon name="search" size={21} color={colors.ink900} />
                </Press>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                {HOME_LOCALITIES.map(l => (
                  <Press key={l} onPress={() => runSearch(l)} style={styles.locChip}><T s={12.5} w={600} c="#FFFFFF">{l}</T></Press>
                ))}
              </ScrollView>
            </View>
          </View>
        </Animated.View>

        {/* brand + account row, shared by both slides */}
        <View pointerEvents="box-none" style={[styles.brandRow, { paddingTop: insets.top + 4 }]}>
          <View style={styles.headRow}>
            <T display s={21} w={800} c="#FFFFFF" ls={-0.03} style={styles.textShadow}>BUILTGLORY</T>
            {guest ? (
              <View style={styles.headBtns}>
                <Press onPress={() => signIn(null, 'signin')} style={styles.signIn}><T s={13} w={700} c="#FFFFFF">Sign in</T></Press>
                <Press onPress={() => signIn(null, 'signup')} style={styles.join}><T s={13} w={700} c={colors.brand700}>Join</T></Press>
              </View>
            ) : (
              <View style={styles.headBtns}>
                <Press onPress={() => go('help')} style={styles.roundBtn} accessibilityLabel="Help">
                  <Icon name="help-circle" size={17} color="#ffffff" />
                </Press>
                <Press onPress={() => { go('notifications'); setUnread(0); }} style={styles.roundBtn} accessibilityLabel={`Notifications${unread ? `, ${unread} unread` : ''}`}>
                  <LiveBell live={unread > 0} />
                  {unread > 0 && (
                    <View style={styles.badge}><T s={9} w={700} c="#FFFFFF" lh={1}>{unread > 99 ? '99+' : unread}</T></View>
                  )}
                </Press>
              </View>
            )}
          </View>
        </View>

        {/* slide dots (44pt targets); active = wide white pill */}
        <View pointerEvents="box-none" style={styles.dots}>
          {SLIDES.map((l, i) => (
            <Press
              key={l}
              scaleTo={1}
              onPress={() => { buzz(); setSlide(i); }}
              accessibilityLabel={`Show slide ${i + 1} of 2: ${l}`}
              accessibilityState={{ selected: slide === i }}
              style={styles.dotBtn}>
              <Animated.View style={[styles.dot, {
                width: dots.interpolate({ inputRange: [0, 1], outputRange: i === 0 ? [28, 8] : [8, 28] }),
                backgroundColor: dots.interpolate({ inputRange: [0, 1], outputRange: i === 0 ? ['rgba(255,255,255,1)', 'rgba(255,255,255,0.55)'] : ['rgba(255,255,255,0.55)', 'rgba(255,255,255,1)'] }),
              }]} />
            </Press>
          ))}
        </View>
        <T style={styles.srOnly} accessibilityLiveRegion={autoPlay ? 'none' : 'polite'}>{`Slide ${slide + 1} of 2: ${SLIDES[slide]}`}</T>
      </View>

      {/* Entry points: Buy, Sell, Organic, NRI Services, Senior Citizen */}
      <View style={styles.shortcuts}>
        {/* Spotlight target for the coach marks: the row, inset like the rest of the page */}
        <View ref={shortcutsRef} onLayout={measure(shortcutsRef, 'buy')} collapsable={false} pointerEvents="none" style={styles.rowTarget} />
        {shortcuts.map(([ic, l, fn]) => (
          <Press key={l} onPress={() => { buzz(); fn(); }} style={styles.shortcut}>
            <View style={styles.shortcutIcon}><Icon name={ic} size={19} color="#1259D4" /></View>
            <T s={11} w={700} lh={1.25} align="center">{l}</T>
          </Press>
        ))}
      </View>

      {/* Browse by category: swipeable carousel of photo tiles */}
      <View style={styles.sectionCat}>
        {/* Spotlight target for the coach marks: the section, inset like the rest of the page */}
        <View ref={categoriesRef} onLayout={measure(categoriesRef, 'sell')} collapsable={false} pointerEvents="none" style={styles.catTarget} />
        <View style={styles.px16}>
          <T display s={20} w={800} ls={-0.02}>Browse by category</T>
          <T s={13} c={colors.ink700} style={styles.mt2}>Every way to buy with Builtglory</T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={160} decelerationRate="fast" contentContainerStyle={styles.cats}>
          {PROPERTY_TYPES.map(t => <CatTile key={t.id} t={t} style={styles.catTile} onPress={() => openBuyType(go, t.id)} />)}
        </ScrollView>
      </View>

      {/* Property sections: 2-column grids, 6 each, with See all */}
      {gridSection('Featured properties', 'Our highest-rated homes for sale right now', featured, () => go('featured'))}
      {gridSection('Upcoming launches', `${upcoming.length} launching soon`, upcoming, () => go('upcoming'))}
      {gridSection(cities.length === 1 ? `All properties in ${cities[0]}` : 'All properties', `${all.length} homes and plots · for sale first`, all, allHomes)}

      {/* Buy / Sell / NRI: three compact photo tiles in one row */}
      <View style={styles.trio}>
        {([
          ['in-living', 'Buy a home', 'Browse homes', allHomes],
          ['p5', 'Sell a home', 'See options', () => go('sellType')],
          ['nri', 'NRI Services', 'Browse as NRI', () => openBuyType(go, 'nri')],
        ] as [string, string, string, () => void][]).map(([img, t, cta, fn]) => (
          <Press key={t} onPress={() => { buzz(); fn(); }} style={styles.trioTile}>
            <Image source={photoFor(img)} resizeMode="cover" style={styles.trioImg} />
            <View style={styles.trioBody}>
              <T s={13} w={800} lh={1.25}>{t}</T>
              <View style={styles.trioCta}>
                <T s={11.5} w={700} c={colors.brand700}>{cta}</T>
                <Icon name="arrow-right" size={12} color={colors.brand700} />
              </View>
            </View>
          </Press>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  px16: { paddingHorizontal: 16 },
  mt2: { marginTop: 2 },
  mt8: { marginTop: 8 },
  textShadow: { textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
  textShadowLg: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14 },
  strip: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, experimental_backgroundImage: gradients.meshBrand, boxShadow: '0 6px 16px -10px rgba(11,30,70,0.6)' },
  textShadowMd: { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  mt16: { marginTop: 16 },
  hero: { overflow: 'hidden', backgroundColor: colors.ink900 },
  heroShade: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.45))' },
  organicShade: { experimental_backgroundImage: 'linear-gradient(90deg, rgba(20,83,45,0.92) 0%, rgba(20,83,45,0.8) 42%, rgba(20,83,45,0.3) 72%, rgba(20,83,45,0.05) 100%)' },
  bottomShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 112 },
  organicBottom: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(20,83,45,0), rgba(20,83,45,0.45))' },
  heroBottom: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.35))' },
  pillRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  slidePill: { height: 38, paddingHorizontal: 18, borderRadius: 9999, flexDirection: 'row', alignItems: 'center', gap: 8 },
  ogPill: { backgroundColor: 'rgba(0,0,0,0.3)' },
  bsPill: { backgroundColor: 'rgba(0,0,0,0.4)' },
  slideBody: { position: 'absolute', left: 0, right: 0, bottom: SLIDE_BOTTOM, paddingHorizontal: 20 },
  center: { justifyContent: 'center', alignItems: 'center' },
  content: { width: '100%', maxWidth: CONTENT_MAX },
  ogChips: { marginTop: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ogChip: { height: 30, paddingHorizontal: 12, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.15)', flexDirection: 'row', alignItems: 'center', gap: 6 },
  ogBtns: { marginTop: 20, gap: 8 },
  ogPrimary: { height: 44, borderRadius: 8, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ogSecondary: { height: 44, borderRadius: 8, borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(20,83,45,0.35)', alignItems: 'center', justifyContent: 'center' },
  brandRow: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingHorizontal: 16 },
  dots: { position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10, flexDirection: 'row', justifyContent: 'center' },
  dotBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 8, borderRadius: 9999 },
  srOnly: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  headRow: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  signIn: { height: 36, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: colors.white, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'center' },
  join: { height: 36, paddingHorizontal: 14, borderRadius: 8, backgroundColor: colors.white, justifyContent: 'center' },
  roundBtn: { width: 36, height: 36, borderRadius: 9999, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -2, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9999, backgroundColor: colors.rose600, alignItems: 'center', justifyContent: 'center' },
  search: { marginTop: 22, height: 56, backgroundColor: colors.white, borderRadius: 8, boxShadow: '0 8px 28px rgba(0,0,0,0.28)', flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6 },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 0, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.ink900 },
  searchBtn: { width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  // flexGrow 0: a ScrollView grows to fill free space by default, which would top-align the slide content
  bleed: { marginHorizontal: -20, marginTop: 14, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 20 },
  locChip: { height: 32, paddingHorizontal: 14, borderRadius: 9999, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center' },
  shortcuts: { paddingHorizontal: 16, marginTop: 16, flexDirection: 'row', gap: 6 },
  shortcut: { flex: 1, minWidth: 0, height: 84, borderRadius: 8, borderWidth: 1, borderColor: colors.ink200, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 2 },
  shortcutIcon: { width: 40, height: 40, borderRadius: 9999, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  sectionCat: { marginTop: 28 },
  rowTarget: { position: 'absolute', top: 0, bottom: 0, left: 16, right: 16 },
  catTarget: { position: 'absolute', top: -4, bottom: 0, left: 16, right: 16 },
  cats: { gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  catTile: { width: 150 },
  section: { marginTop: 32 },
  sectionHead: { paddingHorizontal: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 2 },
  grid: { marginTop: 12, paddingHorizontal: 16 },
  empty: { paddingHorizontal: 16, paddingVertical: 32, alignItems: 'center' },
  trio: { paddingHorizontal: 16, marginTop: 32, flexDirection: 'row', gap: 8 },
  trioTile: { flex: 1, backgroundColor: colors.white, borderRadius: 8, overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' },
  trioImg: { width: '100%', height: 84, backgroundColor: colors.ink200 },
  trioBody: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 },
  trioCta: { marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 2 },
});
