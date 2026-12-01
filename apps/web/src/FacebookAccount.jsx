import React, { useEffect, useState } from 'react';

export default function FacebookAccount({ my }) {
  const [session, setSession] = useState(null);
  const result = new URLSearchParams(location.search).get('login');
  useEffect(() => {
    if (location.hostname === 'appassets.androidplatform.net') return;
    const controller = new AbortController();
    fetch('/api/v1/auth/session', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(setSession)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!session?.facebookEnabled && !session?.googleEnabled && !session?.account) return null;
  return <section className="panel facebook-account" aria-label={my ? 'အကောင့်' : 'Account'}>
    {session.account ? <form method="post" action="/api/v1/auth/logout">
      <span>{session.account.display_name}</span>
      <button type="submit">{my ? 'အကောင့်မှ ထွက်မယ်' : 'Sign out'}</button>
    </form> : <>{session.facebookEnabled && <a href="/api/v1/auth/facebook">{my ? 'Facebook ဖြင့် ဝင်မယ်' : 'Continue with Facebook'}</a>}
      {session.googleEnabled && <p><a href="/api/v1/auth/google">{my ? 'Google ဖြင့် ဝင်မယ်' : 'Continue with Google'}</a></p>}
    </>}
    {['failed', 'cancelled'].includes(result) && <p role="status">
      {my ? 'အကောင့်ဝင်ရောက်မှု မပြီးပါ။ ပြန်စမ်းနိုင်ပါတယ်။' : 'Sign-in did not finish. You can try again.'}
    </p>}
  </section>;
}
