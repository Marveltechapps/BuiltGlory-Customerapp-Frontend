import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { mapProperties } from '../../api/mappers';
import { Icon } from '../../components/icons/Icon';
import { BFSection } from '../../components/journey/BuyFilterParts';
import { DockBar } from '../../components/layout/AppScreen';
import { Screen, TopBar } from '../../components/layout/Screen';
import { Btn } from '../../components/ui/Btn';
import { buzz, Press } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import { Toast } from '../../components/ui/Toast';
import { PROPERTY_TYPES } from '../../config/sampleData';
import { BF_DEFAULT, bfCount, getBF, isSeniorFriendly, setBF, type BuyFilters } from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import * as properties from '../../services/properties.service';
import { colors } from '../../theme';
import { filtersFromBuyFilters } from '../../utils/propertyListParams';
import { writeJson } from '../../utils/storage';

/** B-02 Filters: every section on one screen (web parity). */
export function FilterScreen({ go, back, ctx, guest }: ScreenProps) {
  const [f, setF] = useState<BuyFilters>(() => {
    const BF = getBF();
    const t: string | undefined = ctx?.type;
    if (t === 'senior') return { ...BF, senior: true };
    if (t && t !== 'all' && !BF.types.length && PROPERTY_TYPES.some(x => x.id === t)) return { ...BF, types: [t] };
    return BF;
  });
  const [count, setCount] = useState<number | null>(null);
  const [counting, setCounting] = useState(false);
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  const filterKey = JSON.stringify(f);
  useEffect(() => {
    const ac = new AbortController();
    setCounting(true);
    const t = setTimeout(() => {
      // Senior-friendly is derived on the device (no API field), so count it from the fetched page.
      properties
        .listProperties({ ...filtersFromBuyFilters(f), page: 1, limit: 100 }, ac.signal)
        .then(res => {
          if (ac.signal.aborted) return;
          const forSale = mapProperties(res.items).filter(p => p.badge === 'For Sale');
          setCount(f.senior ? forSale.filter(isSeniorFriendly).length : forSale.length);
        })
        .catch(() => {
          if (!ac.signal.aborted) setCount(null);
        })
        .finally(() => {
          if (!ac.signal.aborted) setCounting(false);
        });
    }, 280);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filterKey serializes f
  }, [filterKey]);

  const apply = () => {
    setBF(f);
    buzz();
    if (ctx?.fromList) back();
    else go('buyList', { type: 'all', fromFilter: true });
  };
  const saveSearch = () => {
    if (guest) { setToast('Sign in to save searches'); return; }
    void writeJson('bg.savedSearch', f);
    setToast('Search saved on this device');
  };
  const countLabel = counting ? 'Counting…' : count === null ? 'Show homes' : count === 0 ? 'No matches' : `Show ${count} ${count === 1 ? 'home' : 'homes'}`;

  return (
    <Screen
      footer={
        <>
          <DockBar legacy>
            <Btn variant="outline" icon="bell" full onPress={saveSearch}>Save search</Btn>
            <Btn full onPress={apply} disabled={count === 0}>{countLabel}</Btn>
          </DockBar>
          <Toast message={toast} />
        </>
      }>
      <TopBar onBack={back} title="Filters" right={
        bfCount(f) > 0 ? <Press onPress={() => { setF({ ...BF_DEFAULT }); buzz(); }} style={styles.reset}><T s={14} w={700} c={colors.brand700}>Clear filters</T></Press> : null
      } />
      <View style={styles.body}>
        <View>
          <T s={13.5} w={700} style={styles.mb8}>Locality or project</T>
          <View style={styles.search}>
            <TextInput
              value={f.location}
              onChangeText={v => setF({ ...f, location: v })}
              placeholder="Locality or project"
              placeholderTextColor={colors.ink500}
              accessibilityLabel="Locality or project"
              style={styles.input}
            />
            {f.location ? (
              <Press onPress={() => setF({ ...f, location: '' })} accessibilityLabel="Clear search" style={styles.clearX}><Icon name="x" size={15} color="#334155" /></Press>
            ) : <Icon name="search" size={17} color="#334155" />}
          </View>
        </View>
        {(['price', 'beds', 'type', 'more', 'sort'] as const).map(id => <BFSection key={id} id={id} f={f} setF={setF} />)}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reset: { paddingHorizontal: 8 },
  body: { paddingHorizontal: 16, paddingBottom: 160, gap: 24 },
  mb8: { marginBottom: 8 },
  search: { height: 48, paddingLeft: 14, paddingRight: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.ink300, flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, paddingVertical: 0, fontFamily: 'Inter-Regular', fontSize: 14, color: colors.ink900 },
  clearX: { width: 32, height: 32, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
});
