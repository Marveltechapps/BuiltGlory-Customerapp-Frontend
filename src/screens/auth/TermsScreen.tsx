import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../../components/icons/Icon';
import { Screen, TopBar } from '../../components/layout/Screen';
import { SolidBtn } from '../../components/ui/SolidBtn';
import { useNav } from '../../context/NavigationContext';
import { T } from '../../components/ui/T';
import type { ScreenProps } from '../../navigation/types';
import { resolveLegal } from '../../content/legalDocuments';
import * as content from '../../services/content.service';
import { colors } from '../../theme';
import { errorMessage } from '../../utils/errorMessage';

const SIGNUP_SLUGS = ['terms-of-service', 'privacy-policy'];

type Block = { kind: 'h' | 'p'; text: string };

function blocksFrom(body: string, heading?: string): Block[] {
  const blocks: Block[] = heading ? [{ kind: 'h', text: heading }] : [];
  for (const raw of body.split(/\n{2,}/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const lines = chunk.split(/\n/);
    const title = lines[0].match(/^#{1,3}\s+(.*)$/);
    if (title && lines.length === 1) {
      blocks.push({ kind: 'h', text: title[1] });
      continue;
    }
    blocks.push({
      kind: 'p',
      text: lines.map(line => line.replace(/^#{1,3}\s+/, '').replace(/^[-•*]\s+/, '• ')).join('\n'),
    });
  }
  return blocks;
}

function wantedSlugs(screenKey: string, slug: string) {
  if (slug) return [slug];
  if (screenKey === 'terms') return SIGNUP_SLUGS;
  return ['terms-of-service'];
}

function docsToBlocks(slugs: string[], items: Array<{ slug?: string; title?: string; body?: string }> = []) {
  const docs = slugs
    .map(slug => resolveLegal(slug, items.find(item => item.slug === slug)))
    .filter((doc): doc is NonNullable<typeof doc> => Boolean(doc?.body));
  return {
    title: docs.length === 1 ? docs[0].title : docs.length > 1 ? 'Terms & Privacy' : '',
    blocks: docs.flatMap(doc => docs.length > 1 ? blocksFrom(doc.body, doc.title) : blocksFrom(doc.body)),
  };
}
export function TermsScreen({ onNext, back, params }: ScreenProps) {
  const { key } = useNav();
  const requested = typeof params?.slug === 'string' ? params.slug.trim() : '';
  const barTitle = key === 'terms' ? 'Terms & Privacy' : requested === 'privacy-policy' ? 'Privacy Policy' : 'Terms of Use';
  const [t1, setT1] = useState(false);
  const [t2, setT2] = useState(false);
  const [t3, setT3] = useState(false);
  const reading = key !== 'terms';
  const initial = docsToBlocks(wantedSlugs(key, requested));
  const [blocks, setBlocks] = useState<Block[]>(initial.blocks);
  const [title, setTitle] = useState(initial.title || barTitle);
  const [err, setErr] = useState('');
  const checks: [boolean, (v: boolean) => void, string][] = [
    [t1, setT1, 'I have read and accept the Terms of Use'],
    [t2, setT2, 'I accept the Privacy Policy and data use'],
    [t3, setT3, 'I consent to receive updates by SMS / Email'],
  ];

  useEffect(() => {
    let cancelled = false;
    content.listContent({ section: 'legal', limit: 20 })
      .then(res => {
        if (cancelled) return;
        const next = docsToBlocks(wantedSlugs(key, requested), res.items || []);
        if (next.blocks.length) {
          setTitle(next.title);
          setBlocks(next.blocks);
          setErr('');
        }
      })
      .catch(e => {
        if (cancelled) return;
        const next = docsToBlocks(wantedSlugs(key, requested));
        if (next.blocks.length) {
          setTitle(next.title);
          setBlocks(next.blocks);
          setErr('');
        } else {
          setErr(errorMessage(e));
        }
      })
    return () => { cancelled = true; };
  }, [key, requested]);

  const documentBody = (
    <>
      {title !== barTitle ? <T s={12.5} w={600} lh={1.625} style={styles.mb8}>{title}</T> : null}
      {err ? <T s={12} c={colors.rose600}>{err}</T> : null}
      {!blocks.length && !err ? (
        <T s={12.5} c={colors.ink500} lh={1.625}>Legal content is not available yet. Please try again later or contact support.</T>
      ) : null}
      {blocks.map((block, i) => (
        block.kind === 'h'
          ? <T key={i} s={14} w={700} c={colors.ink900} lh={1.4} style={i ? styles.mt16 : null}>{block.text}</T>
          : <T key={i} s={12.5} c={colors.ink700} lh={1.625} style={i ? styles.mt8 : null}>{block.text}</T>
      ))}
    </>
  );

  return (
    <Screen>
      <TopBar onBack={back} title={barTitle} />
      <View style={styles.px6}>
        {reading ? (
          <View style={styles.readBox}>
            {documentBody}
          </View>
        ) : (
          <ScrollView style={styles.box} contentContainerStyle={styles.boxContent} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {documentBody}
          </ScrollView>
        )}
        {reading ? null : (
          <>
            <View style={styles.checks}>
              {checks.map(([val, setVal, txt], idx) => (
                <Pressable key={idx} onPress={() => setVal(!val)} style={styles.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked: val }}>
                  <View style={[styles.box20, val ? styles.boxOn : styles.boxOff]}>
                    {val && <Icon name="check" size={12} color="white" strokeWidth={3} />}
                  </View>
                  <T s={13} c={colors.ink700} style={styles.flex1}>{txt}</T>
                </Pressable>
              ))}
            </View>
            <SolidBtn onPress={onNext} disabled={!(t1 && t2)} style={styles.mt24}>Accept & Continue</SolidBtn>
            <T s={11} c={colors.ink500} align="center" style={styles.mt12}>You must accept Terms and Privacy Policy to proceed.</T>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  px6: { paddingHorizontal: 24 },
  flex1: { flex: 1 },
  mb8: { marginBottom: 8 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt24: { marginTop: 24 },
  mt16: { marginTop: 16 },
  box: { height: 208, backgroundColor: colors.ink50, borderWidth: 1, borderColor: colors.ink200, borderRadius: 14 },
  readBox: { paddingBottom: 28 },
  boxContent: { padding: 16 },
  checks: { marginTop: 20, gap: 12 },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  box20: { marginTop: 2, width: 20, height: 20, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.brand600, borderColor: colors.brand600 },
  boxOff: { borderColor: colors.ink300, backgroundColor: colors.white },
});
