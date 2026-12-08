import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { PROPERTY_TYPES } from '../config/sampleData';
import { seniorAccessNote } from '../context/journeyStore';
import { colors } from '../theme';
import { useTheme } from '../theme/ThemeContext';
import { formatINR, groupIN } from '../utils/format';
import { Icon } from './icons/Icon';
import { PhotoPlaceholder } from './PhotoPlaceholder';
import { buzz, Press } from './ui/Press';
import { T } from './ui/T';

export interface PropertyCardProps {
  p: {
    id: string;
    type: string;
    title: string;
    price: number;
    location?: string;
    city?: string;
    bhk?: number | null;
  /** The listing's own photos; the first is the cover. */
  images?: string[];
    area?: number | null;
    verified?: boolean;
    negotiable?: boolean;
    soldOut?: boolean;
    badge?: string;
    sqftPrice?: number | null;
    pricePerSqft?: number | null;
    amenities?: string[];
    floor?: string | null;
    offer?: { label: string; price?: number };
  };
  onPress?: () => void;
  onFav?: () => void;
  fav?: boolean;
  /** list: full-width photo card · compact: horizontal row · grid: 2-column tile. */
  variant?: 'list' | 'compact' | 'grid';
  /** Kept for older call sites; status badges always show now. */
  status?: boolean;
  /** Show the senior access note (senior-friendly listings). */
  access?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Full category name for a type id, e.g. `ceo-mansion` → "Luxury Mansion", `3d-print` → "3D Print Home".
 * A sub that already names the type stands alone (`land` → "Land Bank", not "Land Land Bank").
 */
export const typeLabelOf = (t?: string) => {
  const m = PROPERTY_TYPES.find(x => x.id === t);
  if (!m) return t || 'Property';
  if (!m.sub) return m.label;
  return m.sub.startsWith(m.label) ? m.sub : `${m.label} ${m.sub}`;
};

/** Photo badges (web parity): Upcoming, else Verified, plus the offer (or Negotiable). */
export function CardBadges({ p, single }: { p: PropertyCardProps['p']; single?: boolean }) {
  const up = p.badge === 'Upcoming';
  const offer = p.offer && (!single || up || !p.verified);
  return (
    <View pointerEvents="none" style={styles.badges}>
      {up ? (
        <View style={styles.badge}><Icon name="rocket" size={12} color="#B45309" /><T s={11} w={700} lh={1.2}>Upcoming</T></View>
      ) : p.verified ? (
        <View style={styles.badge}><Icon name="badge-check" size={12} color="#047857" /><T s={11} w={700} lh={1.2}>Verified</T></View>
      ) : null}
      {offer ? (
        <View style={styles.badge}><Icon name="tag" size={12} color="#BE123C" /><T s={11} w={700} lh={1.2}>{p.offer?.label}</T></View>
      ) : !up && !p.offer && p.negotiable && (!single || !p.verified) ? (
        <View style={styles.badge}><T s={11} w={700} lh={1.2}>Negotiable</T></View>
      ) : null}
    </View>
  );
}

/** Price: the offer price when there is one, with the old price struck through. */
export function CardPrice({ p, size = 22 }: { p: PropertyCardProps['p']; size?: number }) {
  const offerPrice = p.offer?.price;
  return (
    <View style={styles.price} accessible accessibilityLabel={offerPrice ? `${formatINR(offerPrice)}, was ${formatINR(p.price)}` : formatINR(p.price)}>
      <T num s={size} w={800} lh={1.25}>{formatINR(offerPrice || p.price)}</T>
      {offerPrice ? <T num s={Math.round(size * 0.62)} c={colors.ink500} style={styles.strike}>{formatINR(p.price)}</T> : null}
    </View>
  );
}

/** Save heart over the photo: white outline on a dark fill, red when saved. */
export function CardHeart({ fav, onFav, size = 24 }: { fav?: boolean; onFav?: () => void; size?: number }) {
  return (
    <Press
      onPress={() => { buzz(); onFav?.(); }}
      accessibilityLabel={fav ? 'Remove from saved' : 'Save home'}
      accessibilityState={{ selected: !!fav }}
      style={styles.heart}>
      <Icon name="heart" size={size} color={fav ? '#E11D48' : '#FFFFFF'} strokeWidth={2.2} fill={fav ? '#E11D48' : 'rgba(0,0,0,0.25)'} />
    </Press>
  );
}

function SoldStamp({ small }: { small?: boolean }) {
  return (
    <View style={styles.soldOverlay}>
      <View style={[styles.soldStamp, small && styles.soldStampSm]}>
        <T s={small ? 10 : 13} w={900} c={colors.white} ls={small ? 0.18 : 0.2}>SOLD OUT</T>
      </View>
    </View>
  );
}

/** "3 bds | 1,450 sqft | ₹ 8,276/sqft - Apartment for sale" */
function CardFacts({ p, small }: { p: PropertyCardProps['p']; small?: boolean }) {
  const up = p.badge === 'Upcoming';
  const bhk = p.bhk ?? 0;
  const area = p.area ?? 0;
  const per = p.sqftPrice ?? p.pricePerSqft ?? 0;
  const s = small ? 12 : 13;
  const parts: React.ReactNode[] = [
    bhk > 0 && <T key="b" s={s}><T w={700}>{bhk}</T> bds</T>,
    <T key="a" s={s}><T w={700}>{groupIN(area)}</T> sqft</T>,
    per > 0 && <T key="r" s={s}><T w={700}>{formatINR(per)}</T>/sqft</T>,
  ].filter(Boolean);
  return (
    <View style={styles.facts}>
      {parts.map((f, i) => (
        <React.Fragment key={i}>
          {i > 0 && <T s={s} c={colors.ink300}>|</T>}
          {f}
        </React.Fragment>
      ))}
      <T s={s} c={colors.ink700}>- {typeLabelOf(p.type)} {up ? 'launching soon' : 'for sale'}</T>
    </View>
  );
}

/** Listing card (web parity): photo with badge and heart, then price, facts, title & location, "Listed by Builtglory". */
export function PropertyCard({ p, onPress, onFav, fav, variant = 'list', access, style }: PropertyCardProps) {
  const theme = useTheme();
  const note = access ? seniorAccessNote({ amenities: p.amenities || [], floor: p.floor || '' }) : '';
  const card = [styles.card, { backgroundColor: theme.surface }, style];

  if (variant === 'grid') {
    const bhk = p.bhk ?? 0;
    return (
      <View style={card}>
        <Press onPress={onPress} style={styles.block}>
          <PhotoPlaceholder tag={p.id} src={p.images?.[0]} height={112} noShade>
            <CardBadges p={p} single />
            {p.soldOut && <SoldStamp small />}
          </PhotoPlaceholder>
          <View style={styles.gridBody}>
            <CardPrice p={p} size={16} />
            <T s={11.5} truncate style={styles.mt2}>{bhk > 0 ? <><T w={700}>{bhk}</T> bds · </> : null}<T w={700}>{groupIN(p.area ?? 0)}</T> sqft</T>
            <T s={11.5} c={colors.ink700} truncate>{p.title}</T>
            <T s={11.5} c={colors.ink700} truncate>{[p.location, p.city].filter(Boolean).join(', ')}</T>
            {note ? <T s={11} w={600} c={colors.violet700} truncate style={styles.mt4}>{note}</T> : null}
            <T s={9.5} c={colors.ink500} upper ls={0.025} truncate style={styles.mt4}>Listed by Builtglory</T>
          </View>
        </Press>
        <CardHeart fav={fav} onFav={onFav} size={20} />
      </View>
    );
  }

  const accessLine = note ? (
    <View style={styles.access}>
      <Icon name="accessibility" size={13} color="#6D28D9" />
      <T s={12} w={600} c={colors.violet700} truncate style={styles.flex1}>{note}</T>
    </View>
  ) : null;
  const listedBy = <T s={10.5} c={colors.ink500} upper ls={0.025} truncate style={styles.mt6}>Listed by Builtglory</T>;

  if (variant === 'compact') {
    return (
      <View style={card}>
        <Press onPress={onPress} style={styles.compactRow}>
          <PhotoPlaceholder tag={p.id} src={p.images?.[0]} style={styles.thumb} noShade>
            {p.soldOut && <SoldStamp small />}
          </PhotoPlaceholder>
          <View style={styles.compactBody}>
            <CardPrice p={p} size={18} />
            <CardFacts p={p} small />
            <T s={12} c={colors.ink700} truncate style={styles.mt2}>{p.title}, {p.location}</T>
            {accessLine}
            {listedBy}
          </View>
        </Press>
        <CardHeart fav={fav} onFav={onFav} size={20} />
      </View>
    );
  }

  return (
    <View style={card}>
      <Press onPress={onPress} style={styles.block}>
        <PhotoPlaceholder tag={p.id} src={p.images?.[0]} height={196} noShade>
          <CardBadges p={p} />
          {p.soldOut && <SoldStamp />}
        </PhotoPlaceholder>
        <View style={styles.body}>
          <CardPrice p={p} size={22} />
          <CardFacts p={p} />
          <T s={13} c={colors.ink700} truncate style={styles.mt2}>{[p.title, p.location, p.city].filter(Boolean).join(', ')}</T>
          {accessLine}
          {listedBy}
        </View>
      </Press>
      <CardHeart fav={fav} onFav={onFav} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', backgroundColor: colors.white, borderRadius: 8, overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' },
  block: { width: '100%' },
  badges: { position: 'absolute', top: 8, left: 8, flexDirection: 'row', gap: 6 },
  badge: { height: 24, paddingHorizontal: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.95)', flexDirection: 'row', alignItems: 'center', gap: 4, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
  heart: { position: 'absolute', top: 6, right: 6, zIndex: 2, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  soldOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center' },
  soldStamp: { borderWidth: 2, borderColor: colors.white, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, transform: [{ rotate: '-6deg' }] },
  soldStampSm: { paddingHorizontal: 6, paddingVertical: 2 },
  body: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 },
  gridBody: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 },
  compactRow: { flexDirection: 'row', gap: 12, padding: 8 },
  thumb: { width: 108, height: 108, borderRadius: 6 },
  compactBody: { flex: 1, minWidth: 0, paddingVertical: 2, paddingRight: 32 },
  price: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 },
  strike: { textDecorationLine: 'line-through' },
  facts: { marginTop: 2, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 },
  access: { marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  flex1: { flex: 1 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt6: { marginTop: 6 },
});
