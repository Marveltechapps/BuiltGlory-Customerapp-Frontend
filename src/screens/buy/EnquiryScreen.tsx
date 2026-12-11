import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { StatusMark } from '../../components/hero/StatusMark';
import { Icon } from '../../components/icons/Icon';
import { Screen, TopBar } from '../../components/layout/Screen';
import { PhotoPlaceholder } from '../../components/PhotoPlaceholder';
import { typeLabelOf } from '../../components/PropertyCard';
import { Btn } from '../../components/ui/Btn';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field, Input } from '../../components/ui/Field';
import { FadeIn } from '../../components/ui/Motion';
import { buzz, Press } from '../../components/ui/Press';
import { DragSheet } from '../../components/ui/Sheet';
import { T } from '../../components/ui/T';
import { NRI_COUNTRIES, NRI_DEFAULT_SVC, NRI_PLAN_LABEL, NRI_SERVICES, type NriChoice, type NriPlan } from '../../config/buyContent';
import { useAuth } from '../../context/AuthContext';
import { jEnquire, nriModeOn, setNriMode } from '../../context/journeyStore';
import type { ScreenProps } from '../../navigation/types';
import * as buyEnquiries from '../../services/buyEnquiries.service';
import { colors, type } from '../../theme';
import { errorMessage } from '../../utils/errorMessage';
import { useResolvedProperty } from '../../utils/useResolvedProperty';

function mapContact(label: string): 'phone' | 'whatsapp' | 'email' {
  if (label === 'WhatsApp') return 'whatsapp';
  if (label === 'Email') return 'email';
  return 'phone';
}

/** Single-choice row of equal buttons (Preferred contact, Interest, Budget, Timeline). */
export function EnquiryChoice({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <View style={styles.choices} accessibilityRole="radiogroup">
      {options.map(o => (
        <Press key={o} onPress={() => { buzz(); onPick(o); }} accessibilityRole="radio" accessibilityState={{ selected: value === o }}
          style={[styles.choice, { backgroundColor: value === o ? colors.brand600 : colors.ink100 }]}>
          <T s={12} w={700} lh={1.25} align="center" c={value === o ? colors.white : colors.ink700}>{o}</T>
        </Press>
      ))}
    </View>
  );
}

/** B-10 Submit enquiry (web parity): NRI switch → required plan (Buy only / Buy + Builtglory Maintenance) → services, country & dial code. */
export function EnquiryScreen({ go, back, ctx }: ScreenProps) {
  const { property: p, loading: loadingProperty, error: propertyError } = useResolvedProperty(ctx);
  const { user, isAuthenticated } = useAuth();
  const [asNri, setAsNri] = useState<boolean>(!!(ctx?.nri || ctx?.isNRI || nriModeOn() || user?.userType === 'nri'));
  const [plan, setPlan] = useState<NriPlan | null>(null);
  const [svc, setSvc] = useState<string[]>(NRI_DEFAULT_SVC);
  const [country, setCountry] = useState('UAE');
  const [countryOpen, setCountryOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState((user?.mobileNumber || '').replace(/\D/g, '').slice(-10));
  const [email, setEmail] = useState(user?.email || '');
  const [contact, setContact] = useState('WhatsApp');
  const [intent, setIntent] = useState('More Details');
  const [budget, setBudget] = useState('Within listed price');
  const [timeline, setTimeline] = useState('Within 3 months');
  const [msg, setMsg] = useState('');
  const [msgFocus, setMsgFocus] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const dial = asNri ? (NRI_COUNTRIES.find(c => c[0] === country) || NRI_COUNTRIES[0])[1] : '+91';
  const digits = phone.replace(/\D/g, '');
  const phoneOk = asNri ? digits.length >= 6 : digits.length === 10;
  const missing = [
    asNri && !plan && 'choose Buy only or Buy + Builtglory Maintenance',
    asNri && plan === 'maintain' && svc.length === 0 && 'pick at least 1 service',
    !name.trim() && 'add your name',
    !phoneOk && 'add a valid mobile number',
    !!email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim()) && 'enter a valid email',
    contact === 'Email' && !email.trim() && 'add an email to be contacted by email',
    !agreed && 'agree to be contacted',
  ].filter(Boolean) as string[];
  const valid = !!p && missing.length === 0;
  const togSvc = (t: string) => setSvc(x => (x.includes(t) ? x.filter(y => y !== t) : [...x, t]));

  const submit = async () => {
    if (!valid || !p || loading) return;
    if (!isAuthenticated) {
      setSubmitError('Please sign in to submit an enquiry.');
      return;
    }
    setLoading(true);
    setSubmitError(null);
    const nri: NriChoice | null = asNri && plan ? { plan, services: plan === 'maintain' ? svc : [], country, dial } : null;
    // The enquiry API takes free-form tags and a message: the NRI choice, budget and timeline travel there.
    const tags = [intent, `Budget: ${budget}`, `Planning: ${timeline}`, ...(nri ? ['nri_assistance', `NRI: ${NRI_PLAN_LABEL[nri.plan]}`] : [])];
    const nriNote = nri
      ? [`NRI purchase · ${NRI_PLAN_LABEL[nri.plan]} · living in ${country} · contact ${dial} ${phone.trim()}`,
        nri.plan === 'maintain' ? `Maintenance services: ${nri.services.join(', ')}` : ''].filter(Boolean).join('\n')
      : '';
    try {
      const created = await buyEnquiries.createBuyEnquiry({
        propertyId: p.id,
        preferredContact: mapContact(contact),
        interestType: intent === 'Price Negotiation' ? 'price_negotiation' : 'more_details',
        additionalMessage: [nriNote, msg.trim()].filter(Boolean).join('\n\n') || undefined,
        enquiryTypes: tags,
        contactEmail: email.trim() || undefined,
        nri: nri ? { plan: nri.plan, country: nri.country, services: nri.services } : undefined,
      });
      jEnquire(p, { types: [intent], intent, budget, timeline, contact, nri, isNRI: asNri, enquiryId: created._id, referenceId: created.referenceId });
      if (asNri) setNriMode(true);
      go('enquirySuccess', { p, nri, enquiryId: created._id });
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (loadingProperty) {
    return (
      <Screen>
        <TopBar onBack={back} title="Submit Enquiry" />
        <View style={styles.load}><ActivityIndicator color={colors.brand600} /></View>
      </Screen>
    );
  }
  if (!p) {
    return (
      <Screen>
        <TopBar onBack={back} title="Submit Enquiry" />
        <EmptyState icon="building-2" title="Property not found" body={propertyError || 'Choose a property first.'} action={<Btn onPress={back}>Go back</Btn>} />
      </Screen>
    );
  }

  return (
    <Screen footer={countryOpen ? (
      <DragSheet title="Country of residence" onClose={() => setCountryOpen(false)}>
        {NRI_COUNTRIES.map(([c, d]) => (
          <Press key={c} onPress={() => { setCountry(c); setCountryOpen(false); }} style={styles.countryRow} accessibilityState={{ selected: c === country }}>
            <T s={14} w={c === country ? 700 : 400} style={styles.flex1}>{c}</T>
            <T s={13} c={colors.ink500}>{d}</T>
            {c === country && <Icon name="check" size={16} color={colors.brand600} />}
          </Press>
        ))}
      </DragSheet>
    ) : null}>
      <TopBar onBack={back} title="Submit Enquiry" />
      <View style={styles.body}>
        <View style={styles.ref}>
          <PhotoPlaceholder tag={p.id} src={p.images?.[0]} style={styles.thumb} noShade />
          <View style={styles.flex1}>
            <T s={13.5} w={700} truncate>{p.title}</T>
            <T s={12} w={600} c={colors.brand700}>{typeLabelOf(p.type)}</T>
            <T s={11} c={colors.ink500}>Ref ID: BG-{p.id.toUpperCase().slice(-6)}</T>
          </View>
        </View>

        {/* NRI buyers choose how the home will be managed (required) */}
        <Press onPress={() => { buzz(); setAsNri(v => !v); setPlan(null); }} accessibilityRole="switch" accessibilityState={{ checked: asNri }} style={styles.nriSwitch}>
          <View style={styles.globe}><Icon name="globe" size={18} color="#1259D4" /></View>
          <View style={styles.flex1}>
            <T s={14} w={700}>Buying from abroad (NRI)</T>
            <T s={12} c={colors.ink500}>NRI buyers choose how the home will be managed after purchase</T>
          </View>
          <View style={[styles.toggle, { backgroundColor: asNri ? colors.brand600 : colors.ink300 }]}>
            <View style={[styles.knob, asNri && styles.knobOn]} />
          </View>
        </Press>
        {asNri && (
          <FadeIn>
            <T s={15} w={800}>How will you manage this home? <T c={colors.rose600}>*</T></T>
            <T s={12.5} c={colors.ink500} style={styles.mt2}>Choose one to continue.</T>
            <View style={styles.plans} accessibilityRole="radiogroup">
              {([['self', 'key-round', 'Buy only', "I'll manage it myself or through family in India."],
                ['maintain', 'wrench', 'Buy + Builtglory Maintenance', 'Hand over the keys after registration. We maintain it and send monthly reports.']] as [NriPlan, string, string, string][]).map(([k, ic, t, d]) => {
                const on = plan === k;
                return (
                  <Press key={k} onPress={() => { buzz(); setPlan(k); }} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.plan, on ? styles.planOn : styles.planOff]}>
                    <View style={styles.planIcon}><Icon name={ic} size={18} color="#1259D4" /></View>
                    <View style={styles.flex1}>
                      <T s={14} w={700}>{t}</T>
                      <T s={12.5} c={colors.ink600} lh={1.375} style={styles.mt2}>{d}</T>
                      {k === 'maintain' && <View style={styles.charges}><T s={11.5} w={700} c={colors.amber800}>Charges apply</T></View>}
                    </View>
                    <View style={[styles.radio, on ? styles.radioOn : styles.radioOff]}>{on && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}</View>
                  </Press>
                );
              })}
            </View>
            {plan === 'maintain' && (
              <FadeIn style={styles.services}>
                <T s={13.5} w={700}>Services you need</T>
                <View style={styles.mt4}>
                  {NRI_SERVICES.map(([ic, t]) => {
                    const on = svc.includes(t);
                    return (
                      <Press key={t} onPress={() => togSvc(t)} scaleTo={1} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={styles.svc}>
                        <View style={[styles.svcBox, on ? styles.boxOn : styles.boxOff]}>{on && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}</View>
                        <Icon name={ic} size={15} color="#1259D4" />
                        <T s={13} c={colors.ink800} style={styles.flex1}>{t}</T>
                      </Press>
                    );
                  })}
                </View>
                <View style={styles.note}>
                  <Icon name="info" size={14} color="#64748B" style={styles.mt1} />
                  <T s={12} c={colors.ink700} style={styles.flex1}>Maintenance charges apply, based on property size and the services you select. Your relationship manager shares the quote before handover. Nothing is charged now.</T>
                </View>
              </FadeIn>
            )}
          </FadeIn>
        )}

        <View>
          <T s={15} w={800} style={styles.mb12}>Your Details</T>
          <View style={styles.gap12}>
            <Field label="Full Name" required>
              <Input icon="user" value={name} onChangeText={setName} placeholder="Enter your full name" />
            </Field>
            {asNri && (
              <Field label="Country of Residence" required>
                <Press onPress={() => setCountryOpen(true)} style={styles.select} accessibilityLabel={`Country of residence, ${country}`}>
                  <T s={14} style={styles.flex1}>{country}</T>
                  <Icon name="chevron-down" size={16} color={colors.ink500} />
                </Press>
              </Field>
            )}
            <Field label={asNri ? 'Mobile / WhatsApp' : 'Mobile'} required>
              <Input icon="phone" prefix={dial} value={phone} keyboardType="phone-pad"
                onChangeText={v => setPhone(asNri ? v.replace(/[^\d\s-]/g, '').slice(0, 16) : v.replace(/\D/g, '').slice(0, 10))}
                placeholder={asNri ? 'Mobile number' : '10-digit number'} />
            </Field>
            <Field label="Email (Optional)">
              <Input icon="mail" value={email} keyboardType="email-address" autoCapitalize="none" onChangeText={setEmail} placeholder="you@example.com" />
            </Field>
          </View>
        </View>

        <View>
          <T s={13} w={600} c={colors.ink700} style={styles.mb8}>Preferred Contact</T>
          <EnquiryChoice options={['Phone', 'WhatsApp', 'Email']} value={contact} onPick={setContact} />
        </View>
        <View>
          <T s={14} w={800} c={colors.brand700} style={styles.mb8}>I'm interested in</T>
          <EnquiryChoice options={['More Details', 'Price Negotiation', 'Home Loan']} value={intent} onPick={setIntent} />
        </View>
        <View>
          <T s={13} w={600} c={colors.ink700} style={styles.mb8}>Budget</T>
          <EnquiryChoice options={['Within listed price', 'Slightly lower', 'Flexible']} value={budget} onPick={setBudget} />
        </View>
        <View>
          <T s={13} w={600} c={colors.ink700} style={styles.mb8}>Planning to buy</T>
          <EnquiryChoice options={['Immediately', 'Within 3 months', 'Just exploring']} value={timeline} onPick={setTimeline} />
        </View>
        <View style={styles.info}>
          <Icon name="info" size={14} color="#1A6FFF" style={styles.mt1} />
          <T s={12.5} c={colors.brand700} style={styles.flex1}>Site visits are booked separately once your enquiry is submitted.</T>
        </View>

        <Field label="Additional Message (Optional)">
          <View>
            <TextInput
              value={msg}
              onChangeText={v => setMsg(v.slice(0, 500))}
              placeholder="Any specific requirements or questions?"
              placeholderTextColor={colors.ink400}
              multiline
              textAlignVertical="top"
              onFocus={() => setMsgFocus(true)}
              onBlur={() => setMsgFocus(false)}
              style={[styles.textarea, msgFocus && styles.textareaFocus]}
            />
            <T s={10} c={colors.ink500} style={styles.counter}>{msg.length}/500</T>
          </View>
        </Field>

        <View>
          <Pressable onPress={() => setAgreed(!agreed)} style={styles.agree} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
            <View style={[styles.box, agreed ? styles.boxOn : styles.boxOff]}>
              {agreed && <Icon name="check" size={12} color="white" strokeWidth={3} />}
            </View>
            <T s={12.5} c={colors.ink700} lh={1.625} style={styles.flex1}>I agree to be contacted by Builtglory regarding this enquiry</T>
          </Pressable>
          <View style={styles.secure}>
            <Icon name="lock" size={13} color="#64748B" />
            <T s={11.5} c={colors.ink600} style={styles.flex1}>Your information is secure and stays with Builtglory.</T>
          </View>
        </View>

        {!valid && missing.length > 0 && (
          <View style={styles.missing} accessibilityLiveRegion="polite">
            <Icon name="circle-alert" size={14} color="#B45309" style={styles.mt1} />
            <T s={12.5} c={colors.amber900} style={styles.flex1}>To submit, {missing.join(', ')}.</T>
          </View>
        )}
        {submitError && (
          <FadeIn style={styles.error}>
            <StatusMark kind="error" size={16} />
            <T s={12} c={colors.rose700} style={styles.flex1}>{submitError}</T>
          </FadeIn>
        )}
        <Btn full icon={loading ? undefined : 'send'} disabled={!valid || loading} onPress={() => { void submit(); }}>{loading ? 'Submitting…' : 'Submit Enquiry'}</Btn>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  load: { paddingVertical: 64, alignItems: 'center' },
  body: { paddingHorizontal: 16, paddingBottom: 40, gap: 20 },
  mt1: { marginTop: 1 },
  mt2: { marginTop: 2 },
  mt4: { marginTop: 4 },
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  gap12: { gap: 12 },
  ref: { backgroundColor: colors.brand50, borderWidth: 1, borderColor: colors.brand100, borderRadius: 8, padding: 12, flexDirection: 'row', gap: 12 },
  thumb: { width: 56, height: 56, borderRadius: 6 },
  nriSwitch: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: colors.ink200 },
  globe: { width: 40, height: 40, borderRadius: 9999, backgroundColor: colors.brand50, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 44, height: 24, borderRadius: 9999, padding: 2 },
  knob: { width: 20, height: 20, borderRadius: 9999, backgroundColor: colors.white, boxShadow: '0 1px 2px rgba(0,0,0,0.2)' },
  knobOn: { transform: [{ translateX: 20 }] },
  plans: { gap: 10, marginTop: 12 },
  plan: { borderRadius: 8, borderWidth: 1, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  planOn: { borderColor: colors.brand600, backgroundColor: 'rgba(238,244,255,0.6)', boxShadow: `0 0 0 2px ${colors.brand100}` },
  planOff: { borderColor: colors.ink200 },
  planIcon: { width: 40, height: 40, borderRadius: 9999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, alignItems: 'center', justifyContent: 'center' },
  charges: { marginTop: 6, alignSelf: 'flex-start', backgroundColor: colors.amber50, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  radio: { width: 20, height: 20, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.brand600 },
  radioOff: { borderWidth: 2, borderColor: colors.ink300 },
  services: { marginTop: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.ink200, padding: 14 },
  svc: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  svcBox: { width: 18, height: 18, borderRadius: 5, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  note: { marginTop: 10, padding: 12, borderRadius: 8, backgroundColor: colors.ink50, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  select: { height: 48, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: colors.ink200, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 8 },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.ink100 },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { flex: 1, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  info: { padding: 12, borderRadius: 8, backgroundColor: colors.brand50, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  textarea: { width: '100%', height: 80, padding: 12, borderWidth: 1, borderColor: colors.ink200, borderRadius: 8, ...type(14), lineHeight: 20, color: colors.ink900 },
  textareaFocus: { borderColor: colors.brand600 },
  counter: { position: 'absolute', bottom: 8, right: 12 },
  agree: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  box: { marginTop: 2, width: 20, height: 20, borderRadius: 4, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.brand600, borderColor: colors.brand600 },
  boxOff: { borderColor: colors.ink300 },
  secure: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.ink50, borderRadius: 8 },
  missing: { padding: 12, borderRadius: 8, backgroundColor: colors.amber50, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.rose50, borderWidth: 1, borderColor: colors.rose200, borderRadius: 8 },
});
