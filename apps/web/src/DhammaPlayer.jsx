import React, { useEffect, useState } from 'react';
import { createCatalogClient, hostedApiOrigin } from '@repo/shared';

const android = location.hostname === 'appassets.androidplatform.net';
const catalog = createCatalogClient(android ? hostedApiOrigin : location.origin);

export function Talks({ my, onPreview, onRecord }) {
  const [rows,setRows] = useState([]);
  const [failed,setFailed] = useState(false);
  const [attempt,retry] = useState(0);
  const [loading,setLoading] = useState(true);
  const [recording, setRecording] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false); setLoading(true);
    catalog.youtube({ signal: controller.signal }).then(items => {
      if (!controller.signal.aborted) setRows(items);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  },[attempt]);
  return <section className="panel talks"><h2>{my ? 'တရားနာရန်' : 'Dhamma talks'}</h2>
    {rows.map(row => <div key={row.id} className="listening-entry-wrap"><button className="listening-entry" onClick={() => onPreview(row)}>
      <small>YouTube · {row.kind}</small><strong>{row.title}</strong><span aria-hidden="true">›</span>
    </button><button type="button" disabled={recording === row.id} onClick={async () => { setRecording(row.id); try { await onRecord?.(row); } finally { setRecording(null); } }}>{recording === row.id ? (my ? 'သိမ်းနေသည်…' : 'Saving…') : (my ? 'တရားနာပြီး မှတ်ရန်' : 'Record listening')}</button></div>)}
    {loading && <p role="status">{my ? 'ဖွင့်နေသည်…' : 'Loading…'}</p>}
    {!loading && !failed && !rows.length && <p>{my ? 'တရားတော် မရှိသေးပါ။' : 'No published talks yet.'}</p>}
    {failed && <button onClick={() => retry(attempt+1)}>{my ? 'စာရင်း ပြန်ဖွင့်ရန်' : 'Retry loading talks'}</button>}
  </section>;
}

export function FloatingPlayer({item, close, my}) {
  const [play,setPlay] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const [minimized,setMinimized] = useState(false);
  const id = encodeURIComponent(item.youtube_id);
  const list = item.kind === 'channel' ? 'UU' + id.slice(2) : id;
  const video = item.kind === 'video';
  const embed = video ? '/embed/' + id + '?' : '/embed/videoseries?list=' + list + '&';
  const original = video ? 'watch?v=' + id : item.kind === 'channel' ? 'channel/' + id : 'playlist?list=' + id;
  if (minimized) return <aside className="floating-talk floating-talk-mini" aria-label={item.title}>
    <button className="mini-play" onClick={() => setMinimized(false)} aria-label={my ? 'Player ပြန်ဖွင့်ရန်' : 'Show player'}>
      {play ? '▶' : '▶'}
    </button>
    <strong lang={/\p{Script=Myanmar}/u.test(item.title) ? "my" : undefined}>{item.title}</strong>
    <button onClick={close} aria-label={my ? 'ပိတ်ရန်' : 'Close player'}>×</button>
  </aside>;
  return <aside className={'floating-talk' + (expanded ? ' expanded' : '')} aria-label={item.title}>
    <header><strong lang={/\p{Script=Myanmar}/u.test(item.title) ? "my" : undefined}>{item.title}</strong><button onClick={()=>setExpanded(!expanded)} aria-label={my ? 'အရွယ်ပြောင်းရန်' : 'Resize player'}>{expanded ? '−' : '+'}</button>
      <button onClick={()=>setMinimized(true)} aria-label={my ? 'အသေးချုံ့ရန်' : 'Minimize player'}>−</button>
      <button onClick={close} aria-label={my ? 'ပိတ်ရန်' : 'Close player'}>×</button></header>
    {play ? <iframe title={item.title} src={'https://www.youtube-nocookie.com'+embed+'autoplay=1&playsinline=1'}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> :
      <button className="talk-preview" onClick={()=>setPlay(true)}>{my ? '▶ တရားနာမယ်' : '▶ Play talk'}</button>}
    <a href={'https://www.youtube.com/'+original} target="_blank" rel="noreferrer">{my ? 'YouTube တွင် ဖွင့်ရန်' : 'Open on YouTube'}</a>
  </aside>;
}
