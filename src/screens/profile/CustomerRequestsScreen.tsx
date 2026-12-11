import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '../../components/icons/Icon';
import { Card } from '../../components/layout/Groups';
import { Screen, TopBar } from '../../components/layout/Screen';
import { Badge, type BadgeColor } from '../../components/ui/Badge';
import { Btn } from '../../components/ui/Btn';
import { EmptyState } from '../../components/ui/EmptyState';
import { Field, Input } from '../../components/ui/Field';
import { buzz } from '../../components/ui/Press';
import { T } from '../../components/ui/T';
import type { ScreenProps } from '../../navigation/types';
import * as requestsApi from '../../services/customerRequests.service';
import type {
  CustomerRequest, CustomerRequestAnswer, CustomerRequestEntityType, CustomerRequestItem,
} from '../../services/customerRequests.service';
import * as documents from '../../services/documents.service';
import { onRecordChange } from '../../services/socket.service';
import { colors } from '../../theme';
import { formatDayTime } from '../../utils/dates';
import { errorMessage } from '../../utils/errorMessage';
import { pickPhotosOrVideos } from '../../utils/media';
import { pickLegalDocument } from '../../utils/pickDocument';

const STATUS: Record<string, [string, BadgeColor]> = {
  pending: ['Action needed', 'amber'],
  rejected: ['Resubmit', 'rose'],
  submitted: ['In review', 'brand'],
  verified: ['Verified', 'green'],
};

type Draft = { value: string; documentIds: string[]; files: string[] };

const editable = (item: CustomerRequestItem) => item.status === 'pending' || item.status === 'rejected';
const isFileKind = (item: CustomerRequestItem) => item.kind === 'document' || item.kind === 'media';

/** Details and documents Builtglory asked for on a deal or sell request; answered here, reviewed on the Dashboard. */
export function CustomerRequestsScreen({ back, ctx }: ScreenProps) {
  const entityType = (ctx?.entityType === 'sell_request' ? 'sell_request' : 'sales_deal') as CustomerRequestEntityType;
  const entityId = String(ctx?.entityId || '');
  const [requests, setRequests] = useState<CustomerRequest[]>([]);
  const [loading, setLoading] = useState(Boolean(entityId));
  const [err, setErr] = useState('');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!entityId) return;
    try {
      setRequests(await requestsApi.listCustomerRequests(entityType, entityId));
      setErr('');
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [entityId, entityType]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => onRecordChange(entityType, entityId, () => { load(); }), [entityType, entityId, load]);

  const draftKey = (r: CustomerRequest, item: CustomerRequestItem) => `${r._id}:${item.key}`;
  const draftOf = (r: CustomerRequest, item: CustomerRequestItem): Draft => drafts[draftKey(r, item)] || { value: '', documentIds: [], files: [] };
  const patchDraft = (r: CustomerRequest, item: CustomerRequestItem, patch: Partial<Draft>) =>
    setDrafts(d => ({ ...d, [draftKey(r, item)]: { ...draftOf(r, item), ...patch } }));

  const upload = async (r: CustomerRequest, item: CustomerRequestItem) => {
    setBusy(draftKey(r, item));
    setErr('');
    try {
      const picked = item.kind === 'media'
        ? await pickPhotosOrVideos(5)
        : await pickLegalDocument().then(file => (file ? [file] : []));
      if (!picked.length) return;
      const purpose = item.documentPurpose || (item.kind === 'media' ? 'property_media' : 'deal_document');
      const uploaded = [];
      for (const file of picked) {
        uploaded.push(await documents.uploadDocument(
          { uri: file.uri, name: file.name, type: file.type },
          { ownerType: entityType, ownerId: entityId, purpose, documentType: item.key },
        ));
      }
      const current = draftOf(r, item);
      patchDraft(r, item, {
        documentIds: [...current.documentIds, ...uploaded.map(doc => doc._id)].slice(0, 10),
        files: [...current.files, ...picked.map(file => file.name)].slice(0, 10),
      });
      buzz(10);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const submit = async (r: CustomerRequest) => {
    const answers: CustomerRequestAnswer[] = [];
    for (const item of r.items.filter(editable)) {
      const d = draftOf(r, item);
      if (isFileKind(item)) {
        if (d.documentIds.length) answers.push({ key: item.key, documentIds: d.documentIds });
      } else if (d.value.trim()) {
        answers.push({ key: item.key, value: item.kind === 'number' ? Number(d.value) : d.value.trim() });
      }
    }
    const missing = r.items.filter(item => editable(item) && item.required && !answers.some(a => a.key === item.key));
    if (missing.length) {
      setErr(`Fill in: ${missing.map(item => item.label).join(', ')}`);
      return;
    }
    if (!answers.length) return;
    setBusy(r._id);
    setErr('');
    try {
      const updated = await requestsApi.submitCustomerRequest(r._id, answers);
      setRequests(list => list.map(x => (x._id === updated._id ? updated : x)));
      setDrafts(d => Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith(`${r._id}:`))));
      buzz(14);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const renderInput = (r: CustomerRequest, item: CustomerRequestItem) => {
    const d = draftOf(r, item);
    if (isFileKind(item)) {
      return (
        <View style={styles.gap6}>
          {d.files.map(name => (
            <View key={name} style={styles.fileRow}>
              <Icon name="paperclip" size={13} color={colors.ink500} />
              <T s={12} c={colors.ink700} truncate style={styles.flex1}>{name}</T>
            </View>
          ))}
          <Btn size="sm" variant="outline" icon="upload" disabled={busy === draftKey(r, item)} onPress={() => { upload(r, item); }}>
            {busy === draftKey(r, item) ? 'Uploading…' : item.kind === 'media' ? 'Add photos or videos' : 'Upload file'}
          </Btn>
        </View>
      );
    }
    return (
      <Input
        value={d.value}
        onChangeText={value => patchDraft(r, item, { value: item.kind === 'number' ? value.replace(/[^\d.]/g, '') : value })}
        keyboardType={item.kind === 'number' ? 'decimal-pad' : 'default'}
        placeholder={item.kind === 'date' ? 'YYYY-MM-DD' : 'Your answer'}
        maxLength={item.kind === 'date' ? 10 : 2000}
      />
    );
  };

  return (
    <Screen>
      <TopBar onBack={back} title="Requests from Builtglory" sub={String(ctx?.title || '')} />
      <View style={styles.body}>
        {err ? <T s={12} c={colors.rose600}>{err}</T> : null}
        {loading ? (
          <View style={styles.load}><ActivityIndicator color={colors.brand600} /></View>
        ) : !requests.length ? (
          <EmptyState icon="inbox" title="No requests" body="When Builtglory needs details or documents from you, they appear here." />
        ) : requests.map(r => {
          const open = r.items.some(editable);
          return (
            <Card key={r._id} pad={16}>
              <View style={styles.head}>
                <T s={14} w={700} style={styles.flex1}>{r.title}</T>
                <Badge color={(STATUS[r.status] || STATUS.submitted)[1]}>{(STATUS[r.status] || STATUS.submitted)[0]}</Badge>
              </View>
              {r.message ? <T s={12.5} c={colors.ink600} style={styles.mt4}>{r.message}</T> : null}
              {r.createdAt ? <T s={11} c={colors.ink400} style={styles.mt4}>{r.referenceId} · {formatDayTime(new Date(r.createdAt).getTime())}</T> : null}
              <View style={styles.items}>
                {r.items.map(item => (
                  <View key={item.key} style={styles.item}>
                    <View style={styles.head}>
                      <T s={13} w={600} style={styles.flex1}>{item.label}{item.required ? '' : ' (optional)'}</T>
                      <Badge color={(STATUS[item.status] || STATUS.submitted)[1]}>{(STATUS[item.status] || STATUS.submitted)[0]}</Badge>
                    </View>
                    {item.helpText ? <T s={11.5} c={colors.ink500}>{item.helpText}</T> : null}
                    {item.status === 'rejected' && item.reviewNote ? <T s={12} c={colors.rose600}>{item.reviewNote}</T> : null}
                    {editable(item) ? (
                      <Field>{renderInput(r, item)}</Field>
                    ) : item.value ? (
                      <T s={12.5} c={colors.ink700}>{item.value}</T>
                    ) : item.documentIds.length ? (
                      <T s={12} c={colors.ink500}>{item.documentIds.length} file{item.documentIds.length > 1 ? 's' : ''} sent</T>
                    ) : null}
                  </View>
                ))}
              </View>
              {open && (
                <Btn full style={styles.mt12} disabled={busy !== null} onPress={() => { submit(r); }}>
                  {busy === r._id ? 'Sending…' : 'Send to Builtglory'}
                </Btn>
              )}
            </Card>
          );
        })}
        {!entityId ? (
          <Pressable onPress={back}><T s={12.5} c={colors.brand600}>Open this from your deal or listing.</T></Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  body: { paddingHorizontal: 16, paddingBottom: 96, gap: 12 },
  load: { paddingVertical: 60, alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mt4: { marginTop: 4 },
  mt12: { marginTop: 12 },
  gap6: { gap: 6 },
  items: { marginTop: 12, gap: 12 },
  item: { gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.ink100 },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
