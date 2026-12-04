import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { colors } from '../../theme';

const THUMB = 22;

/** Single-thumb range slider (the design's `<input type="range">` with a brand accent). */
export function Range({ min, max, step, value, onChange, accessibilityLabel }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void; accessibilityLabel?: string;
}) {
  const [w, setW] = useState(0);
  const pct = (v: number) => (v - min) / (max - min);
  const state = useRef({ value, w, onChange, start: 0 });
  state.current.value = value;
  state.current.w = w;
  state.current.onChange = onChange;

  const toValue = (x: number) => {
    const travel = Math.max(1, state.current.w - THUMB);
    const raw = min + ((x - THUMB / 2) / travel) * (max - min);
    return Math.min(max, Math.max(min, Math.round(raw / step) * step));
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      // Tap anywhere on the track jumps the thumb there.
      const x = e.nativeEvent.locationX;
      state.current.start = x;
      const v = toValue(x);
      if (v !== state.current.value) state.current.onChange(v);
    },
    onPanResponderMove: (_, g) => {
      const v = toValue(state.current.start + g.dx);
      if (v !== state.current.value) state.current.onChange(v);
    },
  })).current;

  const left = pct(value) * (w - THUMB);
  return (
    <View
      {...pan.panHandlers}
      style={styles.wrap}
      onLayout={e => setW(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}>
      <View pointerEvents="none" style={styles.track} />
      {w > 0 && (
        <>
          <View pointerEvents="none" style={[styles.fill, { width: left + THUMB / 2 }]} />
          <View pointerEvents="none" style={[styles.thumb, { left }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 32, justifyContent: 'center' },
  track: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 9999, backgroundColor: colors.ink200 },
  fill: { position: 'absolute', left: 0, height: 6, borderRadius: 9999, backgroundColor: colors.brand600 },
  thumb: { position: 'absolute', top: 5, width: THUMB, height: THUMB, borderRadius: 9999, backgroundColor: colors.brand600, borderWidth: 3, borderColor: colors.white, boxShadow: '0 1px 4px rgba(15,23,42,0.35)' },
});
