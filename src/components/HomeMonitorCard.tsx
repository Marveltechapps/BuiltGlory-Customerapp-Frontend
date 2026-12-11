import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from './icons/Icon';
import { OG, PulseDot } from './OrganicParts';
import { T } from './ui/T';
import { colors } from '../theme';

const WATER = '#0369A1';
const AQI_BAR = ['#10B981', '#A3E635', '#FBBF24', '#F97316', '#E11D48'];

/** Example reading shown to every user; the product does not stream live sensor data to the app. */
const AIR: [string, string, string][] = [['PM2.5', '12', 'µg/m³'], ['CO₂', '620', 'ppm'], ['Humidity', '55', '%'], ['Temp', '26', '°C']];
const WATER_TILES: [string, string, string][] = [['TDS', '85', 'ppm'], ['pH', '7.2', ''], ['Hardness', 'Low', '']];

function Tile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label} ${value} ${unit}`}>
      <T s={11.5} c={colors.ink500}>{label}</T>
      <T s={16} w={800} c={colors.ink900}>
        {value}
        {unit ? <T s={11} w={600} c={colors.ink500}>{` ${unit}`}</T> : null}
      </T>
    </View>
  );
}

/** OR-01 "Home health monitor" example card. */
export function HomeMonitorCard({ reduce }: { reduce: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={[styles.row8, styles.flex1]}>
          <PulseDot animate={!reduce} />
          <T s={15} w={800} style={styles.flex1}>Home health monitor</T>
        </View>
        <View style={styles.badge}><T s={11} w={700} c={colors.ink700}>Sample reading</T></View>
      </View>

      <View style={[styles.box, { backgroundColor: OG.soft }]}>
        <View style={styles.rowBetween}>
          <View style={styles.row8}><Icon name="wind" size={18} color={OG.leaf} /><T s={14} w={700}>Indoor air</T></View>
          <T s={12.5} w={800} c={OG.leaf}>Good · AQI 42</T>
        </View>
        <View style={styles.mt12}>
          <View style={styles.bar}>{AQI_BAR.map(c => <View key={c} style={[styles.barSeg, { backgroundColor: c }]} />)}</View>
          <View style={styles.marker} />
        </View>
        <View style={styles.tiles}>
          {AIR.map(([l, v, u]) => <Tile key={l} label={l} value={v} unit={u} />)}
        </View>
      </View>

      <View style={[styles.box, { backgroundColor: colors.sky50 }]}>
        <View style={styles.rowBetween}>
          <View style={styles.row8}><Icon name="droplet" size={18} color={WATER} /><T s={14} w={700}>Drinking water</T></View>
          <T s={12.5} w={800} c={WATER}>Safe to drink</T>
        </View>
        <View style={styles.tiles}>
          {WATER_TILES.map(([l, v, u]) => <Tile key={l} label={l} value={v} unit={u} />)}
        </View>
      </View>

      <View style={styles.alert}>
        <Icon name="bell" size={14} color={OG.leaf} style={styles.mt2} />
        <T s={12.5} lh={1.375} c={colors.ink700} style={styles.flex1}>You get an alert on your phone if any reading goes out of the healthy range.</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  mt2: { marginTop: 2 },
  mt12: { marginTop: 12 },
  row8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  card: { marginTop: 20, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, padding: 16, boxShadow: '0 14px 40px -12px rgba(20,83,45,0.35)' },
  badge: { borderRadius: 9999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: colors.ink100 },
  box: { marginTop: 14, borderRadius: 16, padding: 14 },
  bar: { height: 8, borderRadius: 9999, overflow: 'hidden', flexDirection: 'row' },
  barSeg: { flex: 1, height: '100%' },
  marker: { position: 'absolute', top: -6, left: '17%', width: 4, height: 20, borderRadius: 2, backgroundColor: colors.ink900 },
  tiles: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flexGrow: 1, flexBasis: '30%', minWidth: 90, borderRadius: 12, backgroundColor: colors.white, padding: 10 },
  alert: { marginTop: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
});
