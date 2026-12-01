import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createCatalogClient, hostedApiOrigin } from '@repo/shared';
const android = location.hostname === 'appassets.androidplatform.net';
const apiOrigin = android ? hostedApiOrigin : location.origin;

const catalog = createCatalogClient(apiOrigin);

const PdfReader = lazy(() => import('./PdfReader.jsx'));

export default function BookShelf({ my, saveReading }) {
  const [book, setBook] = useState(null);
  const [collection, setCollection] = useState('myanmar');
  const [library, setLibrary] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    async function load() {
      const rows = await catalog.books({ signal: controller.signal, cache: 'no-store' });
      if (controller.signal.aborted) return;
      setLibrary(rows);
      setStatus('ready');
    }
    load().catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [attempt]);
  const collections = [...new Set(library.map(item => item.collection))];
  const activeCollection = collections.includes(collection) ? collection : collections[0];
  const books = library.filter(item => item.collection === activeCollection);
  const title = item => item.title || (item.collection === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : 'English') + ' · ' + item.number;
  if (book) return <Suspense fallback={<p>{my ? 'ဖွင့်နေသည်…' : 'Opening…'}</p>}>
    <PdfReader key={book.id} book={book} my={my} close={() => setBook(null)} saveReading={saveReading} />
  </Suspense>;
  return <section className="panel book-shelf">
    <h2>{my ? 'တရားစာအုပ်များ' : 'Dhamma books'}</h2>
    {status === 'loading' && <p role="status">{my ? 'စာအုပ်စာရင်း ဖွင့်နေသည်…' : 'Loading library…'}</p>}
    {status === 'error' && <p role="status">{my ? 'စာအုပ်စင်နှင့် ချိတ်ဆက်၍ မရပါ။' : 'Library unavailable.'} <button onClick={() => setAttempt(n => n+1)}>{my ? 'ပြန်စမ်းမယ်' : 'Retry'}</button></p>}
    {status === 'ready' && !library.length && <p>{my ? 'ထုတ်ဝေထားသော စာအုပ် မရှိသေးပါ။' : 'No published books yet.'}</p>}
    {status === 'ready' && library.length > 0 && <>
      <label>{my ? 'စာအုပ်စု' : 'Collection'} <select value={activeCollection} onChange={e => setCollection(e.target.value)}>
        {collections.map(key => <option key={key} value={key}>{key === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : 'English'}</option>)}
      </select></label>
      <div className="wood-shelves">{Array.from({length: Math.ceil(books.length / 3)}, (_, row) =>
        <div className="wood-row" key={row}>{books.slice(row * 3, row * 3 + 3).map((item, index) =>
          <button className={'shelf-volume cover-' + index} key={item.id}
            onClick={() => setBook({id:item.id,url:item.url,title:title(item)})}>
            <span>{title(item)}</span><small>PDF</small>
          </button>)}</div>)}</div>
    </>}
    <label>{my ? 'စက်ထဲမှ PDF ဖွင့်ရန်' : 'Open PDF from device'} <input type="file" accept="application/pdf,.pdf" onChange={e => {
      const file = e.target.files?.[0];
      if (file) setBook({ id: JSON.stringify([file.name,file.size,file.lastModified]), file, title:file.name });
    }} /></label>
  </section>;
}
