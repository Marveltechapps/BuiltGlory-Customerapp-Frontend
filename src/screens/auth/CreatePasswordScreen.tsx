import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError } from '../../api';
import { Screen, TopBar } from '../../components/layout/Screen';
import { Field, Input } from '../../components/ui/Field';
import { SolidBtn } from '../../components/ui/SolidBtn';
import { T } from '../../components/ui/T';
import { session, updateUser } from '../../lib/session';
import type { ScreenProps } from '../../navigation/types';
import * as meService from '../../services/me.service';
import { colors } from '../../theme';

function strong(value: string): boolean {
  return value.length >= 8 && (/[A-Z]/.test(value) || /\d/.test(value));
}

function apiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.details?.[0]?.message || error.message || 'Could not save the password.';
  if (error instanceof Error && error.message) return error.message;
  return 'Could not save the password.';
}

/** S-05b First password for a new account, shown after profile setup. */
export function CreatePasswordScreen({ onNext, jump }: ScreenProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mismatch = confirm.length > 0 && confirm !== password;
  const valid = strong(password) && password === confirm;

  const finish = () => {
    if (session.authMode === 'signup') onNext();
    else jump('home');
  };

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      await meService.setPassword(password);
      await updateUser({ ...(session.user ?? {}), hasPassword: true });
      finish();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <TopBar title="Create Password" />
      <View style={styles.px6}>
        <T s={13} c={colors.ink500} align="center" style={styles.mb24}>
          Choose a password so you can sign in without waiting for a code.
        </T>
        <View style={styles.gap12}>
          <Field label="Password" required hint="At least 8 characters, with a number or a capital letter">
            <Input icon="lock" secureTextEntry value={password} onChangeText={setPassword} placeholder="Create a password" />
          </Field>
          <Field label="Confirm password" required>
            <Input icon="lock" secureTextEntry value={confirm} onChangeText={setConfirm} placeholder="Re-enter password" />
            {mismatch ? <T s={11} c={colors.rose500} style={styles.mt6}>Passwords don't match</T> : null}
          </Field>
        </View>
        {error ? <T s={12} c={colors.rose600} style={styles.mt8}>{error}</T> : null}
        <SolidBtn onPress={() => void save()} disabled={!valid || busy} style={styles.mt24}>
          {busy ? 'Saving…' : 'Save password'}
        </SolidBtn>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  px6: { paddingHorizontal: 24 },
  mb24: { marginBottom: 24 },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt24: { marginTop: 24 },
  gap12: { gap: 12 },
});
