// Buy filter sections (web parity), shared by B-02 Filters and the B-03 result-page sheets.
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { PROPERTY_TYPES } from '../../config/sampleData';
import { BF_AMENITIES, BF_MAX, BF_SORTS, type BuyFilters } from '../../context/journeyStore';
import { colors } from '../../theme';
import { formatINR } from '../../utils/format';
import { Icon } from '../icons/Icon';
import { Grid } from '../layout/Grid';
import { Btn } from '../ui/Btn';
import { buzz, Press } from '../ui/Press';
import { Range } from '../ui/Range';
import { DragSheet } from '../ui/Sheet';
import { T } from '../ui/T';

export type BFSectionId = 'price' | 'beds' | 'type' | 'more' | 'sort';

/** Home types a buyer can filter by (NRI and Senior are browse modes, not types). */
const BF_TYPES = () => PROPERTY_TYPES.filter(t => !['nri', 'senior'].includes(t.id));

export function FCheck({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Press onPress={() => { buzz(); onPress(); }} scaleTo={1} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={styles.check}>
      <View style={[styles.box, on ? styles.boxOn : styles.boxOff]}>{on && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}</View>
      <T s={14} style={styles.flex1}>{label}</T>
    </Press>
  );
}

export function FPill({ on, onPress, children }: { on: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Press onPress={() => { buzz(); onPress(); }} accessibilityState={{ selected: on }} style={[styles.pill, on ? styles.pillOn : styles.pillOff]}>
      <T s={13.5} w={700} c={on ? colors.brand700 : colors.ink900}>{children}</T>
    </Press>
  );
}

function Label({ children, mb = 12 }: { children: React.ReactNode; mb?: number }) {
  return <T s={13.5} w={700} style={{ marginBottom: mb }}>{children}</T>;
}

export function BFSection({ id, f, setF }: { id: BFSectionId; f: BuyFilters; setF: (f: BuyFilters) => void }) {
  const up = <K extends keyof BuyFilters>(k: K, v: BuyFilters[K]) => setF({ ...f, [k]: v });
  const tog = (k: 'types' | 'bhk' | 'amenities', v: string | number) => {
    const arr = (f[k] || []) as (string | number)[];
    setF({ ...f, [k]: arr.includes(v) ? arr.filter(y => y !== v) : [...arr, v] });
  };
  if (id === 'price') {
    return (
      <View>
        <Label>Maximum price · {f.budget[1] >= BF_MAX ? '₹ 10 Cr+' : formatINR(f.budget[1] * 1e5)}</Label>
        <Range min={10} max={BF_MAX} step={10} value={f.budget[1]} onChange={v => up('budget', [10, v])} accessibilityLabel="Maximum price" />
        <View style={styles.ends}><T s={12} c={colors.ink500}>₹10 L</T><T s={12} c={colors.ink500}>₹10 Cr</T></View>
      </View>
    );
  }
  if (id === 'beds') {
    return (
      <View>
        <Label>Bedrooms</Label>
        <View style={styles.wrap}>
          {([1, 2, 3, 4, '5+'] as (number | string)[]).map(b => <FPill key={b} on={f.bhk.includes(b)} onPress={() => tog('bhk', b)}>{b} BHK</FPill>)}
        </View>
      </View>
    );
  }
  if (id === 'type') {
    return (
      <View>
        <Label mb={4}>Home type</Label>
        <Grid cols={2} gap={12} rowGap={0}>
          {BF_TYPES().map(t => <FCheck key={t.id} on={f.types.includes(t.id)} onPress={() => tog('types', t.id)} label={`${t.label}${t.sub ? ' ' + t.sub : ''}`} />)}
        </Grid>
      </View>
    );
  }
  if (id === 'more') {
    return (
      <View>
        <Label mb={2}>Amenities</Label>
        {BF_AMENITIES.map(a => <FCheck key={a} on={(f.amenities || []).includes(a)} onPress={() => tog('amenities', a)} label={a} />)}
        <View style={styles.mt12}><Label mb={2}>Trust & access</Label></View>
        <FCheck on={!!f.verified} onPress={() => up('verified', !f.verified)} label="Verified listings only" />
        <FCheck on={!!f.senior} onPress={() => up('senior', !f.senior)} label="Senior-friendly homes" />
      </View>
    );
  }
  return (
    <View>
      <Label mb={8}>Sort by</Label>
      <View style={styles.wrap}>
        {BF_SORTS.map(([k, l]) => <FPill key={k} on={f.sort === k} onPress={() => up('sort', k)}>{l}</FPill>)}
      </View>
    </View>
  );
}

const SHEET_TITLE: Record<BFSectionId, string> = { price: 'Price', beds: 'Beds', type: 'Home type', more: 'More filters', sort: 'Sort by' };

/** Bottom sheet for one filter pill on the results page (mobile stand-in for the web popovers). */
export function BuyFilterSheet({ id, f, setF, count, onClose }: {
  id: BFSectionId; f: BuyFilters; setF: (f: BuyFilters) => void; count: number | null; onClose: () => void;
}) {
  const label = count == null ? 'Show homes' : `Show ${count} ${count === 1 ? 'home' : 'homes'}`;
  return (
    <DragSheet title={SHEET_TITLE[id]} onClose={onClose}>
      <ScrollView style={styles.sheetScroll} showsVerticalScrollIndicator={false}>
        <BFSection id={id} f={f} setF={setF} />
      </ScrollView>
      <Btn full style={styles.mt16} onPress={onClose}>{label}</Btn>
    </DragSheet>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  box: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.brand600, borderColor: colors.brand600 },
  boxOff: { borderColor: colors.ink400 },
  pill: { height: 40, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  pillOn: { borderColor: colors.brand600, backgroundColor: colors.brand50 },
  pillOff: { borderColor: colors.ink300 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  sheetScroll: { maxHeight: 420 },
});
