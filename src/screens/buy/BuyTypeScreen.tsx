import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen, TopBar } from '../../components/layout/Screen';
import { PropertyTypeGrid } from '../../components/PropertyTypeGrid';
import { T } from '../../components/ui/T';
import { BF_DEFAULT, openBuyType, setBF, useNriMode } from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import { colors } from '../../theme';

/** B-01 Property type selection: photo category tiles. */
export function BuyTypeScreen({ go, back }: ScreenProps) {
  const nri = useNriMode();
  return (
    <Screen>
      <TopBar onBack={back} title="What are you looking to buy?" />
      <View style={styles.intro}>
        <T s={13.5} c={colors.ink700}>
          Select a property type to get started, or{' '}
          <T w={700} c={colors.brand700} style={styles.link} onPress={() => { setBF({ ...BF_DEFAULT }); go('buyList', { type: 'all' }); }} accessibilityRole="link">see all homes</T>.
        </T>
      </View>
      <PropertyTypeGrid onSelect={type => openBuyType(go, type)} active={nri ? 'nri' : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingHorizontal: 16, marginTop: -4, marginBottom: 16 },
  link: { textDecorationLine: 'underline' },
});
