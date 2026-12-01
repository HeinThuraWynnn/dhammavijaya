import React, { useState } from 'react';
import { Talks } from './DhammaPlayer.jsx';
import BookShelf from './BookShelf.jsx';
import catalog from '../../../content/teachings/catalog.json';
import { searchTeachings } from '@repo/shared';

export default function DhammaSearch({ t, my, saveReading, onPreview }) {
  const [query, setQuery] = useState('');
  const available = searchTeachings(catalog, '');
  const results = searchTeachings(available, query);
  return (
    <>
      <h1>{t.dhamma}</h1>
      <Talks my={my} onPreview={onPreview} />
      <BookShelf my={my} saveReading={saveReading} />
      <p className="description">{t.searchIntro}</p>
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
                <strong>{item.title}</strong>
                {item.excerpt && <p>{item.excerpt}</p>}
                {item.locator && <p className="hint">{item.locator}</p>}
                <a href={item.sourceUrl}>{t.sourceLink}</a>
              </div>
            </li>
          ))}</ul>}
      </section>
    </>
  );
}
