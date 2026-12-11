import React, { useState, useEffect, useRef } from 'react';
import { localDay, lotusRecord, seedKeys, meritActions, recordMeritPractice } from '@repo/shared';
import { drawCard } from './lotusCard.js';
import { Dialog } from './ui.jsx';

const appAsset = (path) => `${import.meta.env.BASE_URL}${path}`;

const names = {
  my: ['သီလ', 'ပညာ', 'သဒ္ဓါ', 'ဝီရိယ', 'သတိ', 'သမာဓိ'],
  en: ['Sīla', 'Paññā', 'Saddhā', 'Vīriya', 'Sati', 'Samādhi'],
};

export default function Lotus({ state, save, language, initialActivity = 'precepts', onNavigate }) {
  const my = language === 'my';
  const label = (mm, en) => my ? mm : en;
  const [activity, setActivity] = useState(initialActivity);
  const includeStreak = false;
  const [preview, setPreview] = useState(null);
  const card = useRef(null);
  useEffect(() => {
    if (preview && card.current) drawCard(card.current, preview, language, includeStreak);
  }, [preview, language, includeStreak]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const data = lotusRecord(state);
  const earned = data.flowers.find(flower => flower.day === localDay(Date.now()));
  const illuminated = earned ? seedKeys : Object.keys(data.pending);
  const choices = {
    precepts: label('သီလခံယူခြင်း', 'Undertaking precepts'),
    reading: label('တစ်ခန်းဖတ်ပြီး မှတ်သားခြင်း', 'Chapter and reflection'),
    offering: label('အလှူမှတ်တမ်း', 'Offering'),
    listening: label('တရားနာခြင်း', 'Listening to a teaching'),
  };
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const note = String(fields.get('note') ?? '').trim();
    if ((activity === 'reading') && !note) return;
    setBusy(true);
    const entry = { id: crypto.randomUUID(), day: localDay(Date.now()), activity,
      detail: String(fields.get('detail') ?? '').trim(), note };
    const category = { precepts: 'sila', offering: 'saddha', reading: 'panna', listening: 'viriya' }[activity];
    const next = await save(entry, category ? current => recordMeritPractice(current, {
      id: entry.id, day: entry.day, recordedAt: Date.now(), category, kind: activity,
      detail: entry.detail, note: entry.note, startRoundIfNeeded: true,
    }) : undefined);
    if (next) {
      form.reset();
      setMessage(label('မှတ်တမ်း သိမ်းပြီးပါပြီ။', 'Entry saved.'));
      setFormOpen(false);
    }
    setBusy(false);
  }
  const flowerName = flower => flower.large ? label('ကြာပန်းကြီး', 'Large lotus') : label('ကြာပန်းငယ်', 'Small lotus');
  async function exportCard(send) {
    const url = card.current.toDataURL('image/png');
    const filename = 'dhamma-lotus-' + preview.day + '.png';
    try {
      if (location.hostname === 'appassets.androidplatform.net') {
        location.href = send ? 'lotus-export://share' : 'lotus-export://save';
        return;
      }
      const blob = await new Promise(resolve => card.current.toBlob(resolve, 'image/png'));
      const file = new File([blob], filename, { type: 'image/png' });
      if (send && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Dhamma Vijaya' });
      } else {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
      }
    } catch (error) {
      if (error.name !== 'AbortError') setMessage(label('မျှဝေမှု မအောင်မြင်ပါ။', 'Sharing failed.'));
    }
  }
  return <section className="panel merit">
    <h1>{label('ကုသိုလ်မျိုးစေ့', 'Seeds of merit')}</h1>
    <div className="merit-display">
      <div className="merit-emblem" role="img" aria-label={illuminated.length
        ? illuminated.map(key => names[language][seedKeys.indexOf(key)]).join('၊ ')
        : label('မျိုးစေ့ မရှိသေးပါ', 'No seeds collected yet')}>
        <img className="emblem-base" src={appAsset('icon-512.png')} alt="" />
        {seedKeys.map(key => <img key={key} src={appAsset('icon-512.png')} alt=""
          className={'emblem-section region-' + key + (illuminated.includes(key) ? ' is-lit' : '')} />)}
      </div>
      <div className="merit-caption" role="status">
        {earned ? <button type="button" className="lotus-badge" onClick={() => setPreview(earned)}>
          🪷 {flowerName(earned)}
        </button> : <span>{label('စုထားသော မျိုးစေ့', 'Seeds collected')} · {illuminated.length}/6</span>}
      </div>
    </div>
    <nav className="merit-guide" aria-label={label('ကုသိုလ်ပြုရန် လမ်းညွှန်', 'Ways to make merit')}>
      <h2>{label('ကုသိုလ်ပြုရန် လမ်းညွှန်', 'Ways to make merit')}</h2>
      <div>
        <button type="button" onClick={() => { setActivity('precepts'); setFormOpen(true); }}>{label('သီလခံယူခြင်း', 'Undertake precepts')}</button>
        <button type="button" onClick={() => { setActivity('offering'); setFormOpen(true); }}>{label('အလှူပြုခြင်း', 'Make an offering')}</button>
        <button type="button" onClick={() => onNavigate?.('today')}>{label('တရားရှုမှတ်ခြင်း', 'Meditation')}</button>
        <button type="button" onClick={() => onNavigate?.('dhamma', 'talks')}>{label('တရားတော်နာခြင်း', 'Listen to teachings')}</button>
        <button type="button" onClick={() => onNavigate?.('dhamma', 'books')}>{label('တရားစာပေဖတ်ခြင်း', 'Read Dhamma books')}</button>
      </div>
    </nav>
    <Dialog open={formOpen} onClose={() => setFormOpen(false)} title={choices[activity]} closeLabel={label('ပိတ်မည်', 'Close')}>
    <form onSubmit={submit}>
      <label>{label('လုပ်ဆောင်ချက်', 'Activity')} <select value={activity} onChange={e => { setActivity(e.target.value); setMessage(''); }}>
        {Object.entries(choices).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
      </select></label>
      <div key={activity} className="merit-fields">
      {activity === 'precepts' && <label>{label('ခံယူခဲ့သောသီလ', 'Precepts undertaken')} <select name="detail"><option value="5">{label('ငါးပါးသီလ', 'Five precepts')}</option><option value="8">{label('ရှစ်ပါးသီလ', 'Eight precepts')}</option></select></label>}
      {activity === 'reading' && <label>{label('စာအုပ်နှင့် အခန်း', 'Book and chapter')} <input required name="detail" maxLength="160" /></label>}
      {activity === 'offering' && <label>{label('အလှူအမျိုးအစား', 'Offering type')} <select name="detail">
        {['water','light','flowers','meal','other'].map((key,i) => <option key={key} value={key}>{(my ? ['ရေချမ်း','ဆီမီး','ပန်း','ဆွမ်း','အခြား'] : ['Water','Lamp','Flowers','Meal','Other'])[i]}</option>)}
      </select></label>}
      <label>{activity === 'reading' ? label('ဖတ်ပြီး မှတ်သားမိတာ', 'What you learned') : label('ကိုယ်ပိုင်မှတ်စု', 'Private memo')}
        <textarea name="note" required={activity === 'reading'} maxLength="3000" /></label></div>
      <button disabled={busy} className="primary">{label('မှတ်တမ်းသိမ်းမယ်', 'Save entry')}</button>
    </form>
    </Dialog>
    <p role="status">{message}</p>
    {data.flowers.slice().reverse().map(f => <details key={f.day}><summary>🪷 {flowerName(f)} · {f.day}</summary>
      <ul>{seedKeys.map((key,i) => <li key={key}>{names[language][i]} · {f.origins[key]}</li>)}</ul>
      <button onClick={() => setPreview(f)}>{label('ကြာပန်းကို မျှဝေမယ်', 'Share lotus')}</button>
    </details>)}
    {preview && <div className="lotus-preview"><canvas ref={card} width="960" height="960" aria-label={flowerName(preview)} />
      <button onClick={() => exportCard(true)}>{label('မျှဝေမယ်', 'Share image')}</button>
      <button onClick={() => exportCard(false)}>{label('ပုံသိမ်းမယ်', 'Save image')}</button>
      <button onClick={() => setPreview(null)}>{label('ပိတ်မယ်', 'Close')}</button></div>}
    {!!state.merit?.length && <details><summary>{label('ကိုယ်ပိုင်ကုသိုလ်မှတ်တမ်း', 'Private activity log')}</summary>
      <ul>{[...state.merit].reverse().map(e => <li key={e.id}>{e.day} · {choices[e.activity]} {e.detail} {e.note}</li>)}</ul></details>}
  </section>;
}
