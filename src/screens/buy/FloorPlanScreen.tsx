import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../../components/icons/Icon';
import { Screen, TopBar } from '../../components/layout/Screen';
import { T } from '../../components/ui/T';
import type { ScreenProps } from '../../navigation/types';
import { colors, ring } from '../../theme';
import { openUrl } from '../../utils/links';
import { useResolvedProperty } from '../../utils/useResolvedProperty';

/** B-04a Floor plan viewer: the listing's own floor plan from the Master Sheet (web FloorPlanView). */
export function FloorPlanScreen({ back, ctx }: ScreenProps) {
  const { property: p, loading } = useResolvedProperty(ctx);
  const url = p?.floorPlanUrl;
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  return (
    <Screen dark>
      <TopBar onBack={back} title="Floor Plan" sub={p?.title} dark right={url ? (
        <Pressable onPress={() => { void openUrl(url); }} style={styles.dl} accessibilityLabel="Open floor plan file"><Icon name="download" size={16} color="white" /></Pressable>
      ) : undefined} />
      <View style={styles.planWrap}>
        <View style={styles.plan}>
          {loading ? (
            <View style={styles.center}><ActivityIndicator color={colors.white} /></View>
          ) : url && !failed ? (
            <ScrollView maximumZoomScale={3} minimumZoomScale={1} centerContent contentContainerStyle={styles.fill}>
              <Image
                source={{ uri: url }}
                resizeMode="contain"
                style={[styles.fill, { transform: [{ scale: zoom }] }]}
                onLoad={() => setReady(true)}
                onError={() => setFailed(true)}
                accessibilityLabel={`Floor plan of ${p?.title || 'the property'}`}
              />
              {!ready && <View style={[StyleSheet.absoluteFill, styles.center]}><ActivityIndicator color={colors.brand600} /></View>}
            </ScrollView>
          ) : (
            <View style={[styles.center, styles.pad24]}>
              <Icon name="layout-grid" size={28} color="#5B7B9E" />
              <T s={13} c="#1B3A5C" align="center" style={styles.mt8}>
                {url ? 'The floor plan could not be loaded.' : 'The floor plan for this listing has not been shared yet.'}
              </T>
              {url ? <Pressable onPress={() => { void openUrl(url); }} style={styles.mt8}><T s={13} w={700} c={colors.brand600}>Open in browser</T></Pressable> : null}
            </View>
          )}
        </View>
      </View>
      {url && !failed ? (
        <View style={styles.zoomRow}>
          <Pressable onPress={() => setZoom(z => Math.max(1, z - 0.25))} style={styles.zoomBtn} accessibilityLabel="Zoom out"><Icon name="zoom-out" size={18} color="white" /></Pressable>
          <T s={12} c="rgba(255,255,255,0.7)" align="center" style={styles.zoomLabel}>{Math.round(zoom * 100)}%</T>
          <Pressable onPress={() => setZoom(z => Math.min(3, z + 0.25))} style={styles.zoomBtn} accessibilityLabel="Zoom in"><Icon name="zoom-in" size={18} color="white" /></Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mt8: { marginTop: 8 },
  pad24: { padding: 24 },
  fill: { width: '100%', height: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dl: { width: 36, height: 36, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  planWrap: { paddingHorizontal: 16 },
  plan: { width: '100%', height: 420, borderRadius: 14, overflow: 'hidden', backgroundColor: '#EEF3FA', boxShadow: ring('#C3D2E4') },
  zoomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 16 },
  zoomBtn: { width: 40, height: 40, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  zoomLabel: { width: 48 },
});
