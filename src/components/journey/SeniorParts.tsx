import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, elev, ring } from '../../theme';
import { Icon } from '../icons/Icon';
import { Btn } from '../ui/Btn';
import { T } from '../ui/T';

const VIOLET = '#6D28D9';

/** Senior benefits on B-03 (buy) and SL-04 (sell). */
export const SENIOR_BUY_BENEFITS: [string, string][] = [
  ['user-round', 'Dedicated advisor'], ['car', 'Site visit pickup & drop'], ['file-text', 'Doorstep document help'],
  ['accessibility', 'Lift or ground-floor homes'], ['hospital', 'Hospital nearby'],
];
export const SENIOR_SELL_BENEFITS: [string, string][] = [
  ['user-round', 'Dedicated advisor'], ['file-text', 'Doorstep document pickup'], ['zap', 'Priority verification'], ['camera', 'Home visit for photos'],
];

/** SL-08 next steps for a senior seller. */
export const SENIOR_SELL_NEXT = [
  { num: '1', title: 'Advisor call & document pickup', desc: 'Within 24 hours' },
  { num: '2', title: 'Site inspection', desc: '1–2 days · priority' },
  { num: '3', title: 'Legal verification', desc: '2–3 days · priority' },
  { num: '4', title: 'Offer from Builtglory', desc: 'After verification' },
];

function Benefit({ icon, label, size = 12.5 }: { icon: string; label: string; size?: number }) {
  return (
    <View style={styles.li}>
      <View style={styles.liIcon}><Icon name={icon} size={13} color={VIOLET} /></View>
      <T s={size} w={600} c={colors.ink800} lh={1.25} style={styles.flex1}>{label}</T>
    </View>
  );
}

/** B-03 "Senior Citizen assisted buying" banner. `.elev-1` overrides the ring in the design, so only the shadow shows. */
export function SeniorBuyBanner({ onCallBack, busy }: { onCallBack: () => void; busy?: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headIcon}><Icon name="heart-handshake" size={19} color={VIOLET} /></View>
        <View style={styles.flex1}>
          <T display s={15.5} w={800} ls={-0.02} lh={1.25} c={colors.ink900}>Senior Citizen assisted buying</T>
          <T s={11.5} c={colors.ink600} style={styles.mt2}>Homes and help chosen for senior buyers</T>
        </View>
      </View>
      <View style={styles.list1}>
        {SENIOR_BUY_BENEFITS.map(([ic, t]) => <Benefit key={t} icon={ic} label={t} />)}
      </View>
      <Btn size="sm" icon="phone-call" full disabled={busy} onPress={onCallBack} style={styles.cta}>Request a call back</Btn>
    </View>
  );
}

/** SL-04 "Senior Citizen assisted selling" card (two-column benefits). */
export function SeniorSellCard({ onCallBack, busy }: { onCallBack: () => void; busy?: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headIcon}><Icon name="heart-handshake" size={19} color={VIOLET} /></View>
        <T display s={15.5} w={800} ls={-0.02} lh={1.25} c={colors.ink900} style={styles.flex1}>Senior Citizen assisted selling</T>
      </View>
      <View style={styles.list2}>
        {SENIOR_SELL_BENEFITS.map(([ic, t]) => (
          <View key={t} style={styles.half}><Benefit icon={ic} label={t} size={12} /></View>
        ))}
      </View>
      <Btn size="sm" icon="phone-call" full disabled={busy} onPress={onCallBack} style={styles.cta}>Request a call back</Btn>
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  mt2: { marginTop: 2 },
  card: { borderRadius: 16, padding: 16, boxShadow: elev.e1, experimental_backgroundImage: 'linear-gradient(145deg, #F5F3FF, #FAF5FF)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.white, boxShadow: ring(colors.violet100), alignItems: 'center', justifyContent: 'center' },
  list1: { marginTop: 12, gap: 6 },
  list2: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 8 },
  half: { width: '48%', flexGrow: 1 },
  li: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.white, boxShadow: ring(colors.violet100), alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: 14 },
});
