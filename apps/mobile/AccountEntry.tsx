import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { digestStringAsync, CryptoDigestAlgorithm, getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openAuthSessionAsync } from 'expo-web-browser';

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
      const token = await SecureStore.getItemAsync(sessionKey);
      if (!token) return;
      const current = await sessionInfo(origin, token, controller.signal);
      if (!active) return;
      if (current.account) setAccount(current.account);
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
      const { token } = await response.json();
      if (typeof token !== 'string') throw new Error('Login token missing');
      const current = await sessionInfo(origin, token);
      if (!current.account) throw new Error('Account not found');
      await SecureStore.setItemAsync(sessionKey, token);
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
      const token = await SecureStore.getItemAsync(sessionKey);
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
    {splash && <Image source={require('../web/public/sayadaw-u-pandita.jpg')} style={styles.portrait}
      accessibilityLabel="Sayadaw U Pandita" />}
    <Text accessibilityRole="header" style={styles.title}>ဓမ္မဝိဇယ</Text>
    <Text style={styles.subtitle}>Dhamma Vijaya</Text>
    {splash ? <Text style={styles.description}>ကျေးဇူးတော်ရှင် ပဏ္ဍိတာရာမ ဆရာတော်ဘုရားကြီး၏{'\n'}ဂုဏ်ကျေးဇူးတော်များကို အောက်မေ့လျက်{'\n'}ဓမ္မဒါန ဓမ္မဝိဇယ အက်ပလီကေးရှင်း</Text> : <View style={styles.actions}>
      <Text accessibilityRole="header" style={styles.heading}>{account?.display_name ?? label('အကောင့် ဝင်ရန်', 'Sign in')}</Text>
      <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.primary}
        onPress={account ? () => setEnter(true) : () => void signIn('facebook')}>
        <Text style={styles.primaryLabel}>{(busy || restoring) ? label('ခဏစောင့်ပါ…', 'Please wait…') : account
          ? label('ဆက်သုံးမယ်', 'Continue') : label('Facebook ဖြင့် ဝင်မယ်', 'Continue with Facebook')}</Text>
      </Pressable>
      {!account && <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.secondary}
        onPress={() => void signIn('google')}>
        <Text style={styles.secondaryLabel}>{label('Google ဖြင့် ဝင်မယ်', 'Continue with Google')}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" disabled={busy || restoring} style={styles.secondary}
        onPress={account ? () => void signOut() : () => setEnter(true)}>
        <Text style={styles.secondaryLabel}>{account ? label('အကောင့်မှ ထွက်မယ်', 'Sign out')
          : label('ဧည့်သည်အဖြစ် ဆက်သုံးမယ်', 'Continue as guest')}</Text>
      </Pressable>
      {error !== '' && <Text accessibilityRole="alert" style={styles.description}>{error === 'unavailable'
        ? label('ဤဝန်ဆောင်မှုဖြင့် ဝင်ရောက်မှုကို ဖွင့်မထားသေးပါ။', 'This login method is unavailable.')
        : error === 'signout' ? label('အကောင့်မှ ထွက်၍ မရပါ။ ပြန်စမ်းပါ။', 'Unable to sign out. Try again.')
          : label('အကောင့်ဝင်၍ မရပါ။ ပြန်စမ်းပါ။', 'Sign-in failed. Try again.')}</Text>}
      <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => setMy(!my)}>
        <Text style={styles.secondaryLabel}>{my ? 'English' : 'မြန်မာ'}</Text>
      </Pressable>
    </View>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8f4eb' },
  page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  logo: { width: 65, height: 65 },
  portrait: { width: 158, height: 230, borderRadius: 20 },
  title: { fontSize: 28, color: '#30271d', fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 17, color: '#665641' },
  description: { color: '#665641', textAlign: 'center', lineHeight: 24 },
  heading: { fontSize: 20, fontWeight: '700', color: '#30271d', textAlign: 'center' },
  actions: { gap: 10, width: '100%', maxWidth: 360, marginTop: 24 },
  primary: { minHeight: 52, padding: 12, backgroundColor: '#4a3d28', borderRadius: 14, justifyContent: 'center' },
  primaryLabel: { fontWeight: '700', color: '#fff9eb', textAlign: 'center' },
  secondary: { minHeight: 44, padding: 8, justifyContent: 'center' },
  secondaryLabel: { color: '#4a3d28', textAlign: 'center' },
});
