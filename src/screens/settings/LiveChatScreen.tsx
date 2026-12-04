import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '../../components/icons/Icon';
import { Screen, TopBar } from '../../components/layout/Screen';
import { T } from '../../components/ui/T';
import type { ScreenProps } from '../../navigation/types';
import { connectSocket, joinSupportTicket, leaveSupportTicket } from '../../services/socket.service';
import * as support from '../../services/support.service';
import type { SupportTicketApi } from '../../services/support.service';
import { colors, type } from '../../theme';
import { errorMessage } from '../../utils/errorMessage';

type Line = { key: string; me: boolean; text: string; at: string };

function linesOf(ticket: SupportTicketApi): Line[] {
  return [
    { key: 'first', me: true, text: ticket.message, at: String(ticket.createdAt || '') },
    ...(ticket.responses || []).map((r, i) => ({
      key: r._id || `r${i}`,
      me: r.responderType !== 'admin' && r.responderType !== 'system',
      text: r.message,
      at: r.createdAt || '',
    })),
  ];
}

function clock(at: string): string {
  if (!at) return '';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Live support thread. Opens the existing chat or starts one on the first message. */
export function LiveChatScreen({ back }: ScreenProps) {
  const [ticket, setTicket] = useState<SupportTicketApi | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<ScrollView>(null);
  const ticketId = ticket?._id;

  const apply = useCallback((next: SupportTicketApi | null) => {
    if (next?._id) setTicket(next);
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    support.getLiveChat(ac.signal)
      .then(found => { if (!ac.signal.aborted) setTicket(found); })
      .catch(e => { if (!ac.signal.aborted) setErr(errorMessage(e)); })
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!ticketId) return undefined;
    support.markTicketRead(ticketId).catch(() => undefined);
    let socket: ReturnType<typeof connectSocket> | null = null;
    const onTicket = (payload: { ticket?: SupportTicketApi }) => {
      if (payload?.ticket && String(payload.ticket._id) === String(ticketId)) setTicket(payload.ticket);
    };
    try {
      socket = connectSocket();
      socket.on('support:message:new', onTicket);
      socket.on('support:ticket_updated', onTicket);
      void joinSupportTicket(ticketId);
    } catch {
      /* REST polling still delivers replies when the socket cannot connect. */
    }
    const poll = setInterval(() => {
      support.getLiveChat().then(apply).catch(() => undefined);
    }, 6000);
    return () => {
      clearInterval(poll);
      socket?.off('support:message:new', onTicket);
      socket?.off('support:ticket_updated', onTicket);
      if (socket) void leaveSupportTicket(ticketId).catch(() => undefined);
    };
  }, [ticketId, apply]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setBusy(true);
    setErr('');
    setDraft('');
    try {
      let next = ticket
        ? await support.replyToTicket(ticket._id, { message: text })
        : await support.startLiveChat({ message: text, category: 'general', subject: 'Live chat' });
      const latest = next.responses?.at(-1)?.message ?? next.message;
      if (!ticket && latest !== text) {
        next = await support.replyToTicket(next._id, { message: text });
      }
      setTicket(next);
    } catch (e) {
      setDraft(text);
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const lines = ticket ? linesOf(ticket) : [];
  return (
    <Screen
      fill
      scrollEnabled={false}
      footer={
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Message support…"
            placeholderTextColor={colors.ink400}
            style={styles.input}
            editable={!busy}
            onSubmitEditing={() => void send()}
            returnKeyType="send"
          />
          <Pressable
            onPress={() => void send()}
            disabled={!draft.trim() || busy}
            accessibilityLabel="Send"
            style={[styles.send, draft.trim() ? styles.sendOn : styles.sendOff]}>
            <Icon name="send" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      }>
      <TopBar onBack={back} title="Live Chat" sub={ticket?.referenceId ? `Connected · ${ticket.referenceId}` : 'We typically reply in a few minutes'} />
      <ScrollView
        ref={end}
        style={styles.flex1}
        contentContainerStyle={styles.thread}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => end.current?.scrollToEnd({ animated: true })}>
        {loading ? <ActivityIndicator color={colors.brand600} style={styles.pad} /> : null}
        {err ? <T s={12.5} c={colors.rose600} align="center">{err}</T> : null}
        {!loading && !lines.length ? (
          <T s={13} c={colors.ink500} align="center" style={styles.pad}>Ask us anything about enquiries, visits, listings or payments.</T>
        ) : null}
        {lines.map(m => (
          <View key={m.key} style={[styles.row, { justifyContent: m.me ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.bubble, m.me ? styles.mine : styles.theirs]}>
              <T s={13.5} c={m.me ? colors.white : colors.ink900}>{m.text}</T>
              {m.at ? <T s={10} c={m.me ? 'rgba(255,255,255,0.7)' : colors.ink400} style={styles.time}>{clock(m.at)}</T> : null}
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  thread: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  pad: { paddingVertical: 28 },
  row: { flexDirection: 'row' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: colors.brand600, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink200, borderBottomLeftRadius: 4 },
  time: { marginTop: 4, textAlign: 'right' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.ink100,
  },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.ink50,
    ...type(14),
    color: colors.ink900,
  },
  send: { width: 48, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  sendOn: { backgroundColor: colors.brand600 },
  sendOff: { backgroundColor: colors.ink200 },
});
