import React, { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Video, { ViewType } from 'react-native-video';

/** Bundled hero loops, the same files as the web app's public/img hero videos. */
export const HERO_VIDEOS = {
  organic: require('../../assets/videos/organic_hero.mp4'),
  buySell: require('../../assets/videos/hero.mp4'),
} as const;

/**
 * Muted, looping full-bleed background video for a hero (web `HeroVideo`: object-fit cover, centred).
 * The poster (the video's first frame) shows until the first frame renders, and stays if playback fails.
 * TEXTURE view: hero slides crossfade, and an Android SurfaceView ignores its parent's opacity.
 */
export function HeroVideo({ source, poster, playing }: { source: number; poster: ImageSourcePropType; playing: boolean }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={poster} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      {!failed && (
        <Video
          source={source}
          style={[StyleSheet.absoluteFill, !ready && styles.hidden]}
          resizeMode="cover"
          viewType={ViewType.TEXTURE}
          paused={!playing}
          muted
          repeat
          controls={false}
          disableFocus
          mixWithOthers="mix"
          ignoreSilentSwitch="obey"
          playInBackground={false}
          playWhenInactive={false}
          hideShutterView
          shutterColor="transparent"
          onReadyForDisplay={() => setReady(true)}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  hidden: { opacity: 0 },
});
