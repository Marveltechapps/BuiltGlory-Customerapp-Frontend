import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { PROPERTY_TYPES } from '../config/sampleData';
import type { PropertyType } from '../types/property';
import { colors } from '../theme';
import { catPhoto } from '../utils/photos';
import { Icon } from './icons/Icon';
import { Grid } from './layout/Grid';
import { buzz, Press } from './ui/Press';
import { T } from './ui/T';

/** Category tile (web parity): photo with the name over a dark fade; a check ring when active. */
export function CatTile({ t, onPress, active, style }: { t: PropertyType; onPress?: () => void; active?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Press
      onPress={() => { buzz(); onPress?.(); }}
      accessibilityLabel={`${t.label}${t.sub ? ' ' + t.sub : ''}`}
      accessibilityState={{ selected: !!active }}
      style={[styles.tile, active && styles.active, style]}>
      <Image source={catPhoto(t.id)} resizeMode="cover" style={[StyleSheet.absoluteFill, styles.img]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fade]} />
      {active && <View style={styles.check}><Icon name="check" size={14} color="#fff" strokeWidth={3} /></View>}
      <View pointerEvents="none" style={styles.label}>
        <T s={14} w={800} c={colors.white} lh={1.25} style={styles.shadow}>{t.label}</T>
        {t.sub ? <T s={11.5} w={600} c="rgba(255,255,255,0.9)" lh={1.25}>{t.sub}</T> : null}
      </View>
    </Press>
  );
}

/** Property types as 2-column photo tiles: all 14 on B-01 Buy; SL-03 Sell leaves some out with `exclude`. */
export function PropertyTypeGrid({ onSelect, active, exclude = [] }: { onSelect: (id: string) => void; active?: string | null; exclude?: string[] }) {
  return (
    <View style={styles.wrap}>
      <Grid cols={2} gap={10}>
        {PROPERTY_TYPES.filter(t => !exclude.includes(t.id)).map(t => <CatTile key={t.id} t={t} active={active === t.id} onPress={() => onSelect(t.id)} />)}
      </Grid>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16 },
  tile: { aspectRatio: 4 / 3, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.ink200 },
  active: { borderWidth: 3, borderColor: colors.brand600 },
  // Bundled images default to their natural size; stretch to the tile so `cover` crops from the centre.
  img: { width: '100%', height: '100%' },
  fade: { experimental_backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.8) 100%)' },
  check: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 9999, backgroundColor: colors.brand600, alignItems: 'center', justifyContent: 'center' },
  label: { position: 'absolute', left: 10, right: 10, bottom: 8 },
  shadow: { textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
});
