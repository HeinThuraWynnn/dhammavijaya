import GlassButton from './GlassButton';
import LanguageToggle, { type Language } from './LanguageToggle';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { digestStringAsync, CryptoDigestAlgorithm, getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { coolDownAsync, openAuthSessionAsync, openBrowserAsync, warmUpAsync } from 'expo-web-browser';
import * as Updates from 'expo-updates';
import NetInfo from '@react-native-community/netinfo';
import { localDay, colors, radii, spacing, touchTargets, typography } from '@repo/shared';

import { ProviderMark } from './ProviderMark';
import { importGuestDay } from './storage';

type StoredSession = { token: string; importDay?: string };
type CachedAccount = Account;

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

const welcome = {
  my: { heading: 'တရားအားထုတ်မှု စတင်ရန်', hint: 'စိတ်အေးချမ်းစွာ အားထုတ်ကြပါစို့။', or: 'သို့မဟုတ်', guest: 'အကောင့်မလိုဘဲ ဆက်သုံးမည်', note: 'မှတ်တမ်းများကို ဤစက်ထဲတွင်သာ သိမ်းဆည်းထားပါမည်။', prefix: '' },
  en: { heading: 'Begin practice', hint: 'Take a quiet moment to begin.', or: 'or', guest: 'Guest', prefix: 'Continue as ', note: 'Practice and merit records remain stored locally on this device.' },
};
function signupDay() { return localDay(Date.now()); }

const sessionKey = 'dhammavijaya-facebook-session';
const accountCacheKey = 'dhammavijaya-cached-account';
type Provider = 'google' | 'facebook';
const providers = ['google', 'facebook'] as const;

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

export default function AccountEntry({ origin, children, language, setLanguage }: {
  origin: string;
  language: Language;
  setLanguage: (language: Language) => void;
  children: (account: Account | null, openAccount: () => void) => React.ReactNode;
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const compact = windowHeight < 760;
  const portraitHeight = Math.min(windowHeight * 0.34, windowWidth * 0.75 * (925 / 633), 280);
  const [showDedication, setShowDedication] = useState(true);
  const [showAccount, setShowAccount] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [verificationUnavailable, setVerificationUnavailable] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signingIn = useRef(false);
  const [activeProvider, setActiveProvider] = useState<Provider | null>(null);
  const splash = showDedication || restoring;
  const my = language === 'my';
  const label = (mm: string, en: string) => my ? mm : en;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const restoreTimeout = setTimeout(() => controller.abort(), 5000);
    const timer = setTimeout(() => { if (active) setShowDedication(false); }, 3000);
    void (async () => {
      const session = await storedSession();
      if (!session) return;
      try {
        const current = await sessionInfo(origin, session.token, controller.signal);
        if (!active) return;
        if (current.account) {
          await finishImport(session, current.account);
          await SecureStore.setItemAsync(accountCacheKey, JSON.stringify(current.account));
          if (active) setAccount(current.account);
        } else {
          await SecureStore.deleteItemAsync(sessionKey);
          await SecureStore.deleteItemAsync(accountCacheKey);
        }
      } catch {
        const network = await NetInfo.fetch().catch(() => null);
        if (network?.isConnected === false || network?.isInternetReachable === false || controller.signal.aborted) {
          const cached = await SecureStore.getItemAsync(accountCacheKey);
          if (active && cached) {
            setAccount(JSON.parse(cached) as CachedAccount);
            setVerificationUnavailable(true);
          }
        }
      }
    })().catch(() => {}).finally(() => {
      clearTimeout(restoreTimeout);
      if (active) setRestoring(false);
    });
    return () => { active = false; controller.abort(); clearTimeout(timer); clearTimeout(restoreTimeout); };
  }, [origin]);

  useEffect(() => {
    if (!Updates.isEnabled || __DEV__) return;
    let active = true;
    void (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!active || !check.isAvailable) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (active && fetched.isNew) await Updates.reloadAsync();
      } catch {
        // Keep the embedded app available if the update service is unreachable.
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || splash || account || !showAccount) return;
    const warmed = warmUpAsync().catch(() => null);
    return () => {
      void warmed.then(result => result?.servicePackage
        ? coolDownAsync(result.servicePackage) : undefined).catch(() => {});
    };
  }, [splash, account, showAccount]);

  async function signIn(provider: Provider) {
    if (signingIn.current) return;
    signingIn.current = true;
    setActiveProvider(provider);
    setBusy(true);
    setError('');
    try {
      const returnUrl = 'org.dhammavijaya.mobile://auth/' + provider;
      const enabled = provider === 'google' ? 'googleEnabled' : 'facebookEnabled';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const availability = await sessionInfo(origin, undefined, controller.signal)
        .finally(() => clearTimeout(timeout));
      if (!availability[enabled]) {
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
      const params = new URL(result.url).searchParams;
      if (params.get('result') === 'cancelled') return;
      const code = params.get('code');
      if (!code) throw new Error('Login did not finish');
      const response = await fetch(url.origin + url.pathname + '/mobile/exchange', {
        method: 'POST', headers: { 'X-Login-Code': code, 'X-Login-Verifier': verifier },
      });
      if (!response.ok) throw new Error('Login exchange failed');
      const { token, newAccount } = await response.json();
      if (typeof token !== 'string') throw new Error('Login token missing');
      const session: StoredSession = { token, importDay: !account && newAccount === true ? signupDay() : undefined };
      await SecureStore.setItemAsync(sessionKey, JSON.stringify(session));
      const current = await sessionInfo(origin, token);
      if (!current.account) throw new Error('Account not found');
      await finishImport(session, current.account);
      await SecureStore.setItemAsync(accountCacheKey, JSON.stringify(current.account));
      setAccount(current.account);
      setVerificationUnavailable(false);
      setShowAccount(false);
    } catch {
      setError('failed');
    } finally {
      signingIn.current = false;
      setActiveProvider(null);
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
      await SecureStore.deleteItemAsync(accountCacheKey);
      setAccount(null);
      setVerificationUnavailable(false);
    } catch {
      setError('signout');
    } finally {
      setBusy(false);
    }
  }

  if (!splash && !showAccount) return children(account, () => { setError(''); setShowAccount(true); });

  const copy = welcome[my ? 'my' : 'en'];
  return <SafeAreaView style={styles.safeScreen}>
  <ScrollView alwaysBounceVertical={false} contentInsetAdjustmentBehavior="never" style={styles.screen} contentContainerStyle={[styles.page, compact && styles.compactPage, splash && styles.splashPage, !splash && styles.loginPage]}>
    <StatusBar style="dark" />
    {!splash && <View style={styles.languageControl}>
      <LanguageToggle language={language} onChange={setLanguage} />
    </View>}
    <View style={[splash ? styles.splashBrand : styles.brand, compact && styles.compactBrand]}>
    <Image source={require('../web/site-assets/icon-192.png')} style={[styles.logo, compact && styles.compactLogo]} accessible={false} />
    {splash && <View style={styles.portraitFrame}>
      <Image source={require('../web/site-assets/sayadaw-u-pandita.jpg')} style={[styles.portrait, { height: portraitHeight }]}
        resizeMode="contain"
        accessibilityLabel="Sayadaw U Pandita" />
    </View>}
    <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]}>ဓမ္မဝိဇယ</Text>
    <Text style={styles.subtitle}>Dhamma Vijaya</Text>
    {!splash && <>
      <Text accessibilityRole="header" style={[styles.heading, styles.welcomeHeading]}>{account?.display_name ?? copy.heading}</Text>
      {!account && <Text style={styles.note}>{copy.hint}</Text>}
    </>}
    </View>
    {!splash && verificationUnavailable && <Text style={styles.note}>{label('အင်တာနက်မရသဖြင့် အကောင့်ကို ယာယီအတည်မပြုနိုင်ပါ။ ဤစက်ရှိ မှတ်တမ်းများကို ဆက်ကြည့်နိုင်ပါသည်။', 'Session verification is unavailable. You can continue with this device’s local records; protected server features remain unavailable.')}</Text>}
    {splash ? <View style={[styles.dedicationCopy, compact && styles.compactSection, styles.dedicationFooter]}>
      <Text style={styles.description}>ကျေးဇူးတော်ရှင် ပဏ္ဍိတာရာမ ဆရာတော်ဘုရားကြီး၏{'\n'}ဂုဏ်ကျေးဇူးတော်များကို အောက်မေ့လျက်{'\n'}ဓမ္မဒါန ဓမ္မဝိဇယ အက်ပလီကေးရှင်း</Text>
      <Text style={styles.descriptionEn}>In grateful remembrance of Sayadaw U Pandita,{'\n'}we offer Dhamma Vijaya as a gift of Dhamma.</Text>
    </View> : <View style={[styles.actions, compact && styles.compactSection, styles.bottomActions]}>
      {account ? (
        <View style={styles.accountRow}>
          <GlassButton accessibilityRole="button" disabled={busy} style={[styles.primary, styles.accountButton]} onPress={() => setShowAccount(false)}>
            <Text style={styles.primaryLabel}>{busy ? label('ခဏစောင့်ပါ…', 'Please wait…') : label('ဆက်သုံးမည်', 'Continue')}</Text>
          </GlassButton>
          <GlassButton accessibilityRole="button" disabled={busy} style={[styles.outlined, styles.accountButton]} onPress={() => void signOut()}>
            <Text style={styles.outlinedLabel}>{label('အကောင့်မှ ထွက်မည်', 'Sign out')}</Text>
          </GlassButton>
        </View>
      ) : (
        <>
          <View style={styles.row}>
            {providers.map(provider => {
              const name = provider === 'google' ? 'Google' : 'Facebook';
              return <GlassButton key={provider} accessibilityRole="button" accessibilityLabel={my ? name + ' ဖြင့် ဝင်မည်' : 'Continue with ' + name}
                accessibilityState={{ disabled: busy, busy: activeProvider === provider }} disabled={busy}
                style={[styles.social, busy && styles.disabled]} onPress={() => void signIn(provider)}>
                <View style={styles.providerIcon}>{activeProvider === provider
                  ? <ActivityIndicator size="small" color={colors.accentPrimary} />
                  : <ProviderMark google={provider === 'google'} />}</View><Text style={styles.providerText}>{name}</Text>
              </GlassButton>;
            })}
          </View>
          <View style={styles.row}><View style={styles.line}/><Text style={styles.note}>{copy.or}</Text><View style={styles.line}/></View>
          <GlassButton accessibilityRole="button" disabled={busy} style={[styles.primary, styles.guestButton]} onPress={() => setShowAccount(false)}>
            <Text style={styles.primaryLabel}>{copy.prefix}<Text style={!my && styles.underline}>{copy.guest}</Text></Text>
          </GlassButton>
        </>
      )}
      {error !== '' && error !== 'link' && <Text accessibilityRole="alert" style={styles.errorText}>{error === 'unavailable'
        ? label('ဤဝန်ဆောင်မှုဖြင့် ဝင်ရောက်မှုကို ဖွင့်မထားသေးပါ။', 'This login method is unavailable.')
        : error === 'signout' ? label('အကောင့်မှ ထွက်၍ မရပါ။ ပြန်စမ်းပါ။', 'Unable to sign out. Try again.')
          : label('အကောင့်ဝင်၍ မရပါ။ ပြန်စမ်းပါ။', 'Sign-in failed. Try again.')}</Text>}
    </View>}
    {!splash && !account && <View style={styles.guestFooter}>
      <Text style={styles.note}>{copy.note}</Text>
    </View>}
    {!splash && <View style={styles.infoLinks}>
      {([['/about/', 'အက်ပ်အကြောင်း', 'About'], ['/privacy/', 'ကိုယ်ရေးအချက်အလက် မူဝါဒ', 'Privacy policy'], ['/data-deletion/', 'မှတ်တမ်းဖျက်ရန်', 'Data deletion']] as const).map(([path, mm, en]) => <Text key={path} accessibilityRole="link" onPress={() => { void openBrowserAsync('https://dhammavijaya.dhammavijaya.workers.dev' + path).catch(() => setError('link')); }} style={styles.infoLink}>{label(mm, en)}</Text>)}
      {error === 'link' && <Text accessibilityRole="alert" style={styles.errorText}>{label('စာမျက်နှာ ဖွင့်၍မရပါ။', 'Unable to open this page.')}</Text>}
    </View>}
  </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgCanvas },
  safeScreen: { flex: 1, backgroundColor: colors.bgCanvas },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    gap: spacing[3],
  },
  compactPage: { justifyContent: 'space-between', gap: spacing[2], paddingHorizontal: spacing[4] },
  loginPage: { justifyContent: 'flex-start', paddingTop: spacing[4], paddingBottom: spacing[4] },
  accountRow: { flexDirection: 'row', gap: spacing[3] },
  accountButton: { flex: 1, minWidth: 0 },
  bottomActions: { marginTop: 'auto', paddingTop: spacing[4] },
  guestFooter: { paddingTop: spacing[6], width: '100%', maxWidth: 360 },
  infoLinks: { width: '100%', maxWidth: 360, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing[3], paddingTop: spacing[4] },
  infoLink: { ...typography.caption, color: colors.inkSecondary, textDecorationLine: 'underline', paddingVertical: spacing[2] },
  logo: { width: 96, height: 96 },
  brand: { alignItems: 'center', justifyContent: 'center', paddingVertical: 18, gap: 4 },
  languageControl: { alignSelf: 'flex-end' },
  splashPage: { justifyContent: 'flex-start', paddingTop: spacing[5], paddingBottom: spacing[4] },
  splashBrand: { alignItems: 'center', gap: 8 },
  compactBrand: { paddingVertical: spacing[1], gap: 2 },
  compactLogo: { width: 72, height: 72 },
  compactTitle: { fontSize: 22, lineHeight: 44 },
  welcomeHeading: { marginTop: 28 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  line: { flex: 1, height: 1, backgroundColor: colors.borderSubtle },
  social: { flex: 1, minHeight: 54, padding: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.bgSurface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  disabled: { opacity: 0.65 },
  providerIcon: { width: 24, alignItems: 'center', justifyContent: 'center' },
  providerText: { flexShrink: 1, ...typography.bodySmall, fontWeight: '600', color: colors.inkPrimary },
  underline: { textDecorationLine: 'underline' },
  portraitFrame: {
    marginTop: spacing[3],
    padding: spacing[2],
    backgroundColor: colors.bgSurface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  portrait: { aspectRatio: 633 / 925, borderRadius: radii.lg },
  dedicationCopy: { gap: spacing[2], maxWidth: 340 },
  dedicationFooter: { marginTop: 'auto', paddingTop: spacing[4] },
  compactSection: { marginTop: spacing[1], gap: spacing[2] },
  title: { fontSize: 26, lineHeight: 52, color: colors.inkPrimary, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 16, lineHeight: 32, color: colors.inkSecondary },
  descriptionEn: { ...typography.caption, fontSize: 12, lineHeight: 20, color: colors.inkSecondary, textAlign: 'center' },
  description: { ...typography.bodySmall, fontSize: 13, lineHeight: 24, color: colors.inkSecondary, textAlign: 'center' },
  heading: { ...typography.h2, fontWeight: '700', color: colors.inkPrimary, textAlign: 'center' },
  actions: { gap: spacing[3], width: '100%', maxWidth: 360, marginTop: spacing[5] },
  note: { ...typography.caption, color: colors.inkMuted, textAlign: 'center' },
  guestButton: { alignSelf: 'center', paddingHorizontal: spacing[5] },
  primary: {
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.accentPrimary,
    borderRadius: radii.md,
    justifyContent: 'center',
  },
  primaryLabel: { ...typography.body, fontWeight: '700', color: colors.inkInverse, textAlign: 'center' },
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
  outlinedLabel: { ...typography.bodySmall, fontWeight: '600', color: colors.inkPrimary, textAlign: 'center' },
  errorText: { ...typography.bodySmall, color: colors.statusDanger, textAlign: 'center' },
});
