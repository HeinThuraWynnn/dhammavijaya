import React, { useEffect, useState } from 'react';
import { createCatalogClient, hostedApiOrigin } from '@repo/shared';
import { Dialog } from './ui.jsx';
import { IconNote, IconPlay } from './Icons.jsx';

const android = location.hostname === 'appassets.androidplatform.net';
const catalog = createCatalogClient(android ? hostedApiOrigin : location.origin);

export function Talks({ my, onPreview, onRecord }) {
  const [rows,setRows] = useState([]);
  const [failed,setFailed] = useState(false);
  const [attempt,retry] = useState(0);
  const [loading,setLoading] = useState(true);
  const [recording, setRecording] = useState(null);
  const [noting, setNoting] = useState(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false); setLoading(true);
    catalog.youtube({ signal: controller.signal }).then(items => {
      if (!controller.signal.aborted) setRows(items);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  },[attempt]);
  return <section className="talks" aria-label={my ? 'တရားတော်' : 'Dhamma'}>
    {rows.map(row => <article key={row.id} className="listening-entry-wrap"><div className="listening-entry-copy" lang={/\p{Script=Myanmar}/u.test(row.title) ? 'my' : undefined}>
      <small>YouTube · {row.kind}</small><strong>{row.title}</strong>
    </div><div className="talk-row-actions"><button type="button" aria-label={my ? 'ဖွင့်ရန်' : 'Play'} onClick={() => onPreview(row, () => { setNoting(row); setNote(''); setSaveFailed(false); })}><IconPlay size={22} /></button><button type="button" aria-label={my ? 'မှတ်စုရေးရန်' : 'Add note'} onClick={() => { setNoting(row); setNote(''); setSaveFailed(false); }}><IconNote size={22} /></button></div></article>)}
    {loading && <p role="status">{my ? 'ဖွင့်နေသည်…' : 'Loading…'}</p>}
    {!loading && !failed && !rows.length && <p>{my ? 'တရားတော် မရှိသေးပါ။' : 'No published talks yet.'}</p>}
    {failed && <button onClick={() => retry(attempt+1)}>{my ? 'စာရင်း ပြန်ဖွင့်ရန်' : 'Retry loading talks'}</button>}
    <Dialog className="listening-note-dialog" open={Boolean(noting)} onClose={() => setNoting(null)} title={my ? 'တရားနာမှတ်စု' : 'Listening note'} closeLabel={my ? 'ပိတ်မည်' : 'Close'}>
      <form onSubmit={async event => {
        event.preventDefault();
        if (!noting || recording) return;
        setRecording(noting.id);
        setSaveFailed(false);
        try {
          const saved = await onRecord(noting, note.trim());
          if (saved) setNoting(null);
          else setSaveFailed(true);
        } catch {
          setSaveFailed(true);
        } finally {
          setRecording(null);
        }
      }}>
        <p>{noting?.title}</p>
        <label>{my ? 'မှတ်စု' : 'Note'}<textarea maxLength="3000" value={note} onChange={event => setNote(event.target.value)} placeholder={my ? 'မှတ်သားလိုသည်များ (မဖြည့်လည်းရသည်)' : 'Write a note (optional)'} /></label>
        {saveFailed && <p role="alert">{my ? 'မှတ်တမ်း မသိမ်းနိုင်ပါ။ ပြန်စမ်းပါ။' : 'Could not save the record. Try again.'}</p>}
        <button className="primary" type="submit" disabled={recording === noting?.id}>{my ? 'သိမ်းမည်' : 'Save'}</button>
      </form>
    </Dialog>
  </section>;
}

export function FloatingPlayer({item, close, my, onNote}) {
  const [play,setPlay] = useState(true);
  const [minimized,setMinimized] = useState(false);
  const [frameLoaded,setFrameLoaded] = useState(false);
  const id = encodeURIComponent(item.youtube_id);
  const list = item.kind === 'channel' ? 'UU' + id.slice(2) : id;
  const video = item.kind === 'video';
  const embed = video ? '/embed/' + id + '?' : '/embed/videoseries?list=' + list + '&';
  const original = video ? 'watch?v=' + id : item.kind === 'channel' ? 'channel/' + id : 'playlist?list=' + id;
  return <div className={'talk-player-overlay' + (minimized ? ' is-minimized' : '')}><aside className={'floating-talk' + (minimized ? ' floating-talk-mini' : '')} aria-label={item.title}>
    <header><strong lang={/\p{Script=Myanmar}/u.test(item.title) ? 'my' : undefined}>{item.title}</strong>
      <button type="button" onClick={() => setMinimized(value => !value)} aria-label={minimized ? (my ? 'ပြန်ချဲ့ရန်' : 'Expand player') : (my ? 'အသေးချုံ့ရန်' : 'Minimize player')} title={minimized ? (my ? 'ပြန်ချဲ့ရန်' : 'Expand') : (my ? 'အသေးချုံ့ရန်' : 'Minimize')}>{minimized ? '□' : '−'}</button>
      <button type="button" onClick={close} aria-label={my ? 'ပိတ်ရန်' : 'Close player'}>×</button></header>
    {play ? <div className="talk-video-frame">
      {!frameLoaded && <div className="talk-video-skeleton" role="status" aria-label={my ? 'ဗီဒီယို ဖွင့်နေသည်' : 'Loading video'}>
        <span className="talk-skeleton-title" /><span className="talk-skeleton-line" /><span className="talk-skeleton-line short" /><span className="talk-skeleton-play" />
      </div>}
      <iframe title={item.title} src={'https://www.youtube-nocookie.com'+embed+'autoplay=1&playsinline=1'} onLoad={() => setFrameLoaded(true)}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    </div> :
      <button className="talk-preview" onClick={()=>setPlay(true)}>{my ? '▶ တရားနာမယ်' : '▶ Play talk'}</button>}
    <div className="talk-player-actions"><a href={'https://www.youtube.com/'+original} target="_blank" rel="noreferrer">{my ? 'YouTube တွင် ဖွင့်ရန်' : 'Open on YouTube'}</a><button type="button" onClick={onNote} aria-label={my ? 'မှတ်စုရေးရန်' : 'Add note'}><IconNote size={22} /></button></div>
  </aside></div>;
}
