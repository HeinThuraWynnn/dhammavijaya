import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { digestStringAsync, CryptoDigestAlgorithm, getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openAuthSessionAsync } from 'expo-web-browser';
import { localDay, colors, radii, spacing, touchTargets, typography } from '@repo/shared';

import { importGuestDay } from './storage';

type StoredSession = { token: string; importDay?: string };

async function storedSession(): Promise<StoredSession | null> {
  const raw = await SecureStore.getItemAsync(sessionKey);
  if (!raw) return null;
  return raw.startsWith('{') ? JSON.parse(raw) : { token: raw };
}

async function finishImport(session: StoredSession, account: Account) {
  if (!session.importDay) return;
  await importGuestDay(account.id, session.importDay);
  await SecureStore.setItemAsync(sessionKey, session.token);
}

const sessionKey = 'dhammavijaya-facebook-session';
type Provider = 'google' | 'facebook';

type Account = { id: string; display_name: string };
type Session = { account: Account | null; facebookEnabled: boolean; googleEnabled: boolean };

async function sessionInfo(origin: string, token?: string | null, signal?: AbortSignal): Promise<Session> {
  const response = await fetch(origin + '/api/v1/auth/session', {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) throw new Error('Unable to load session');
  return response.json();
}

export default function AccountEntry({ origin, children }: {
  origin: string;
  children: (account: Account | null, openAccount: () => void) => React.ReactNode;
}) {
  const [splash, setSplash] = useState(true);
  const [enter, setEnter] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [my, setMy] = useState(true);
  const label = (mm: string, en: string) => my ? mm : en;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const restoreTimeout = setTimeout(() => controller.abort(), 5000);
    const timer = setTimeout(() => { if (active) setSplash(false); }, 3000);
    void (async () => {
      const session = await storedSession();
      if (!session) return;
      const current = await sessionInfo(origin, session.token, controller.signal);
      if (!active) return;
      if (current.account) {
        await finishImport(session, current.account);
        if (active) setAccount(current.account);
      }
      else await SecureStore.deleteItemAsync(sessionKey);
    })().catch(() => {}).finally(() => {
      clearTimeout(restoreTimeout);
      if (active) setRestoring(false);
    });
    return () => { active = false; controller.abort(); clearTimeout(timer); clearTimeout(restoreTimeout); };
  }, [origin]);

  async function signIn(provider: Provider) {
    setBusy(true);
    setError('');
    try {
      const returnUrl = 'org.dhammavijaya.mobile://auth/' + provider;
      const enabled = provider === 'google' ? 'googleEnabled' : 'facebookEnabled';
      if (!(await sessionInfo(origin))[enabled]) {
        setError('unavailable');
        return;
      }
      const verifier = Array.from(await getRandomBytesAsync(32), byte => byte.toString(16).padStart(2, '0')).join('');
      const challenge = await digestStringAsync(CryptoDigestAlgorithm.SHA256, verifier);
      const url = new URL(origin + '/api/v1/auth/' + provider);
      url.searchParams.set('mobile_challenge', challenge);
      const result = await openAuthSessionAsync(url.href, returnUrl);
      if (result.type !== 'success') return;
      if (!result.url.startsWith(returnUrl + '?')) throw new Error('Unexpected login return');
      const code = new URL(result.url).searchParams.get('code');
      if (!code) throw new Error('Login did not finish');
      const response = await fetch(url.origin + url.pathname + '/mobile/exchange', {
        method: 'POST', headers: { 'X-Login-Code': code, 'X-Login-Verifier': verifier },
      });
      if (!response.ok) throw new Error('Login exchange failed');
      const { token, newAccount } = await response.json();
      if (typeof token !== 'string') throw new Error('Login token missing');
      const session: StoredSession = { token, importDay: !account && newAccount === true ? localDay(Date.now()) : undefined };
      await SecureStore.setItemAsync(sessionKey, JSON.stringify(session));
      const current = await sessionInfo(origin, token);
      if (!current.account) throw new Error('Account not found');
      await finishImport(session, current.account);
      setAccount(current.account);
      setEnter(true);
    } catch {
      setError('failed');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError('');
    try {
      const token = (await storedSession())?.token;
      if (token) {
        const response = await fetch(origin + '/api/v1/auth/logout', {
          method: 'POST', headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Sign out failed');
      }
      await SecureStore.deleteItemAsync(sessionKey);
      setAccount(null);
    } catch {
      setError('signout');
    } finally {
      setBusy(false);
    }
  }

  if (!splash && enter) return children(account, () => { setError(''); setEnter(false); });

  return <ScrollView contentInsetAdjustmentBehavior="automatic" style={styles.screen} contentContainerStyle={styles.page}>
    <StatusBar style="dark" />
    <Image source={require('../web/public/icon-192.png')} style={styles.logo} accessible={false} />
    {splash && <View style={styles.portraitFrame}>
      <Image source={require('../web/public/sayadaw-u-pandita.jpg')} style={styles.portrait}
        accessibilityLabel="Sayadaw U Pandita" />
    </View>}
    <Text accessibilityRole="header" style={styles.title}>ဓမ္မဝိဇယ</Text>
    <Text style={styles.subtitle}>Dhamma Vijaya</Text>
    {splash ? <View style={styles.dedicationCopy}>
      <Text style={styles.descriptionEn}>In grateful remembrance of Sayadaw U Pandita,{'\n'}we offer Dhamma Vijaya as a gift of Dhamma.</Text>
      <Text style={styles.description}>ကျေးဇူးတော်ရှင် ပဏ္ဍိတာရာမ ဆရာတော်ဘုရားကြီး၏{'\n'}ဂုဏ်ကျေးဇူးတော်များကို အောက်မေ့လျက်{'\n'}ဓမ္မဒါန ဓမ္မဝိဇယ အက်ပလီကေးရှင်း</Text>
    </View> : <View style={styles.actions}>
      <Text accessibilityRole="header" style={styles.heading}>{account?.display_name ?? label('တရားအားထုတ်မှု စတင်ရန်', 'Begin practice')}</Text>
      {account ? (
        <>
          <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.primary} onPress={() => setEnter(true)}>
            <Text style={styles.primaryLabel}>{(busy || restoring) ? label('ခဏစောင့်ပါ…', 'Please wait…') : label('ဆက်သုံးမည်', 'Continue')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.outlined} onPress={() => void signOut()}>
            <Text style={styles.outlinedLabel}>{label('အကောင့်မှ ထွက်မည်', 'Sign out')}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.primary} onPress={() => setEnter(true)}>
            <Text style={styles.primaryLabel}>{label('အကောင့်မလိုဘဲ ဆက်သုံးမည်', 'Continue without account')}</Text>
          </Pressable>
          <Text style={styles.note}>{label('မှတ်တမ်းများကို ဤစက်ထဲတွင်သာ သိမ်းဆည်းထားပါမည်။', 'Practice and merit records remain stored locally on this device.')}</Text>
          <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.outlined}
            onPress={() => void signIn('google')}>
            <Text style={styles.outlinedLabel}>{(busy || restoring) ? label('ခဏစောင့်ပါ…', 'Please wait…') : label('Google ဖြင့် ဝင်မည်', 'Continue with Google')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.outlined}
            onPress={() => void signIn('facebook')}>
            <Text style={styles.outlinedLabel}>{label('Facebook ဖြင့် ဝင်မည်', 'Continue with Facebook')}</Text>
          </Pressable>
        </>
      )}
      {error !== '' && <Text accessibilityRole="alert" style={styles.errorText}>{error === 'unavailable'
        ? label('ဤဝန်ဆောင်မှုဖြင့် ဝင်ရောက်မှုကို ဖွင့်မထားသေးပါ။', 'This login method is unavailable.')
        : error === 'signout' ? label('အကောင့်မှ ထွက်၍ မရပါ။ ပြန်စမ်းပါ။', 'Unable to sign out. Try again.')
          : label('အကောင့်ဝင်၍ မရပါ။ ပြန်စမ်းပါ။', 'Sign-in failed. Try again.')}</Text>}
      <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => setMy(!my)}>
        <Text style={styles.secondaryLabel}>{my ? 'English' : 'မြန်မာ'}</Text>
      </Pressable>
    </View>}
  </ScrollView>;
}

const androidTop = Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 24) : 0;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgCanvas },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[6] + androidTop,
    paddingBottom: spacing[8],
    gap: spacing[3],
  },
  logo: { width: 56, height: 56 },
  portraitFrame: {
    padding: spacing[2],
    backgroundColor: colors.bgSurface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  portrait: { width: 156, height: 228, borderRadius: radii.lg },
  dedicationCopy: { gap: spacing[3], marginTop: spacing[2], maxWidth: 340 },
  title: { fontSize: 26, lineHeight: 40, color: colors.inkPrimary, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 16, lineHeight: 24, color: colors.inkSecondary },
  descriptionEn: { ...typography.caption, color: colors.inkSecondary, textAlign: 'center' },
  description: { ...typography.bodySmall, color: colors.inkSecondary, textAlign: 'center' },
  heading: { ...typography.h2, fontWeight: '700', color: colors.inkPrimary, textAlign: 'center' },
  actions: { gap: spacing[3], width: '100%', maxWidth: 360, marginTop: spacing[5] },
  note: { ...typography.caption, color: colors.inkMuted, textAlign: 'center' },
  primary: {
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.md,
    justifyContent: 'center',
  },
  primaryLabel: { ...typography.body, lineHeight: 24, fontWeight: '700', color: colors.inkInverse, textAlign: 'center' },
  outlined: {
    minHeight: touchTargets.min,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderControl,
    borderRadius: radii.md,
    justifyContent: 'center',
  },
  outlinedLabel: { ...typography.bodySmall, lineHeight: 24, fontWeight: '600', color: colors.inkPrimary, textAlign: 'center' },
  secondary: { minHeight: touchTargets.min, padding: spacing[2], justifyContent: 'center' },
  secondaryLabel: { ...typography.bodySmall, fontWeight: '600', color: colors.accentPrimary, textAlign: 'center' },
  errorText: { ...typography.bodySmall, color: colors.statusDanger, textAlign: 'center' },
});
