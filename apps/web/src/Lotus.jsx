import React, { useState } from 'react';
import { localDay, lotusRecord, meritLotusCounts, seedKeys, recordMeritPractice } from '@repo/shared';
import { Dialog } from './ui.jsx';

const appAsset = (path) => `${import.meta.env.BASE_URL}${path}`;

const names = {
  my: ['သီလ', 'ပညာ', 'သဒ္ဓါ', 'ဝီရိယ', 'သတိ', 'သမာဓိ'],
  en: ['Sīla', 'Paññā', 'Saddhā', 'Vīriya', 'Sati', 'Samādhi'],
};

export default function Lotus({ state, now, save, language, initialActivity = 'precepts', onNavigate }) {
  const my = language === 'my';
  const label = (mm, en) => my ? mm : en;
  const [activity, setActivity] = useState(initialActivity);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const data = lotusRecord(state, now);
  const earned = meritLotusCounts(state).get(localDay(now)) ?? 0;
  const illuminated = seedKeys.filter(seed => data.today.has(seed));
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
  return <section className="panel merit">
    <div className="merit-display">
      <div className="merit-emblem" role="img" aria-label={illuminated.length
        ? illuminated.map(key => names[language][seedKeys.indexOf(key)]).join('၊ ')
        : label('မျိုးစေ့ မရှိသေးပါ', 'No seeds collected yet')}>
        <img className="emblem-base" src={appAsset('icon-512.png')} alt="" />
        {seedKeys.map(key => <img key={key} src={appAsset('icon-512.png')} alt=""
          className={'emblem-section region-' + key + (illuminated.includes(key) ? ' is-lit' : '')} />)}
      </div>
      <div className="merit-caption" role="status">
        <strong>{label(`ယနေ့ ကြာပန်း ${new Intl.NumberFormat('my-MM').format(earned)} ပွင့်`, `Today: ${earned} ${earned === 1 ? 'lotus' : 'lotuses'}`)}</strong>
        <span>{label('တစ်နေ့တည်း ကုသိုလ်မျိုးစေ့ ၆ ခု ပြည့်တိုင်း ကြာပန်းတစ်ပွင့် ရရှိပါသည်။', 'Each round of six seeds in a day earns one lotus.')}</span>
      </div>
    </div>
    <nav className="merit-guide" aria-label={label('ကုသိုလ်ပြုရန် လမ်းညွှန်', 'Ways to make merit')}>
      <h2>{label('ကုသိုလ်ပြုရန် လမ်းညွှန်', 'Ways to make merit')}</h2>
      <div>
        <button type="button" onClick={() => { setActivity('precepts'); setFormOpen(true); }}>{label('သီလခံယူခြင်း', 'Undertake precepts')}</button>
        <button type="button" onClick={() => { setActivity('offering'); setFormOpen(true); }}>{label('အလှူပြုခြင်း', 'Make an offering')}</button>
        <button type="button" className="merit-guide-meditation" onClick={() => onNavigate?.('today')}>{label('တရားရှုမှတ်ခြင်း', 'Meditation')}</button>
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
    {message && <p role="status">{message}</p>}
  </section>;
}
