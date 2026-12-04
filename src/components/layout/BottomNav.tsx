import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, ease, ring } from '../../theme';
import type { TabId } from '../../navigation/types';
import { Icon } from '../icons/Icon';
import { T } from '../ui/T';

const ITEMS: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'buy', label: 'Buy', icon: 'search' },
  { id: 'sell', label: 'Sell', icon: 'tag' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

export const NAV_HEIGHT = 64;

function NavIcon({ name, on }: { name: string; on: boolean }) {
  const t = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: on ? 1 : 0, duration: 220, easing: ease.navPop, useNativeDriver: true }).start();
  }, [on, t]);
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
  return (
    <View style={styles.iconWrap}>
      <Animated.View style={[styles.circle, { opacity: t, transform: [{ scale }] }]} />
      <Icon name={name} size={22} color={on ? colors.brand700 : colors.ink500} strokeWidth={on ? 2.4 : 1.8} fill={on ? 'rgba(18,89,212,0.16)' : 'none'} />
    </View>
  );
}

/** Four-tab bottom navigation with a sliding highlight pill. */
export function BottomNav({ active, onNav, legacy }: {
  active?: TabId; onNav: (tab: TabId) => void;
  /** Inside a <Screen>: the design rounds bottom bars there with 22px top corners. */
  legacy?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, legacy && styles.legacy, { height: NAV_HEIGHT + insets.bottom, paddingBottom: insets.bottom }]}>
      <View style={styles.inner}>
        {ITEMS.map(it => {
          const on = active === it.id;
          return (
            <Pressable key={it.id} onPress={() => onNav(it.id)} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label}>
              <NavIcon name={it.icon} on={on} />
              <T s={10.5} w={on ? 700 : 500} c={on ? colors.brand700 : colors.ink500} lh={1}>{it.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)',
    boxShadow: '0 -6px 24px -10px rgba(15,23,42,0.18)',
  },
  legacy: { borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  inner: { height: NAV_HEIGHT, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconWrap: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand50, boxShadow: ring(colors.brand100) },
});
