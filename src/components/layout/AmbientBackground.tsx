import React from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Screen backdrop. Web parity: plain white behind every light screen
 * (the design dropped the per-flow tint and drifting colour blobs).
 */
export function AmbientBackground() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.root]} />;
}

const styles = StyleSheet.create({
  root: { backgroundColor: '#FFFFFF' },
});
