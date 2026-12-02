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
  const [query,setQuery] = useState('');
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
  const books = library.filter(item => item.collection === activeCollection && (item.title + ' ' + item.number).toLowerCase().includes(query.trim().toLowerCase()));
  const title = item => item.title || (item.collection === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : 'English') + ' · ' + item.number;
  let recent;
  try {
    const id = localStorage.getItem('dhamma-last-library-book');
    const item = library.find(entry => entry.id === id);
    const page = Number(localStorage.getItem('dhamma-reader-page:' + id));
    if (item && Number.isInteger(page) && page > 0) recent = { item, page };
  } catch { /* Reading is available without local storage. */ }
  function openBook(item) {
    setBook({id:item.id, url:item.url, title:title(item)});
  }
  if (book) return <Suspense fallback={<p>{my ? 'ဖွင့်နေသည်…' : 'Opening…'}</p>}>
    <PdfReader key={book.id} book={book} my={my} close={() => setBook(null)} saveReading={saveReading} />
  </Suspense>;
  return <section className="panel book-shelf">
    <h2>{my ? 'တရားစာအုပ်များ' : 'Dhamma books'}</h2>
    {status === 'loading' && <p role="status">{my ? 'စာအုပ်စာရင်း ဖွင့်နေသည်…' : 'Loading library…'}</p>}
    {status === 'error' && <p role="status">{my ? 'စာအုပ်စင်နှင့် ချိတ်ဆက်၍ မရပါ။' : 'Library unavailable.'} <button onClick={() => setAttempt(n => n+1)}>{my ? 'ပြန်စမ်းမယ်' : 'Retry'}</button></p>}
    {status === 'ready' && !library.length && <p>{my ? 'ထုတ်ဝေထားသော စာအုပ် မရှိသေးပါ။' : 'No published books yet.'}</p>}
    {status === 'ready' && library.length > 0 && <>
      {recent && <button className="resume-reading" onClick={() => openBook(recent.item)}>
        <small>{my ? 'ဆက်ဖတ်ရန်' : 'Continue reading'} · {my ? 'စာမျက်နှာ' : 'Page'} {recent.page}</small>
        <strong>{title(recent.item)}</strong>
      </button>}
      <label>{my ? 'စာအုပ်စု' : 'Collection'} <select value={activeCollection} onChange={e => setCollection(e.target.value)}>
        {collections.map(key => <option key={key} value={key}>{key === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : 'English'}</option>)}
      </select></label>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} placeholder={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} />
      {!books.length && <p role="status">{my ? 'စာအုပ် မတွေ့ပါ။' : 'No matching books.'}</p>}
      <ol className="book-list">{books.map((item) =>
        <li key={item.id}>
          <button className="book-entry" onClick={() => openBook(item)}>
            <span className="book-index" aria-hidden="true">{item.number}</span>
            <span className="book-entry-copy"><strong lang={/\p{Script=Myanmar}/u.test(title(item)) ? "my" : undefined}>{title(item)}</strong><small>{my ? 'ဓမ္မစာပေ · PDF' : 'Dhamma text · PDF'}</small></span>
            <span className="book-open" aria-hidden="true">↗</span>
          </button>
        </li>)}</ol>
    </>}
    <label>{my ? 'စက်ထဲမှ PDF ဖွင့်ရန်' : 'Open PDF from device'} <input type="file" accept="application/pdf,.pdf" onChange={e => {
      const file = e.target.files?.[0];
      if (file) setBook({ id: JSON.stringify([file.name,file.size,file.lastModified]), file, title:file.name });
    }} /></label>
  </section>;
}
