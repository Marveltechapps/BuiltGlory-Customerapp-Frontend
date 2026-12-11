import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../theme';
import { ORGANIC_HERO } from '../utils/photos';
import { T } from './ui/T';

// Shared pieces of the Organic look (OR-01 and the Home organic banner slide), from screens-organic.jsx.

/** Organic palette. */
export const OG = { deep: '#14532D', mid: '#166534', leaf: '#15803D', mint: '#DCFCE7', soft: '#F0FDF4', cream: '#FAF8F1', sand: '#EFE9D8' } as const;

/** Headline and paragraph shared by the Home organic slide and the OR-01 hero (web design, 7 Dec). `compact` keeps only a smaller headline. */
export function OrganicPitch({ compact }: { compact?: boolean }) {
  return (
    <>
      <T display s={compact ? 23 : 28} w={800} c={colors.white} lh={1.18} ls={-0.025} style={[compact ? styles.pitchTitleCompact : styles.pitchTitle, styles.shadowLg]} accessibilityRole="header">
        Choose Organic Home.{'\n'}Happy & Healthy Living.{'\n'}<T c="#BBF7D0">Physical Wellness & Mind Wellness.</T>
      </T>
      {!compact && (
        <T s={14} w={500} lh={1.6} c={colors.white} style={[styles.pitchBody, styles.shadowSm]}>
          Today's world is increasingly surrounded by chemicals, toxins, and artificial products, affecting our physical and mental well-being. It's time for a change. <T w={700} c={OG.deep} style={styles.mark}>We Builtglory bring all homes into organic living</T>, creating a healthier environment for every family.
        </T>
      )}
    </>
  );
}

/** Leaf silhouette with a light midrib. */
export function LeafShape({ size, color, opacity = 1, flip, style }: { size: number; color: string; opacity?: number; flip?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ width: size, height: size, opacity }, flip && styles.flipX, style]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Path d="M6 58C6 28 28 6 58 6c0 30-22 52-52 52Z" fill={color} />
        <Path d="M8 56 42 22" stroke="rgba(255,255,255,0.55)" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/** Leaf that drifts up 12px and tilts 8° and back (ogLeaf), on its own period and delay. */
export function FloatingLeaf({ size, color, period, delay, style }: { size: number; color: string; period: number; delay: number; style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const half = (to: number) => Animated.timing(t, { toValue: to, duration: (period * 1000) / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([half(1), half(0)]));
    const start = setTimeout(() => loop.start(), delay * 1000);
    return () => { clearTimeout(start); loop.stop(); };
  }, [t, period, delay]);
  const transform = [
    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
    { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '8deg'] }) },
  ];
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, style, { transform }]}>
      <LeafShape size={size} color={color} opacity={0.5} />
    </Animated.View>
  );
}

/**
 * Full-bleed photo cropped like CSS `object-fit: cover; object-position: 80% 50%`, with the slow
 * 22s zoom-and-drift (bgZoom / ogZoom) while `animate` is on.
 */
export function ZoomPhoto({ source = ORGANIC_HERO, animate, from = 1.04, to = 1.16 }: { source?: ImageSourcePropType; animate: boolean; from?: number; to?: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!animate) { t.setValue(0); return; }
    const leg = (v: number) => Animated.timing(t, { toValue: v, duration: 22000, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([leg(1), leg(0)]));
    loop.start();
    return () => loop.stop();
  }, [animate, t]);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };
  const src = Image.resolveAssetSource(source);
  const ratio = src?.width && src?.height ? src.width / src.height : 16 / 9;
  // cover: fill the box, then place the overflow at 80% across / 50% down
  const imgW = Math.max(box.w, box.h * ratio);
  const imgH = Math.max(box.h, box.w / ratio);
  const transform = [
    { scale: t.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
    { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, -0.02 * box.w] }) },
    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -0.02 * box.h] }) },
  ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]} onLayout={onLayout}>
      {box.w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.origin, { transform }]}>
          <Image source={source} resizeMode="cover" accessibilityIgnoresInvertColors
            style={[styles.abs, { width: imgW, height: imgH, left: (box.w - imgW) * 0.8, top: (box.h - imgH) * 0.5 }]} />
        </Animated.View>
      )}
    </View>
  );
}

/** Live dot with an expanding ring (ogPulse). */
export function PulseDot({ animate }: { animate: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!animate) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    loop.start();
    return () => { loop.stop(); t.setValue(0); };
  }, [animate, t]);
  return (
    <View style={styles.dot}>
      {animate && (
        <Animated.View style={[styles.dotRing, {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }],
        }]} />
      )}
      <View style={styles.dotCore} />
    </View>
  );
}

const styles = StyleSheet.create({
  pitchTitle: { marginTop: 14 },
  pitchTitleCompact: { marginTop: 10 },
  pitchBody: { marginTop: 14 },
  shadowLg: { textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12 },
  shadowSm: { textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 },
  mark: { backgroundColor: '#FDE68A', textShadowColor: 'transparent', textShadowRadius: 0 },
  abs: { position: 'absolute' },
  flipX: { transform: [{ scaleX: -1 }] },
  clip: { overflow: 'hidden' },
  origin: { transformOrigin: '80% 60%' },
  dot: { width: 10, height: 10 },
  dotRing: { ...StyleSheet.absoluteFillObject, borderRadius: 9999, backgroundColor: '#00D492' },
  dotCore: { width: 10, height: 10, borderRadius: 9999, backgroundColor: '#00BC7D' },
});
