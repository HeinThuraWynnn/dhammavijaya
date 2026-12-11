import React, { useEffect, useState } from 'react';

const appAsset = (path) => `${import.meta.env.BASE_URL}${path}`;

function ProviderMark({ provider }) {
  if (provider === 'google') return <svg className="provider-mark" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.42h11a9.42 9.42 0 0 1-4.08 6.17v5.12h6.61c3.86-3.56 6.08-8.8 6.08-14.79Z"/><path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.53-4.95l-6.61-5.12c-1.83 1.23-4.17 1.97-6.92 1.97-5.33 0-9.85-3.6-11.47-8.44H5.71v5.28A20.45 20.45 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.53 27.46a12 12 0 0 1 0-7.32v-5.28H5.71a20 20 0 0 0 0 17.88Z"/><path fill="#EA4335" d="M24 11.7c3 0 5.68 1.03 7.8 3.06l5.84-5.84A19.6 19.6 0 0 0 24 3.8 20.45 20.45 0 0 0 5.71 14.86l6.82 5.28C14.15 15.3 18.67 11.7 24 11.7Z"/></svg>;
  return <svg className="provider-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.875 11.855V15.47H7.078V12h3.047V9.356c0-3.008 1.792-4.669 4.533-4.669 1.313 0 2.686.235 2.686.235v2.953h-1.513c-1.49 0-1.956.925-1.956 1.875V12h3.328l-.532 3.47h-2.796v8.385A12 12 0 0 0 24 12Z"/></svg>;
}

export default function FacebookAccount({ my }) {
  const [session, setSession] = useState(null);
  const [guest, setGuest] = useState(false);
  const result = new URLSearchParams(location.search).get('login');
  useEffect(() => {
    if (location.hostname === 'appassets.androidplatform.net') return;
    const controller = new AbortController();
    fetch('/api/v1/auth/session', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : null).then(setSession).catch(() => {});
    return () => controller.abort();
  }, []);
  const labels = my ? { account: 'အကောင့်', heading: 'တရားအားထုတ်မှု စတင်ရန်', hint: 'စိတ်အေးချမ်းစွာ အားထုတ်ကြပါစို့။', or: 'သို့မဟုတ်', guest: 'အကောင့်မလိုဘဲ ဆက်သုံးမည်', note: 'မှတ်တမ်းများကို ဤစက်ထဲတွင်သာ သိမ်းဆည်းထားပါမည်။', signout: 'အကောင့်မှ ထွက်မယ်', google: 'Google ဖြင့် ဝင်မည်', facebook: 'Facebook ဖြင့် ဝင်မည်' } : { account: 'Account', heading: 'Begin practice', hint: 'Take a quiet moment to begin.', or: 'or', guest: 'Continue as Guest', note: 'Practice and merit records remain stored locally on this device.', signout: 'Sign out', google: 'Continue with Google', facebook: 'Continue with Facebook' };
  return <section className="account-entry panel" aria-label={labels.account}>
    <div className="account-brand"><img src={appAsset('icon-192.png')} alt="" width="64" height="64" /><div><strong>ဓမ္မဝိဇယ</strong><span>Dhamma Vijaya</span></div></div>
    {session?.account ? <form method="post" action="/api/v1/auth/logout" className="account-signed-in"><span>{session.account.display_name}</span><button type="submit">{labels.signout}</button></form> : session?.facebookEnabled || session?.googleEnabled ? <><h2>{labels.heading}</h2><p className="account-hint">{labels.hint}</p>{!guest && <><div className="account-providers">{session.googleEnabled && <a href="/api/v1/auth/google"><ProviderMark provider="google" />{labels.google}</a>}{session.facebookEnabled && <a href="/api/v1/auth/facebook"><ProviderMark provider="facebook" />{labels.facebook}</a>}</div><div className="account-divider"><span />{labels.or}<span /></div></>}<button type="button" className="account-guest" onClick={() => setGuest(true)}>{my ? labels.guest : <>Continue as <u>Guest</u></>}</button><p className="account-note">{labels.note}</p></> : <p className="account-note">{my ? 'ဧည့်သည်အဖြစ် အသုံးပြုနေပါသည်။' : 'Using guest access on this device.'}</p>}
    {['failed', 'cancelled'].includes(result) && <p role="status">{my ? 'အကောင့်ဝင်ရောက်မှု မပြီးပါ။ ပြန်စမ်းနိုင်ပါတယ်။' : 'Sign-in did not finish. You can try again.'}</p>}
    <nav className="account-info-links" aria-label={my ? 'အချက်အလက်' : 'Information'}>
      <a href="/about/">{my ? 'အက်ပ်အကြောင်း' : 'About'}</a>
      <a href="/privacy/">{my ? 'ကိုယ်ရေးအချက်အလက် မူဝါဒ' : 'Privacy policy'}</a>
      <a href="/data-deletion/">{my ? 'မှတ်တမ်းဖျက်ရန်' : 'Data deletion'}</a>
    </nav>
  </section>;
}
