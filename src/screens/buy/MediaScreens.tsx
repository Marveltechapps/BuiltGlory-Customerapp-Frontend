import React, { useEffect, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, View } from 'react-native';
import Video, { ViewType } from 'react-native-video';
import { Icon } from '../../components/icons/Icon';
import { Grid } from '../../components/layout/Grid';
import { Screen, TopBar } from '../../components/layout/Screen';
import { PhotoPlaceholder } from '../../components/PhotoPlaceholder';
import { Badge } from '../../components/ui/Badge';
import { Btn } from '../../components/ui/Btn';
import { T } from '../../components/ui/T';
import type { ScreenProps } from '../../navigation/types';
import { satelliteTiles } from '../../components/MapCanvas';
import { colors, ring } from '../../theme';
import { openUrl } from '../../utils/links';
import { useResolvedProperty } from '../../utils/useResolvedProperty';

/** A file the native player can stream (mp4, mov, m4v, HLS); anything else (YouTube, Vimeo, pages) opens outside the app. */
const PLAYABLE = /\.(mp4|m4v|mov|webm|m3u8)(\?|#|$)/i;

/** B-07 360° virtual tour: the listing's Master Sheet tour link (web shows it in an iframe; the app opens it full screen). */
export function VRTourScreen({ back, ctx }: ScreenProps) {
  const { property: p } = useResolvedProperty(ctx);
  const url = p?.tour3dUrl;
  return (
    <Screen dark>
      <TopBar onBack={back} title="360° Virtual Tour" dark />
      <View style={styles.px4}>
        <View style={styles.vr}>
          <PhotoPlaceholder tag={'vr-' + (p?.id || '')} src={p?.images?.[0]} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
          <View style={[StyleSheet.absoluteFill, styles.center, styles.pad24]}>
            <View style={styles.ring80}><View style={styles.ring48}><Icon name="rotate-3d" size={24} color="white" /></View></View>
            <T s={15} w={700} c={colors.white} align="center" style={styles.mt16}>{p?.title || 'Virtual tour'}</T>
            <T s={12.5} c="rgba(255,255,255,0.8)" align="center" style={styles.mt4}>
              {url ? 'Walk through every room in 360°. The tour opens full screen.' : 'A virtual tour has not been added for this property yet.'}
            </T>
          </View>
          <View style={styles.vrTop}>{url ? <Badge color="brand">360° TOUR</Badge> : null}</View>
        </View>
        {url ? (
          <Btn full icon="play" style={styles.mt16} onPress={() => { void openUrl(url); }}>Start virtual tour</Btn>
        ) : null}
      </View>
    </Screen>
  );
}

/** B-08 Aerial view (web AerialView): the drone / property video, else the drone photo, else satellite imagery at the listing coordinate. */
export function AerialScreen({ back, ctx }: ScreenProps) {
  const { property: p } = useResolvedProperty(ctx);
  const videoUrl = p?.droneVideoUrl || p?.videoUrl;
  const playable = !!videoUrl && PLAYABLE.test(videoUrl);
  const imageUrl = p?.droneImageUrl;
  const latitude = p?.latitude;
  const longitude = p?.longitude;
  const tiles = typeof latitude === 'number' && typeof longitude === 'number' ? satelliteTiles(latitude, longitude, 16) : [];
  const hasTiles = tiles.length === 4;
  const [playing, setPlaying] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => { setVideoFailed(false); }, [videoUrl]);
  const showVideo = playable && !videoFailed;
  const tools: [string, string, () => void][] = [
    ['zoom-in', zoom ? 'Zoom out' : 'Zoom', () => setZoom(z => !z)],
    ...(videoUrl && !showVideo ? [['arrow-up-right', 'Open video', () => { void openUrl(videoUrl); }] as [string, string, () => void]] : []),
    ['share-2', 'Share', () => {
      const where = hasTiles ? `https://maps.google.com/?q=${latitude},${longitude}` : '';
      void Share.share({ message: [p?.title || 'Property', videoUrl || imageUrl || where].filter(Boolean).join(' — ') });
    }],
  ];
  return (
    <Screen dark>
      <TopBar onBack={back} title="Aerial View" dark />
      <View style={styles.px4}>
        <View style={styles.aerial}>
          {showVideo ? (
            <>
              <Video
                source={{ uri: videoUrl }}
                style={[StyleSheet.absoluteFill, zoom && styles.zoomed]}
                resizeMode="cover"
                viewType={ViewType.TEXTURE}
                paused={!playing}
                repeat
                muted
                disableFocus
                playInBackground={false}
                onError={() => setVideoFailed(true)}
              />
              <Pressable onPress={() => setPlaying(v => !v)} style={[StyleSheet.absoluteFill, styles.center]} accessibilityLabel={playing ? 'Pause' : 'Play'}>
                {!playing && <View style={styles.playCircle}><Icon name="play" size={22} color="white" /></View>}
              </Pressable>
            </>
          ) : imageUrl ? (
            <Image source={{ uri: imageUrl }} style={[StyleSheet.absoluteFill, zoom && styles.zoomed]} resizeMode="cover" accessibilityLabel={`Aerial photo of ${p?.title || 'the property'}`} />
          ) : hasTiles ? (
            <>
              <View style={[StyleSheet.absoluteFill, styles.tiles, zoom && styles.zoomed]}>
                {[0, 1].map(r => (
                  <View key={r} style={styles.tileRow}>
                    {tiles.slice(r * 2, r * 2 + 2).map(uri => (
                      <Image key={uri} source={{ uri }} style={styles.tile} resizeMode="cover" />
                    ))}
                  </View>
                ))}
              </View>
              <View style={styles.target} pointerEvents="none">
                <View style={styles.targetLabel}><T s={9} w={700} c={colors.amber300}>PROPERTY</T></View>
              </View>
            </>
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.center, styles.pad24]}>
              <T s={13} c="rgba(255,255,255,0.8)" align="center">Aerial media has not been added for this property yet.</T>
            </View>
          )}
          {(showVideo || imageUrl || hasTiles) && (
            <View style={styles.aerialBadges} pointerEvents="none">
              <Badge color={showVideo ? 'rose' : 'brand'}>{showVideo ? 'VIDEO' : imageUrl ? 'DRONE PHOTO' : 'SATELLITE'}</Badge>
            </View>
          )}
        </View>
        {videoUrl && !showVideo ? (
          <T s={12} c="rgba(255,255,255,0.7)" style={styles.mt12}>This property's video is hosted online. Tap "Open video" to watch it.</T>
        ) : null}
        <Grid cols={tools.length} gap={8} style={styles.mt16}>
          {tools.map(([ic, l, fn]) => (
            <Pressable key={l} onPress={fn} style={styles.tool} accessibilityRole="button">
              <Icon name={ic} size={18} color="white" style={styles.mb4} />
              <T s={10.5} c="#FFFFFF">{l}</T>
            </Pressable>
          ))}
        </Grid>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  px4: { paddingHorizontal: 16 },
  pad24: { padding: 24 },
  mb4: { marginBottom: 4 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  center: { alignItems: 'center', justifyContent: 'center' },
  vr: { aspectRatio: 4 / 5, borderRadius: 14, overflow: 'hidden' },
  dim: { backgroundColor: 'rgba(0,0,0,0.45)' },
  ring80: { width: 80, height: 80, borderRadius: 9999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center' },
  ring48: { width: 48, height: 48, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  vrTop: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', alignItems: 'center' },
  aerial: { aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden', backgroundColor: '#12212b' },
  zoomed: { transform: [{ scale: 1.5 }] },
  tiles: { backgroundColor: '#12212b' },
  tileRow: { flex: 1, flexDirection: 'row' },
  tile: { flex: 1, height: '100%' },
  target: { position: 'absolute', left: '50%', top: '50%', width: 56, height: 56, marginLeft: -28, marginTop: -28, borderRadius: 8, boxShadow: ring(colors.amber300, 2) },
  targetLabel: { position: 'absolute', top: -24, left: -40, right: -40, alignItems: 'center' },
  aerialBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 8 },
  playCircle: { width: 56, height: 56, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  tool: { padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center' },
});
