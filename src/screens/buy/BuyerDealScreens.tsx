import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { StatusHero } from '../../components/hero/StatusHero';
import { Icon } from '../../components/icons/Icon';
import { JourneyLock, PropMini } from '../../components/journey/JourneyParts';
import { DockBar } from '../../components/layout/AppScreen';
import { Card } from '../../components/layout/Groups';
import { BottomBar, Screen, TopBar } from '../../components/layout/Screen';
import { Btn } from '../../components/ui/Btn';
import { Field, Input } from '../../components/ui/Field';
import { Grid } from '../../components/layout/Grid';
import { FadeIn } from '../../components/ui/Motion';
import { buzz } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import { useAuth } from '../../context/AuthContext';
import { useBuyerDealDetail, useBuyerDealSync } from '../../context/buyerDealSync';
import { TOKEN_AMOUNT, buyStage, jActiveBuyPid, jAdvanceBuy, jFind, jUpsertBuy, useJ } from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import * as deals from '../../services/deals.service';
import type { BuyerDealOffer } from '../../services/deals.service';
import * as documents from '../../services/documents.service';
import { submitKyc } from '../../services/user.service';
import { colors, elev, ring } from '../../theme';
import { errorMessage } from '../../utils/errorMessage';
import { formatDayTime } from '../../utils/dates';
import { formatINR } from '../../utils/format';
import { pickSingleImage } from '../../utils/pickImage';
import { useResolvedProperty } from '../../utils/useResolvedProperty';

const NEXT_STEPS = ['Review title, EC and approval documents', 'Complete KYC verification', 'Pay the token amount', 'Register at the Sub-Registrar office'];

/** Server deal stages where Builtglory has confirmed the price and opened the token payment. */
const CONFIRMED_DEAL_STAGES = ['token_payment', 'full_payment', 'stage_payment', 'interior_design', 'documentation', 'closed'];

const latestOffer = (offers: BuyerDealOffer[], status: BuyerDealOffer['status']) =>
  [...offers].reverse().find(o => o.status === status);

/** B-13c Buyer deal: answer Builtglory's price offer; confirmed once the admin opens token payment. */
export function BuyerDealScreen({ go, back, ctx }: ScreenProps) {
  useBuyerDealSync();
  const s = useJ();
  const pid = jActiveBuyPid(ctx);
  const b = s.buys.find(x => x.pid === pid && !x.cancelled);
  const p = pid ? jFind(pid) : undefined;
  const dealId = String(ctx?.dealId || b?.dealId || '') || null;
  const { deal, loading, error, apply } = useBuyerDealDetail(dealId, pid);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState('');
  if (!b || !p || !pid) return <JourneyLock back={back} title="Your deal" body="Start with an enquiry or a site visit on a property." action={() => go('buyTypes')} label="Browse properties" />;
  if (!dealId) return <JourneyLock back={back} title="Your deal" body="Builtglory shares its price offer after your site visit. It will appear here." action={() => go('enquiryDetail', { p })} label="Open tracker" />;

  const offers = deal?.offers || [];
  const pending = latestOffer(offers, 'pending');
  const accepted = latestOffer(offers, 'accepted');
  const declined = latestOffer(offers, 'rejected');
  const stage = deal?.stage || b.serverStage || '';
  const confirmed = CONFIRMED_DEAL_STAGES.includes(stage);
  const agreedPrice = Number(deal?.financials?.agreedPrice) || accepted?.amount || 0;

  const decide = async (decision: 'accepted' | 'rejected') => {
    if (!pending || busy) return;
    setBusy(true);
    setErr('');
    try {
      apply(await deals.decideDealOffer(dealId, {
        offerId: pending.offerId,
        decision,
        ...(decision === 'rejected' && note.trim() ? { notes: note.trim() } : {}),
      }));
      setDeclining(false);
      setNote('');
      buzz(14);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  let footer: React.ReactNode = null;
  if (confirmed) footer = <Btn full iconRight="arrow-right" onPress={() => go('documentsShared', { p })}>Review documents</Btn>;
  else if (pending && declining) {
    footer = (
      <Grid cols={2} gap={8}>
        <Btn variant="outline" full disabled={busy} onPress={() => setDeclining(false)}>Back</Btn>
        <Btn variant="danger" full disabled={busy} onPress={() => { void decide('rejected'); }}>{busy ? 'Sending…' : 'Decline offer'}</Btn>
      </Grid>
    );
  } else if (pending) {
    footer = (
      <Grid cols={2} gap={8}>
        <Btn variant="outline" full disabled={busy} onPress={() => setDeclining(true)}>Decline</Btn>
        <Btn full disabled={busy} onPress={() => { void decide('accepted'); }}>{busy ? 'Sending…' : 'Accept offer'}</Btn>
      </Grid>
    );
  }

  return (
    <Screen footer={footer ? <DockBar legacy>{footer}</DockBar> : undefined}>
      <TopBar onBack={back} title={confirmed ? 'Deal confirmed' : 'Your deal'} sub={p.title} />
      <View style={styles.body}>
        {confirmed && <View style={styles.center}><StatusHero icon="handshake" tone="success" size={84} /></View>}
        <PropMini p={p} />
        {!confirmed && (
          <Card pad={16}>
            {loading && !deal ? (
              <ActivityIndicator color={colors.brand600} />
            ) : pending ? (
              <>
                <T s={11} w={700} upper ls={0.08} c={colors.brand700}>Builtglory's offer</T>
                <T display num s={28} w={800} style={styles.mt4}>{formatINR(pending.amount)}</T>
                {pending.message ? <T s={13} c={colors.ink600} style={styles.mt4}>{pending.message}</T> : null}
                {pending.createdAt ? <T s={11.5} c={colors.ink500} style={styles.mt4}>Sent {formatDayTime(new Date(pending.createdAt).getTime())}</T> : null}
                {declining && (
                  <Field label="Reason (optional)">
                    <Input placeholder="Tell your advisor what would work for you" value={note} onChangeText={setNote} maxLength={1000} />
                  </Field>
                )}
              </>
            ) : accepted ? (
              <>
                <T s={13} w={700}>You accepted {formatINR(accepted.amount)}</T>
                <T s={12.5} c={colors.ink600} style={styles.mt4}>Builtglory will confirm the deal and open the token payment. You'll be notified here.</T>
              </>
            ) : (
              <>
                <T s={13} w={700}>{declined ? `You declined ${formatINR(declined.amount)}` : 'Waiting for Builtglory\'s offer'}</T>
                <T s={12.5} c={colors.ink600} style={styles.mt4}>Your advisor will share a price offer here. You can accept or decline it.</T>
              </>
            )}
            {err || error ? <T s={12} c={colors.rose600} style={styles.mt4}>{err || error}</T> : null}
          </Card>
        )}
        {confirmed && agreedPrice > 0 && (
          <Card pad={16}>
            <View style={styles.line}>
              <T s={13} c={colors.ink600}>Agreed price</T>
              <T num s={13} w={700}>{formatINR(agreedPrice)}</T>
            </View>
          </Card>
        )}
        <Card pad={16}>
          <T s={13} w={700} style={styles.mb8}>Payment breakdown</T>
          <View style={styles.line}>
            <T s={13} c={colors.ink600}>Token amount (at KYC)</T>
            <T num s={13} w={700}>{formatINR(TOKEN_AMOUNT)}</T>
          </View>
          <View style={styles.line}>
            <T s={13} c={colors.ink600}>Balance</T>
            <T s={13} w={700}>Due at registration</T>
          </View>
        </Card>
        <Card pad={16}>
          <T s={13} w={700} style={styles.mb8}>What happens next</T>
          {NEXT_STEPS.map((t, i) => (
            <View key={t} style={styles.next}>
              <View style={styles.num}><T num s={11} w={700} c={colors.brand700}>{i + 1}</T></View>
              <T s={12.5} style={styles.flex1}>{t}</T>
            </View>
          ))}
        </Card>
        <Pressable onPress={() => go('pdfViewer', { title: 'Term Sheet' })} style={styles.doc}>
          <Icon name="file-text" size={18} color="#E11D48" />
          <T s={13} w={600} style={styles.flex1}>Term sheet.pdf</T>
          <Icon name="chevron-right" size={16} color="#94A3B8" />
        </Pressable>
      </View>
    </Screen>
  );
}

/** B-14a KYC verification — upload PAN + Aadhaar, then POST /me/kyc for admin review. */
export function BuyerKycScreen({ go, back, ctx }: ScreenProps) {
  const { user, refreshProfile } = useAuth();
  const s = useJ();
  const pid = jActiveBuyPid(ctx);
  const b = s.buys.find(x => x.pid === pid && !x.cancelled);
  const p = pid ? jFind(pid) : undefined;
  const [pan, setPan] = useState('');
  const [aad, setAad] = useState('');
  const [panDocId, setPanDocId] = useState<string | null>(null);
  const [aadDocId, setAadDocId] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');
  const [err, setErr] = useState('');
  if (!b || !pid || buyStage(b) < 5) {
    return <JourneyLock back={back} title="KYC verification" body="Review the property documents first. KYC opens once documents are reviewed." action={() => go(b ? 'documentsShared' : 'buyTypes', { p })} label={b ? 'Review documents' : 'Browse properties'} />;
  }
  const apiVerified = user?.kycStatus === 'verified';
  const apiPending = user?.kycStatus === 'pending';
  const apiRejected = user?.kycStatus === 'rejected';
  const done = buyStage(b) > 5 || apiVerified;
  const panOk = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);
  const aadOk = /^\d{12}$/.test(aad);
  const docsReady = Boolean(panDocId && aadDocId) || apiPending || apiVerified;
  const valid = panOk && aadOk && docsReady && ok;

  const uploadProof = async (kind: 'pan' | 'aadhaar') => {
    if (!user?._id) {
      setHint('Sign in required to upload KYC documents.');
      return;
    }
    setBusy(true);
    setErr('');
    setHint('');
    try {
      const picked = await pickSingleImage();
      if (!picked) return;
      const doc = await documents.uploadDocument(
        { uri: picked.uri, name: picked.uri.split('/').pop() || `kyc-${kind}-${Date.now()}.jpg`, type: 'image/jpeg' },
        { ownerType: 'user', ownerId: user._id, purpose: 'kyc', documentType: kind },
      );
      if (kind === 'pan') setPanDocId(doc._id);
      else setAadDocId(doc._id);
      buzz(14);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setErr('');
    try {
      let me = user;
      if (!apiVerified && !apiPending) {
        if (!panDocId || !aadDocId) {
          setErr('Upload both PAN and Aadhaar before continuing.');
          return;
        }
        me = await submitKyc([
          { documentId: panDocId, type: 'pan' },
          { documentId: aadDocId, type: 'aadhaar' },
        ]);
        await refreshProfile();
      } else {
        me = (await refreshProfile()) || user;
      }
      const status = me?.kycStatus || user?.kycStatus;
      if (status !== 'pending' && status !== 'verified') {
        setErr('KYC was not submitted. Please try again.');
        return;
      }
      jUpsertBuy(pid, {
        kyc: {
          pan: pan.slice(0, 2) + '•••••' + pan.slice(-3),
          aadhaar: '•••• ' + aad.slice(-4),
          at: Date.now(),
          status,
        },
      });
      jAdvanceBuy(pid, 6);
      buzz(14);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen footer={<DockBar legacy><Btn full iconRight="arrow-right" onPress={() => go('payment', { p })}>Pay token {formatINR(TOKEN_AMOUNT)}</Btn></DockBar>}>
        <TopBar onBack={back} title="KYC verified" />
        <View style={styles.verified}>
          <View style={[styles.center, styles.mt16]}><StatusHero icon="shield-check" tone="success" size={88} /></View>
          <T display s={22} w={800} align="center" style={styles.mt16}>Identity verified</T>
          <T s={13} c={colors.ink500} align="center" style={styles.mt4}>
            {b.kyc ? `PAN ${b.kyc.pan} · Aadhaar ${b.kyc.aadhaar}` : `KYC status: ${user?.kycStatus || 'verified'}`}
          </T>
        </View>
      </Screen>
    );
  }

  if (apiPending) {
    return (
      <Screen footer={<DockBar legacy><Btn full iconRight="arrow-right" onPress={() => go('payment', { p })}>Continue to payment</Btn></DockBar>}>
        <TopBar onBack={back} title="KYC under review" sub="Submitted to Builtglory" />
        <View style={styles.verified}>
          <View style={[styles.center, styles.mt16]}><StatusHero icon="clock" tone="warn" size={88} /></View>
          <T display s={22} w={800} align="center" style={styles.mt16}>Awaiting verification</T>
          <T s={13} c={colors.ink500} align="center" style={styles.mt4}>
            Your PAN and Aadhaar are with the Builtglory team. You can continue; payment unlocks after approval.
          </T>
        </View>
      </Screen>
    );
  }

  return (
    <Screen footer={<DockBar legacy><Btn full disabled={!valid || busy} onPress={() => { void submit(); }}>{busy ? 'Submitting…' : 'Submit for verification'}</Btn></DockBar>}>
      <TopBar onBack={back} title="KYC verification" sub={apiRejected ? 'Previous submission was rejected — upload again' : 'Required before any payment'} />
      <View style={styles.body}>
        {user?.kycStatus ? <T s={12} c={colors.ink500}>Current status: {user.kycStatus.replace(/_/g, ' ')}</T> : null}
        <Field label="PAN number" required>
          <Input icon="id-card" placeholder="ABCDE1234F" maxLength={10} autoCapitalize="characters" value={pan} onChangeText={v => setPan(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
        </Field>
        {pan && !panOk ? <T s={11.5} c={colors.rose600} style={styles.errLine}>Enter a valid PAN (5 letters, 4 digits, 1 letter)</T> : null}
        <Field label="Aadhaar number" required>
          <Input icon="fingerprint" keyboardType="number-pad" placeholder="12-digit Aadhaar" maxLength={12} value={aad} onChangeText={v => setAad(v.replace(/\D/g, ''))} />
        </Field>
        {aad && !aadOk ? <T s={11.5} c={colors.rose600} style={styles.errLine}>Aadhaar must be 12 digits</T> : null}
        <Pressable onPress={() => { void uploadProof('pan'); }} disabled={busy} style={[styles.upload, panDocId ? styles.uploadOn : styles.uploadOff]}>
          <Icon name={panDocId ? 'check-circle-2' : 'upload'} size={20} color={panDocId ? '#10B981' : '#1A6FFF'} />
          <View style={styles.flex1}>
            <T s={13} w={700}>{panDocId ? 'PAN card uploaded' : 'Upload PAN card'}</T>
            <T s={11.5} c={colors.ink500}>JPG or PDF</T>
          </View>
        </Pressable>
        <Pressable onPress={() => { void uploadProof('aadhaar'); }} disabled={busy} style={[styles.upload, aadDocId ? styles.uploadOn : styles.uploadOff]}>
          <Icon name={aadDocId ? 'check-circle-2' : 'upload'} size={20} color={aadDocId ? '#10B981' : '#1A6FFF'} />
          <View style={styles.flex1}>
            <T s={13} w={700}>{aadDocId ? 'Aadhaar uploaded' : 'Upload Aadhaar'}</T>
            <T s={11.5} c={colors.ink500}>Front side · JPG or PDF</T>
          </View>
        </Pressable>
        {hint ? <T s={11.5} c={colors.ink500}>{hint}</T> : null}
        {err ? <T s={11.5} c={colors.rose600}>{err}</T> : null}
        <Pressable onPress={() => setOk(!ok)} style={styles.consent} accessibilityRole="checkbox" accessibilityState={{ checked: ok }}>
          <View style={[styles.checkbox, ok ? styles.checkOn : styles.checkOff]}>{ok && <Icon name="check" size={11} color="white" strokeWidth={3} />}</View>
          <T s={12.5} c={colors.ink700} style={styles.flex1}>I confirm these details are mine and consent to Builtglory verifying them.</T>
        </Pressable>
      </View>
    </Screen>
  );
}

const METHOD_LABELS: Record<string, string> = { bank: 'Bank Transfer', upi: 'UPI', cheque: 'Cheque' };

/** B-15b Token payment status: submitted payments wait for Builtglory to verify them. */
export function PaymentSuccessScreen({ go, ctx }: ScreenProps) {
  const { appConfig } = useAuth();
  const s = useJ();
  const pid = jActiveBuyPid(ctx);
  const { property: resolved } = useResolvedProperty(ctx);
  const p = resolved || (pid && jFind(pid)) || ctx?.p;
  const b = s.buys.find(x => x.pid === pid && !x.cancelled);
  const dealId = String(ctx?.dealId || b?.dealId || '') || null;
  const { deal, loading } = useBuyerDealDetail(dealId, pid);
  const tokenAmount = appConfig?.payment?.tokenAmount || TOKEN_AMOUNT;
  const server = deal?.tokenPayment;
  const local = b?.payment;
  const pay = {
    ref: server?.referenceId || local?.ref || ctx?.paymentRef || '—',
    at: server?.submittedAt ? new Date(server.submittedAt).getTime() : local?.at || Date.now(),
    amount: server?.amount || local?.amount || (typeof ctx?.amount === 'number' ? ctx.amount : tokenAmount),
    method: (server?.method && METHOD_LABELS[server.method]) || local?.method || ctx?.method || 'Bank Transfer',
  };
  const verified = server?.status === 'verified' || Boolean(deal?.financials?.tokenPaid);
  const rejected = !verified && server?.status === 'rejected';
  const title = verified ? 'Token payment confirmed' : rejected ? 'Payment not verified' : 'Payment submitted';
  const sub = verified
    ? 'Builtglory verified your token. It is held safely in escrow and is refundable as per the agreement.'
    : rejected
      ? `Builtglory could not verify this payment${server?.rejectionReason ? `: ${server.rejectionReason}` : '.'} Please pay again or contact your advisor.`
      : 'Builtglory is verifying your transfer. The property is blocked for you once the token is confirmed.';
  const hero = verified
    ? <StatusHero icon="check" tone="success" />
    : rejected
      ? <StatusHero icon="circle-x" tone="error" />
      : <StatusHero icon="clock" tone="warn" />;
  if (!p) {
    return (
      <Screen fill>
        <View style={styles.success}>
          <View style={styles.center}>{hero}</View>
          <T display s={22} w={800} align="center" style={styles.mt20}>{title}</T>
          <Btn full style={styles.mt20} onPress={() => go('home')}>Home</Btn>
        </View>
      </Screen>
    );
  }
  const rows: [string, string][] = [['Payment mode', pay.method], ['Transaction ID', pay.ref], ['Date & time', formatDayTime(pay.at)], ['Paid to', 'Builtglory Escrow A/C']];
  return (
    <Screen
      fill
      footer={
        <BottomBar style={styles.gap8}>
          {verified
            ? <Btn full iconRight="arrow-right" onPress={() => go('registrationDetails', { p })}>Continue to Registration</Btn>
            : rejected
              ? <Btn full icon="rotate-cw" onPress={() => go('payment', { p, dealId })}>Pay again</Btn>
              : null}
          <Grid cols={2} gap={8}>
            <Btn variant="outline" full icon="receipt" disabled={!verified} onPress={() => go('pdfViewer', { title: 'Token Receipt' })}>Receipt</Btn>
            <Btn variant="outline" full icon="list-checks" onPress={() => go('enquiryDetail', { p })}>Track status</Btn>
          </Grid>
        </BottomBar>
      }>
      <View style={styles.success}>
        <View style={styles.center}>{loading && !deal ? <ActivityIndicator color={colors.brand600} /> : hero}</View>
        <FadeIn><T display s={24} w={800} ls={-0.03} align="center" style={styles.mt20}>{title}</T></FadeIn>
        <FadeIn><T s={13.5} c={colors.ink500} align="center" style={styles.successSub}>{sub}</T></FadeIn>
        <FadeIn style={styles.receipt}>
          <View style={styles.receiptHead}>
            <T s={11} w={700} upper ls={0.08} c={colors.emerald700} align="center">{verified ? 'Amount paid' : 'Amount submitted'}</T>
            <T display num s={32} w={800} lh={1.25} align="center" style={styles.mt2}>{formatINR(pay.amount)}</T>
          </View>
          {rows.map(([k, v], i) => (
            <View key={k} style={[styles.receiptRow, i > 0 && styles.divider]}>
              <T s={12.5} c={colors.ink500}>{k}</T>
              <T num s={13} w={700} align="right" style={styles.shrink}>{v}</T>
            </View>
          ))}
        </FadeIn>
        <View style={styles.mt12}><PropMini p={p} /></View>
        <View style={styles.nextBox}>
          <Icon name="calendar-check" size={18} color="#1A6FFF" style={styles.mt2} />
          <T s={12.5} c={colors.brand800} lh={1.625} style={styles.flex1}>
            {verified
              ? <><T w={700}>Next: Registration.</T> Your advisor will confirm the Sub-Registrar appointment. The balance is due at registration.</>
              : <><T w={700}>Next: Verification.</T> You will be notified here as soon as Builtglory confirms the payment.</>}
          </T>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  center: { alignItems: 'center' },
  gap8: { gap: 8 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mb8: { marginBottom: 8 },
  body: { paddingHorizontal: 16, paddingBottom: 128, gap: 16 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  num: { width: 24, height: 24, borderRadius: 9999, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  doc: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.white, boxShadow: ring(colors.ink200) },
  verified: { paddingHorizontal: 16, paddingBottom: 128 },
  errLine: { marginTop: -8 },
  upload: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed' },
  uploadOn: { borderColor: colors.emerald300, backgroundColor: colors.emerald50 },
  uploadOff: { borderColor: colors.ink200 },
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: { marginTop: 2, width: 16, height: 16, borderRadius: 3, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: '#1A6FFF', borderColor: '#1A6FFF' },
  checkOff: { borderColor: '#767676', backgroundColor: colors.white },
  success: { flex: 1, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 160 },
  successSub: { marginTop: 6, maxWidth: 290, alignSelf: 'center' },
  receipt: { marginTop: 24, borderRadius: 24, backgroundColor: colors.white, boxShadow: elev.e2, overflow: 'hidden' },
  receiptHead: { padding: 16, backgroundColor: colors.emerald50, borderBottomWidth: 1, borderBottomColor: colors.emerald100 },
  receiptRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.ink100 },
  nextBox: { marginTop: 12, borderRadius: 16, backgroundColor: colors.brand50, boxShadow: ring(colors.brand100), padding: 14, flexDirection: 'row', gap: 12 },
});
