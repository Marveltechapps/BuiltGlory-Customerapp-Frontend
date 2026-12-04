// Buy-side panels from the web-parity design: Built Glory Bytes, NRI banners/cards and the stylised results map.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NRI_PLAN_LABEL, type Bytes, type NriChoice } from '../../config/buyContent';
import { colors } from '../../theme';
import type { Property } from '../../types/property';
import { formatINR } from '../../utils/format';
import { Icon } from '../icons/Icon';
import { Grid } from '../layout/Grid';
import { MapCanvas } from '../MapCanvas';
import { PropertyCard } from '../PropertyCard';
import { Btn } from '../ui/Btn';
import { buzz, Press } from '../ui/Press';
import { T } from '../ui/T';

/** Built Glory Bytes: category story. Compact on Buy results (Read more), full on the property page. */
export function BytesPanel({ b, compact }: { b: Bytes; compact?: boolean }) {
  const [more, setMore] = useState(false);
  const showDesc = !compact || more;
  return (
    <View style={[styles.bytes, { backgroundColor: b.tint, borderColor: b.border }]}>
      <View style={styles.row6}>
        <Icon name="sparkles" size={13} color={b.ink} />
        <T s={11.5} w={700} c={b.ink}>Built Glory Bytes · {b.name}</T>
      </View>
      <T display s={compact ? 16.5 : 19} w={800} ls={-0.02} lh={1.25} style={styles.mt6}>{b.title}</T>
      <T s={compact ? 12.5 : 13.5} c={colors.ink700} lh={1.625} numberOfLines={compact && !more ? 2 : undefined} style={styles.mt6}>{b.line}</T>
      {b.stats && (
        <Grid cols={b.stats.length === 4 ? 2 : 3} gap={8} style={styles.mt12}>
          {b.stats.map(([v, l]) => (
            <View key={l} style={[styles.stat, { borderColor: b.border }]}>
              <T num s={18} w={800} c={b.ink} lh={1}>{v}</T>
              <T s={11.5} c={colors.ink700} lh={1.25} style={styles.mt4}>{l}</T>
            </View>
          ))}
        </Grid>
      )}
      {showDesc ? (
        <View style={styles.points}>
          {b.points.map(([ic, t, d]) => (
            <View key={t} style={styles.point}>
              <View style={[styles.pointIcon, { borderColor: b.border }]}><Icon name={ic} size={15} color={b.ink} /></View>
              <View style={styles.flex1}>
                <T s={13} w={700}>{t}</T>
                <T s={12} c={colors.ink700} lh={1.375}>{d}</T>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.chips}>
          {b.points.map(([ic, t]) => (
            <View key={t} style={[styles.chip, { borderColor: b.border }]}>
              <Icon name={ic} size={12} color={b.ink} />
              <T s={11.5} w={600} c={colors.ink800}>{t}</T>
            </View>
          ))}
        </View>
      )}
      {compact && (
        <Press onPress={() => { buzz(); setMore(v => !v); }} accessibilityState={{ expanded: more }} style={styles.mt12}>
          <T s={12.5} w={700} c={b.ink} style={styles.underline}>{more ? 'Show less' : 'Read more'}</T>
        </Press>
      )}
      {b.note && showDesc ? <T s={11} c={colors.ink500} style={styles.mt12}>{b.note}</T> : null}
    </View>
  );
}

/** B-03 banner while browsing in NRI mode. */
export function NriModeBanner({ onOff }: { onOff: () => void }) {
  return (
    <View style={styles.nriBanner}>
      <View style={styles.row12}>
        <View style={styles.globe}><Icon name="globe" size={19} color="#1259D4" /></View>
        <View style={styles.flex1}>
          <View style={styles.between}>
            <T s={14} w={700} style={styles.flex1}>Buying from abroad (NRI)</T>
            <Press onPress={onOff} scaleTo={1}><T s={12.5} w={700} c={colors.brand700} style={styles.underline}>Not an NRI?</T></Press>
          </View>
          <T s={12.5} c={colors.ink700} style={styles.mt2}>Browse and buy any home like every buyer. When you enquire, choose how it will be managed:</T>
        </View>
      </View>
      <View style={styles.nriOptions}>
        {([['key-round', 'Buy only', 'Manage it yourself or through family'], ['wrench', 'Buy + Builtglory Maintenance', 'Hand over the keys; charges apply']] as const).map(([ic, t, d]) => (
          <View key={t} style={styles.nriOption}>
            <Icon name={ic} size={15} color="#1259D4" style={styles.mt2} />
            <View style={styles.flex1}>
              <T s={12.5} w={700}>{t}</T>
              <T s={11.5} c={colors.ink700}>{d}</T>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** NRI choice summary (enquiry confirmation and Enquiry Status). */
export function NriChoiceCard({ nri, onAdd, compact }: { nri?: NriChoice | null; onAdd?: (() => void) | null; compact?: boolean }) {
  if (!nri || !nri.plan) return null;
  const services = nri.services || [];
  return (
    <View style={[styles.nriBanner, styles.row12]}>
      <View style={styles.globe}><Icon name={nri.plan === 'maintain' ? 'wrench' : 'key-round'} size={18} color="#1259D4" /></View>
      <View style={styles.flex1}>
        <T s={12} w={600} c={colors.ink500}>NRI purchase{nri.country ? ` · living in ${nri.country}` : ''}</T>
        <T s={14.5} w={700}>{NRI_PLAN_LABEL[nri.plan]}</T>
        <T s={12.5} c={colors.ink700} style={styles.mt2}>
          {nri.plan === 'maintain'
            ? `${compact ? '' : 'After registration the keys are handed to Builtglory. '}${services.length} services selected. Your relationship manager shares the maintenance quote before handover; nothing is charged now.`
            : 'You will manage the property yourself. You can still add Builtglory Maintenance any time before handover.'}
        </T>
        {!compact && nri.plan === 'maintain' && services.length > 0 && (
          <View style={styles.chips}>
            {services.map(t => <View key={t} style={styles.svcChip}><T s={11} w={600} c={colors.ink700}>{t}</T></View>)}
          </View>
        )}
        {onAdd && nri.plan === 'self' && <Btn variant="outline" size="sm" icon="wrench" style={styles.mt12} onPress={onAdd}>Add maintenance</Btn>}
      </View>
    </View>
  );
}

// Fixed pin positions (percent) on the stylised Chennai map.
const PIN_POS: [number, number][] = [[24, 30], [58, 22], [42, 50], [72, 58], [30, 70], [54, 80], [82, 38], [16, 52], [66, 40], [38, 24], [84, 74], [48, 64], [20, 84], [76, 16], [62, 88]];
const MAP_LABELS: [string, number, number][] = [['Anna Nagar', 18, 12], ['Nungambakkam', 40, 32], ['Adyar', 58, 55], ['Velachery', 30, 62], ['OMR', 72, 70], ['ECR', 80, 88], ['Porur', 6, 40]];

/** B-03 map view: price pins; tapping one shows its card. */
export function BuyMap({ list, onOpen }: { list: Property[]; onOpen: (p: Property) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const p = list.find(x => x.id === sel);
  return (
    <MapCanvas style={styles.buyMap}>
      {MAP_LABELS.map(([l, x, y]) => (
        <T key={l} s={10.5} w={700} c={colors.ink500} upper ls={0.025} style={[styles.abs, { left: `${x}%`, top: `${y}%` }]} accessibilityElementsHidden importantForAccessibility="no">{l}</T>
      ))}
      {list.map((x, i) => {
        const [px, py] = PIN_POS[i % PIN_POS.length];
        const on = sel === x.id;
        return (
          <Press key={x.id} onPress={() => { buzz(); setSel(on ? null : x.id); }} accessibilityLabel={`${x.title}, ${formatINR(x.price)}`} accessibilityState={{ selected: on }}
            style={[styles.pin, { left: `${px}%`, top: `${py}%` }, on && styles.pinOn]}>
            <View style={[styles.pinLabel, { backgroundColor: on ? colors.ink900 : colors.brand700 }]}>
              <T s={11.5} w={700} c={colors.white} numberOfLines={1}>{formatINR(x.price).replace('₹ ', '₹')}</T>
            </View>
            <View style={[styles.pinTip, { backgroundColor: on ? colors.ink900 : colors.brand700 }]} />
          </Press>
        );
      })}
      <View style={styles.count}><T s={12} w={700}>{list.length} homes on map</T></View>
      {p && <View style={styles.mapCard}><PropertyCard p={p} variant="compact" onPress={() => onOpen(p)} /></View>}
    </MapCanvas>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  row6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row12: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt6: { marginTop: 6 },
  mt12: { marginTop: 12 },
  underline: { textDecorationLine: 'underline' },
  abs: { position: 'absolute' },
  bytes: { borderRadius: 8, borderWidth: 1, padding: 16 },
  stat: { borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, padding: 10 },
  points: { gap: 12, marginTop: 14 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  pointIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  chip: { height: 28, paddingHorizontal: 10, borderRadius: 9999, backgroundColor: colors.white, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  svcChip: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, borderRadius: 9999, paddingHorizontal: 8, paddingVertical: 2 },
  nriBanner: { borderRadius: 8, borderWidth: 1, borderColor: colors.brand100, backgroundColor: 'rgba(238,244,255,0.6)', padding: 14 },
  globe: { width: 40, height: 40, borderRadius: 9999, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  nriOptions: { gap: 8, marginTop: 10 },
  nriOption: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.brand100, padding: 10 },
  buyMap: { marginHorizontal: 16, marginTop: 12, height: 460, borderRadius: 8, borderWidth: 1, borderColor: colors.ink200 },
  pin: { position: 'absolute', zIndex: 10, alignItems: 'center', width: 84, transform: [{ translateX: -42 }, { translateY: -30 }] },
  pinOn: { zIndex: 20, transform: [{ translateX: -42 }, { translateY: -30 }, { scale: 1.1 }] },
  pinLabel: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)' },
  pinTip: { width: 8, height: 8, marginTop: -4, transform: [{ rotate: '45deg' }] },
  count: { position: 'absolute', top: 12, left: 12, backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  mapCard: { position: 'absolute', left: 12, right: 12, bottom: 12, zIndex: 30 },
});
