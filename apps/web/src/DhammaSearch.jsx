import React, { useState } from 'react';
import { Talks } from './DhammaPlayer.jsx';
import BookShelf from './BookShelf.jsx';
import catalog from '../../../content/teachings/catalog.json';
import { searchTeachings } from '@repo/shared';

export default function DhammaSearch({ t, my, saveReading, onPreview, onRecordListening, initialSection = 'books' }) {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState(initialSection);
  const available = searchTeachings(catalog, '');
  const results = searchTeachings(available, query);
  return (
    <>
      <h1>{t.dhamma}</h1>
      <nav className="library-sections" aria-label={t.dhamma}>
        {Object.entries(my ? {books:'ဓမ္မစာပေ',talks:'တရားနာရန်',search:'ရှာရန်'} : {books:'Books',talks:'Listen',search:'Search teachings'}).map(([key,label]) =>
          <button key={key} aria-pressed={section === key} onClick={() => setSection(key)}>{label}</button>)}
      </nav>
      {section === 'talks' && <Talks my={my} onPreview={onPreview} onRecord={onRecordListening} />}
      {section === 'books' && <BookShelf my={my} saveReading={saveReading} />}
      {section === 'search' && <><p className="description">{t.searchIntro}</p>
      <section className="panel history" aria-label={t.dhamma}>
        <label className="catalog-search">
          {t.searchLabel}
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        {available.length === 0 ? <p role="status">{t.catalogPending}</p>
          : results.length === 0 ? <p role="status">{t.noMatches}</p>
          : <ul>{results.map((item) => (
            <li key={item.id}>
              <div>
                <strong lang={/\p{Script=Myanmar}/u.test(item.title) ? "my" : undefined}>{item.title}</strong>
                {item.excerpt && <p>{item.excerpt}</p>}
                {item.locator && <p className="hint">{item.locator}</p>}
                <a href={item.sourceUrl}>{t.sourceLink}</a>
              </div>
            </li>
          ))}</ul>}
      </section></>}
    </>
  );
}
