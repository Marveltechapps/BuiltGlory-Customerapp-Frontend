import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusHero } from '../../components/hero/StatusHero';
import { Icon } from '../../components/icons/Icon';
import { NriChoiceCard } from '../../components/journey/BuyPanels';
import { Grid } from '../../components/layout/Grid';
import { Screen } from '../../components/layout/Screen';
import { Btn } from '../../components/ui/Btn';
import { T } from '../../components/ui/T';
import type { NriChoice } from '../../config/buyContent';
import type { ScreenProps } from '../../navigation/types';
import { colors } from '../../theme';

/** B-11 Enquiry submitted (with the NRI choice when made). */
export function EnquirySuccessScreen({ go, ctx }: ScreenProps) {
  const p = ctx?.p;
  const nri: NriChoice | null = ctx?.nri || null;
  const steps = [
    'Advisor calls within 1 hour',
    nri ? 'Video tour and documents shared online' : 'Property details & documents shared',
    'Site visit unlocked for this property',
    ...(nri && nri.plan === 'maintain' ? ['After registration, keys handed to Builtglory for maintenance'] : []),
  ];
  return (
    <Screen fill>
      <View style={styles.body}>
        <StatusHero icon="check" tone="success" />
        <T display s={22} w={700} align="center">Enquiry submitted!</T>
        <T s={13} c={colors.ink500} lh={1.625} align="center" style={styles.sub}>
          Our advisor will call you within an hour. Track it anytime in My Enquiries.
        </T>
        {nri && <View style={styles.card}><NriChoiceCard nri={nri} compact /></View>}
        <View style={styles.next}>
          <T s={11} w={600} upper ls={0.05} c={colors.ink500}>What happens next</T>
          {steps.map(t => (
            <View key={t} style={styles.nextRow}>
              <Icon name="circle-check" size={15} color="#1A6FFF" />
              <T s={12.5} c={colors.ink700} style={styles.flex1}>{t}</T>
            </View>
          ))}
        </View>
        <Btn full style={styles.mt24} icon="inbox" onPress={() => go('myEnquiries')}>View My Enquiries</Btn>
        <Grid cols={2} gap={8} style={styles.mt8}>
          <Btn variant="outline" size="sm" full onPress={() => go('propertyDetail', p ? { p } : undefined)}>View Property</Btn>
          <Btn variant="outline" size="sm" full icon="calendar" onPress={() => go('visitCalendar', p ? { p } : undefined)}>Schedule a Visit</Btn>
        </Grid>
        {nri && <Btn variant="ghost" size="sm" full icon="video" style={styles.mt8} onPress={() => go('nriVideoCall', { p, isNRI: true })}>Schedule an NRI video tour</Btn>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 16, alignItems: 'center' },
  sub: { marginTop: 8, maxWidth: 260 },
  card: { marginTop: 20, alignSelf: 'stretch' },
  mt8: { marginTop: 8, alignSelf: 'stretch' },
  mt24: { marginTop: 24 },
  next: { marginTop: 16, padding: 16, backgroundColor: colors.ink50, borderRadius: 8, alignSelf: 'stretch', gap: 8 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
