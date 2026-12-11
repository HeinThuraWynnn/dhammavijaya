import React, { useEffect, useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { pdfCanvasSize } from './pdfViewport.js';
import { localDay, recordMeritPractice } from '@repo/shared';
import ReaderLoading from './ReaderLoading.jsx';
import { Dialog } from './ui.jsx';

GlobalWorkerOptions.workerSrc = workerUrl;

// Adapted from Bookworm's PdfReader. Keep each paint on its own canvas so a
// cancelled PDF.js render cannot overwrite a newer page during rapid turns.
export default function PdfReader({ book, my, close, saveReading }) {
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [error, setError] = useState(false);
  const [painted, setPainted] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const stage = useRef(null);
  const reader = useRef(null);
  const positionKey = 'dhamma-reader-page:' + book.id;

  useEffect(() => {
    const observer = new ResizeObserver(entries => setWidth(Math.floor(entries[0].contentRect.width)));
    observer.observe(reader.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let task;
    async function open() {
      const source = { url: book.url };
      task = getDocument({ ...source, useSystemFonts: true, isEvalSupported: false,
        cMapUrl: `${import.meta.env.BASE_URL}pdfjs/cmaps/`, cMapPacked: true,
        standardFontDataUrl: `${import.meta.env.BASE_URL}pdfjs/standard_fonts/` });
      task.onProgress = ({ loaded, total }) => {
        if (!cancelled && total > 0) setLoadProgress(Math.round(Math.min(1, loaded / total) * 100));
      };
      const doc = await task.promise;
      if (cancelled) return;
      setLoadProgress(100);
      let last = 1;
      try { last = Number(localStorage.getItem(positionKey)); } catch { /* optional persistence */ }
      setPage(Math.max(1, Math.min(doc.numPages, Number.isInteger(last) ? last : 1)));
      setPdf(doc);
    }
    open().catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; task?.destroy(); };
  }, [book, positionKey]);

  useEffect(() => {
    if (!pdf || !width) return;
    let cancelled = false;
    let renderTask;
    setPainted(false);
    setError(false);
    async function paint() {
      const sheet = await pdf.getPage(page);
      if (cancelled) return;
      const viewport = sheet.getViewport({ scale: width * zoom / sheet.getViewport({ scale: 1 }).width });
      const size = pdfCanvasSize(viewport.width, viewport.height, window.devicePixelRatio);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.style.width = Math.round(viewport.width) + 'px';
      canvas.style.height = Math.round(viewport.height) + 'px';
      const context = canvas.getContext('2d', { alpha: false });
      context.imageSmoothingQuality = 'high';
      renderTask = sheet.render({ canvasContext: context, viewport, transform: [size.ratio, 0, 0, size.ratio, 0, 0] });
      await renderTask.promise;
      if (cancelled) return;
      stage.current.replaceChildren(canvas);
      setPainted(true);
      try {
        localStorage.setItem(positionKey, String(page));
        localStorage.setItem('dhamma-last-library-book', book.id);
      } catch { /* optional persistence */ }
    }
    paint().catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; renderTask?.cancel(); };
  }, [pdf, page, width, zoom, positionKey, book]);

  async function reflect(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const chapter = String(fields.get('chapter')).trim();
    const note = String(fields.get('note')).trim();
    if (!chapter || !note || saving) return;
    setSaving(true);
    const timestamp = Date.now();
    const entryId = crypto.randomUUID();
    const result = await saveReading({ id: entryId, day: localDay(timestamp), activity: 'reading',
      detail: book.title + ' · ' + chapter, note }, current => {
        return recordMeritPractice(current, { id: entryId, category: 'panna', kind: 'reading', detail: book.title + ' · ' + chapter, note, recordedAt: timestamp, startRoundIfNeeded: true });
      });
    setSaving(false);
    if (result) { form.reset(); setSaved(true); }
  }

  return <section ref={reader} className="panel book-reader">
    <header className="reader-header">
      <button className="reader-back" onClick={close} aria-label={my ? 'စာအုပ်စင်သို့ ပြန်သွားရန်' : 'Back to books'}><span aria-hidden="true">‹</span><span>{my ? 'စာအုပ်စင်' : 'Books'}</span></button>
      <h2 className="reader-title" lang={/\p{Script=Myanmar}/u.test(book.title) ? 'my' : undefined}>{book.title}</h2>
    </header>
    {pdf && <div className="reader-controls">
      <div className="reader-page-controls">
        <button className="reader-stepper" aria-label={my ? 'ရှေ့စာမျက်နှာ' : 'Previous page'} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
        <label className="reader-page-picker"><span>{my ? 'စာမျက်နှာ' : 'Page'}</span><select aria-label={my ? 'စာမျက်နှာ ရွေးရန်' : 'Choose page'} value={page} onChange={e => setPage(Number(e.target.value))}>
        {Array.from({ length: pdf.numPages }, (_, i) => <option key={i}>{i+1}</option>)}
        </select></label>
        <span className="reader-page-total">/ {pdf.numPages}</span>
        <button className="reader-stepper" aria-label={my ? 'နောက်စာမျက်နှာ' : 'Next page'} disabled={page >= pdf.numPages} onClick={() => setPage(p => p + 1)}>›</button>
      </div>
      <label className="reader-zoom-control"><span>{my ? 'ချဲ့ရန်' : 'Zoom'}</span><select aria-label={my ? 'ချဲ့ကြည့်မှု ရွေးရန်' : 'Choose zoom'} value={zoom} onChange={e => setZoom(Number(e.target.value))}>
        {[1,1.5,2].map(z => <option key={z} value={z}>{z*100}%</option>)}</select></label>
    </div>}
    {error && <p role="alert">{my ? 'PDF စာမျက်နှာ ဖွင့်မရပါ။' : 'Unable to open this PDF page.'}</p>}
    {!painted && !error && <ReaderLoading my={my} progress={loadProgress} />}
    <div className={'pdf-stage' + (!painted ? ' is-loading' : '') + (zoom === 1 ? ' fit-page' : '')} ref={stage} aria-label={my ? 'စာမျက်နှာ' : 'PDF page'} />
    {pdf && painted && <button type="button" className="reader-note-button" onClick={() => setNoteOpen(true)}>{my ? 'မှတ်စုရေးမယ်' : 'Write a note'}</button>}
    <Dialog open={noteOpen} onClose={() => setNoteOpen(false)} title={my ? 'တစ်ခန်းဖတ်ပြီး မှတ်စုရေးမယ်' : 'Record a finished chapter'} closeLabel={my ? 'ပိတ်မည်' : 'Close'}>
      <form onSubmit={reflect} onChange={() => setSaved(false)}>
        <label>{my ? 'အခန်း' : 'Chapter'} <input required name="chapter" maxLength="160" /></label>
        <label>{my ? 'ဖတ်ပြီး မှတ်သားမိတာ' : 'What you learned'} <textarea required name="note" maxLength="3000" /></label>
        <button disabled={saving}>{my ? 'မှတ်တမ်းသိမ်းမယ်' : 'Save reflection'}</button>
        {saved && <span role="status">{my ? 'သိမ်းပြီးပါပြီ။' : 'Reflection saved.'}</span>}
      </form></Dialog>
  </section>;
}
