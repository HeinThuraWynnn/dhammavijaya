import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { createCatalogClient, hostedApiOrigin } from '@repo/shared';
import { IconEye } from './Icons.jsx';
import ReaderLoading from './ReaderLoading.jsx';
const android = location.hostname === 'appassets.androidplatform.net';
const apiOrigin = android ? hostedApiOrigin : location.origin;

const catalog = createCatalogClient(apiOrigin);

const PdfReader = lazy(() => import('./PdfReader.jsx'));
const BOOK_CACHE = 'dhamma-vijaya-offline-books-v1';

export default function BookShelf({ my, saveReading }) {
  const [book, setBook] = useState(null);
  const [collection, setCollection] = useState(my ? 'myanmar' : 'english');
  const [library, setLibrary] = useState([]);
  const [status, setStatus] = useState('loading');
  const [query,setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [downloads, setDownloads] = useState(new Set());
  const [progress, setProgress] = useState({});
  const [controllers, setControllers] = useState({});
  const [errors, setErrors] = useState({});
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
  useEffect(() => {
    let active = true;
    if (!('caches' in window)) return undefined;
    caches.open(BOOK_CACHE).then(async cache => {
      const keys = await cache.keys();
      const urls = new Set(keys.map(request => request.url));
      if (active) setDownloads(new Set(library.filter(book => urls.has(new URL(book.url, location.href).href)).map(book => book.id)));
    }).catch(() => {});
    return () => { active = false; };
  }, [library]);
  const collections = [...new Set(library.map(item => item.collection))];
  const activeCollection = collections.includes(collection) ? collection : collections[0];
  const books = useMemo(() => library.filter(item => item.collection === activeCollection && (!offlineOnly || downloads.has(item.id)) && (item.title + ' ' + item.number).toLowerCase().includes(query.trim().toLowerCase())), [library, activeCollection, offlineOnly, downloads, query]);
  const title = item => item.title || (item.collection === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : 'English') + ' · ' + item.number;
  let recent;
  try {
    const id = localStorage.getItem('dhamma-last-library-book');
    const item = library.find(entry => entry.id === id);
    const page = Number(localStorage.getItem('dhamma-reader-page:' + id));
    if (item && Number.isInteger(page) && page > 0) recent = { item, page };
  } catch { /* Reading is available without local storage. */ }
  async function openBook(item) {
    const saved = downloads.has(item.id) ? await caches.open(BOOK_CACHE).then(cache => cache.match(new URL(item.url, location.href).href)) : null;
    const url = saved ? URL.createObjectURL(await saved.blob()) : item.url;
    setBook({ id:item.id, url, title:title(item), objectUrl:saved ? url : null });
  }
  async function downloadBook(item) {
    if (!('caches' in window) || controllers[item.id]) return;
    const controller = new AbortController();
    setControllers(current => ({ ...current, [item.id]: controller }));
    setErrors(current => ({ ...current, [item.id]: '' }));
    try {
      const response = await fetch(item.url, { signal: controller.signal });
      if (!response.ok) throw new Error('Download failed');
      const total = Number(response.headers.get('content-length')) || item.file_size_bytes || 0;
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Download failed');
      const chunks = [];
      let written = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        written += value.length;
        setProgress(current => ({ ...current, [item.id]: total ? Math.min(100, Math.round(written / total * 100)) : null }));
      }
      const blob = new Blob(chunks, { type: response.headers.get('content-type') || 'application/pdf' });
      const cache = await caches.open(BOOK_CACHE);
      await cache.put(new URL(item.url, location.href).href, new Response(blob, { headers: { 'Content-Type': blob.type } }));
      setDownloads(current => new Set(current).add(item.id));
    } catch (error) {
      if (!controller.signal.aborted) setErrors(current => ({ ...current, [item.id]: my ? 'ဒေါင်းလုဒ် မအောင်မြင်ပါ။ ထပ်စမ်းပါ။' : 'Download failed. Please try again.' }));
    } finally {
      setControllers(current => { const next = { ...current }; delete next[item.id]; return next; });
      setProgress(current => { const next = { ...current }; delete next[item.id]; return next; });
    }
  }
  async function removeDownload(item) {
    await caches.open(BOOK_CACHE).then(cache => cache.delete(new URL(item.url, location.href).href));
    setDownloads(current => { const next = new Set(current); next.delete(item.id); return next; });
  }
  if (book) return <Suspense fallback={<section className="panel book-reader"><ReaderLoading my={my} progress={0} /></section>}>
    <PdfReader key={book.id} book={book} my={my} close={() => { if (book.objectUrl) URL.revokeObjectURL(book.objectUrl); setBook(null); }} saveReading={saveReading} />
  </Suspense>;
  return <section className="panel book-shelf">
    {status === 'loading' && <p role="status">{my ? 'စာအုပ်စာရင်း ဖွင့်နေသည်…' : 'Loading library…'}</p>}
    {status === 'error' && <p role="status">{my ? 'စာအုပ်စင်နှင့် ချိတ်ဆက်၍ မရပါ။' : 'Library unavailable.'} <button onClick={() => setAttempt(n => n+1)}>{my ? 'ပြန်စမ်းမယ်' : 'Retry'}</button></p>}
    {status === 'ready' && !library.length && <p>{my ? 'ထုတ်ဝေထားသော စာအုပ် မရှိသေးပါ။' : 'No published books yet.'}</p>}
    {status === 'ready' && library.length > 0 && <>
      {recent && <button className="resume-reading" onClick={() => openBook(recent.item)}>
        <small>{my ? 'ဆက်ဖတ်ရန်' : 'Continue reading'} · {my ? 'စာမျက်နှာ' : 'Page'} {recent.page}</small>
        <strong>{title(recent.item)}</strong>
      </button>}
      <div className="book-collections" role="tablist" aria-label={my ? 'စာအုပ်ဘာသာစကား' : 'Book language'}>
        {['myanmar', 'english'].map(key => <button key={key} type="button" role="tab" aria-selected={activeCollection === key} onClick={() => setCollection(key)}>{key === 'myanmar' ? (my ? 'မြန်မာ' : 'Myanmar') : (my ? 'အင်္ဂလိပ်' : 'English')}</button>)}
      </div>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} placeholder={my ? 'စာအုပ်ရှာရန်' : 'Find a book'} />
      <div className="book-collections" role="tablist" aria-label={my ? 'ဒေါင်းလုဒ်စစ်ထုတ်ရန်' : 'Download filter'}>
        <button type="button" role="tab" aria-selected={!offlineOnly} onClick={() => setOfflineOnly(false)}>{my ? 'စာအုပ်အားလုံး' : 'All books'}</button>
        <button type="button" role="tab" aria-selected={offlineOnly} onClick={() => setOfflineOnly(true)}>{my ? 'အော့ဖ်လိုင်း' : 'Offline books'} · {downloads.size}</button>
      </div>
      <p className="book-count">{my ? 'စာအုပ်' : 'Books'} · {books.length}</p>
      {!books.length && <p role="status">{my ? 'စာအုပ် မတွေ့ပါ။' : 'No matching books.'}</p>}
      <ol className="book-list mobile-book-grid">{books.map((item, index) =>
        <li key={item.id}>
          <article className="mobile-book-card">
            <div className={`mobile-book-cover cover-${index % 4}`} aria-hidden="true"><strong>{item.number}</strong><span />ဓမ္မ</div>
            <div className="mobile-book-info"><strong lang={/\p{Script=Myanmar}/u.test(title(item)) ? 'my' : undefined}>{title(item)}</strong><small>{item.number} · PDF{downloads.has(item.id) ? (my ? ' · အော့ဖ်လိုင်း' : ' · Offline') : ''}</small></div>
            <div className="mobile-book-actions">
              <button type="button" onClick={() => void openBook(item)} aria-label={my ? 'ဖတ်မည်' : 'Read'}><IconEye size={22} /></button>
              {downloads.has(item.id) ? <button type="button" onClick={() => void removeDownload(item)} aria-label={my ? 'ဖယ်ရှားမည်' : 'Remove download'}>×</button> : controllers[item.id] ? <button type="button" onClick={() => controllers[item.id].abort()} aria-label={my ? 'ပယ်ဖျက်မည်' : 'Cancel download'}>×</button> : <button type="button" onClick={() => void downloadBook(item)} aria-label={my ? 'ဒေါင်းလုဒ်' : 'Download'}>↓</button>}
            </div>
            {controllers[item.id] && <div className="book-download-progress"><progress max="100" value={progress[item.id] ?? undefined} /><span>{progress[item.id] == null ? (my ? 'ဒေါင်းလုဒ်လုပ်နေသည်' : 'Downloading') : `${progress[item.id]}%`}</span></div>}
            {errors[item.id] && <p className="book-download-error" role="alert">{errors[item.id]}</p>}
          </article>
        </li>)}</ol>
    </>}
  </section>;
}
