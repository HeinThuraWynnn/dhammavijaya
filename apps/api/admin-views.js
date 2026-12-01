import { adminCopy, escapeHtml, icons, safeUrl, statusPill, youtubeEmbedSrc, youtubeHref } from './admin-ui.js';

function countByStatus(rows) {
  const counts = { published: 0, preview: 0, draft: 0 };
  for (const row of rows) {
    if (Object.hasOwn(counts, row.status)) counts[row.status] += 1;
  }
  return counts;
}

function statusBreakdownHtml(counts, t) {
  const parts = [];
  if (counts.published) parts.push(`<span class="status-pill status-published"><span class="status-dot" aria-hidden="true"></span>${counts.published} ${escapeHtml(t.statusPublished)}</span>`);
  if (counts.preview) parts.push(`<span class="status-pill status-preview"><span class="status-dot" aria-hidden="true"></span>${counts.preview} ${escapeHtml(t.statusPreview)}</span>`);
  if (counts.draft) parts.push(`<span class="status-pill status-draft"><span class="status-dot" aria-hidden="true"></span>${counts.draft} ${escapeHtml(t.statusDraft)}</span>`);
  if (!parts.length) return `<span class="status-pill status-draft">0</span>`;
  return `<div class="status-group">${parts.join('')}</div>`;
}

function bookDisplayTitle(book, t) {
  if (book.title?.trim()) return escapeHtml(book.title);
  const langLabel = book.collection === 'myanmar' ? t.langMyanmar : t.langEnglish;
  return `<span class="row-untitled">${escapeHtml(`${langLabel} #${book.number}`)}</span>`;
}

export function renderOverview({ lang = 'en', books, talks, teachingsCount, publishedTeachings = 0, query, environment, role, storageBackend }) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const q = (query.get('q') ?? '').trim().toLowerCase();
  const typeFilter = query.get('type') ?? '';
  const statusFilter = query.get('status') ?? '';

  const bookCounts = countByStatus(books);
  const talkCounts = countByStatus(talks);
  const epubCount = books.filter(b => Boolean(b.epub_key)).length;

  const filterRows = (rows, extraText = '') => rows.filter(row => {
    if (statusFilter && row.status !== statusFilter) return false;
    if (!q) return true;
    const hay = `${row.title ?? ''} ${row.id ?? ''} ${row.number ?? ''} ${row.object_key ?? ''} ${row.youtube_id ?? ''} ${extraText}`.toLowerCase();
    return hay.includes(q);
  });

  const myanmarRows = filterRows(books.filter(b => b.collection === 'myanmar'), `${t.myanmarBooks} myanmar`);
  const englishRows = filterRows(books.filter(b => b.collection === 'english'), `${t.englishBooks} english`);
  const talkRows = filterRows(talks, `${t.youtubeSources} youtube talks`);

  const collections = [
    {
      type: 'books',
      name: t.myanmarBooks,
      rows: myanmarRows,
      href: safeUrl('/admin/books', { ...keepLang, collection: 'myanmar', status: statusFilter || undefined, q: q || undefined }),
    },
    {
      type: 'books',
      name: t.englishBooks,
      rows: englishRows,
      href: safeUrl('/admin/books', { ...keepLang, collection: 'english', status: statusFilter || undefined, q: q || undefined }),
    },
    {
      type: 'talks',
      name: t.youtubeSources,
      rows: talkRows,
      href: safeUrl('/admin/talks', { ...keepLang, status: statusFilter || undefined, q: q || undefined }),
    },
  ].filter(col => (!typeFilter || col.type === typeFilter) && (!(q || statusFilter) || col.rows.length > 0));

  const hasFilters = Boolean(q || typeFilter || statusFilter);

  return `
    <div class="page-head">
      <div>
        <h1 class="page-title">${escapeHtml(t.overviewTitle)}</h1>
        <p class="page-subtitle">${escapeHtml(t.overviewSubtitle)}</p>
      </div>
      <details class="action-menu" data-menu>
        <summary class="btn btn-primary">${escapeHtml(t.addContent)}</summary>
        <div class="menu-popover" role="menu">
          <a class="menu-item" role="menuitem" href="${escapeHtml(safeUrl('/admin/books/new', keepLang))}">${icons.books}<span>${escapeHtml(t.addBook)}</span></a>
          <a class="menu-item" role="menuitem" href="${escapeHtml(safeUrl('/admin/talks/new', keepLang))}">${icons.talks}<span>${escapeHtml(t.addTalk)}</span></a>
        </div>
      </details>
    </div>

    <section class="summary-grid" aria-label="Catalog metrics">
      <article class="stat-card">
        <p class="stat-label">${escapeHtml(t.cardBooks)}</p>
        <p class="stat-value">${books.length}</p>
        <p class="stat-note">${bookCounts.published} ${escapeHtml(t.statusPublished.toLowerCase())} · ${bookCounts.preview} ${escapeHtml(t.statusPreview.toLowerCase())}</p>
      </article>
      <article class="stat-card">
        <p class="stat-label">${escapeHtml(t.cardTalks)}</p>
        <p class="stat-value">${talks.length}</p>
        <p class="stat-note">${talkCounts.published} ${escapeHtml(t.statusPublished.toLowerCase())} · ${talkCounts.draft} ${escapeHtml(t.statusDraft.toLowerCase())}</p>
      </article>
      <article class="stat-card">
        <p class="stat-label">${escapeHtml(t.cardTeachings)}</p>
        <p class="stat-value">${teachingsCount === null ? '—' : teachingsCount}</p>
        <p class="stat-note">${teachingsCount === null ? escapeHtml(t.unavailableLabel) : `${publishedTeachings} ${escapeHtml(t.statusPublished.toLowerCase())}`}</p>
      </article>
      <article class="stat-card">
        <p class="stat-label">${escapeHtml(t.cardReviewQueue)}</p>
        <p class="stat-value">—</p>
        <p class="stat-note">${escapeHtml(t.unavailableLabel)}</p>
      </article>
    </section>

    <section class="card" aria-labelledby="readiness-heading">
      <div class="card-header">
        <h2 id="readiness-heading" class="card-title">${escapeHtml(t.readinessTitle)}</h2>
      </div>
      <form class="filter-bar" method="get" action="/admin" data-auto-filter>
        ${lang === 'my' ? '<input type="hidden" name="lang" value="my">' : ''}
        <label class="search-field">
          <span class="skip-link">${escapeHtml(t.searchPlaceholder)}</span>
          ${icons.search}
          <input class="input" type="search" name="q" value="${escapeHtml(query.get('q') ?? '')}" placeholder="${escapeHtml(t.searchPlaceholder)}" aria-label="${escapeHtml(t.searchPlaceholder)}">
        </label>
        <select class="select filter-select" name="type" aria-label="${escapeHtml(t.allTypes)}">
          <option value="">${escapeHtml(t.allTypes)}</option>
          <option value="books" ${typeFilter === 'books' ? 'selected' : ''}>${escapeHtml(t.typeBooks)}</option>
          <option value="talks" ${typeFilter === 'talks' ? 'selected' : ''}>${escapeHtml(t.typeTalks)}</option>
        </select>
        <select class="select filter-select" name="status" aria-label="${escapeHtml(t.allStatuses)}">
          <option value="">${escapeHtml(t.allStatuses)}</option>
          <option value="published" ${statusFilter === 'published' ? 'selected' : ''}>${escapeHtml(t.statusPublished)}</option>
          <option value="preview" ${statusFilter === 'preview' ? 'selected' : ''}>${escapeHtml(t.statusPreview)}</option>
          <option value="draft" ${statusFilter === 'draft' ? 'selected' : ''}>${escapeHtml(t.statusDraft)}</option>
        </select>
        <noscript><button type="submit" class="btn btn-secondary btn-sm">${escapeHtml(t.filterSubmit)}</button></noscript>
        ${hasFilters ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin', keepLang))}">${escapeHtml(t.resetFilters)}</a>` : ''}
      </form>

      ${collections.length ? `
        <div class="table-wrap">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th scope="col">${escapeHtml(t.colCollection)}</th>
                <th scope="col" class="cell-center">${escapeHtml(t.colRecords)}</th>
                <th scope="col">${escapeHtml(t.colStatus)}</th>
                <th scope="col" class="cell-right">${escapeHtml(t.colAction)}</th>
              </tr>
            </thead>
            <tbody>
              ${collections.map(col => `
                <tr>
                  <td class="cell-primary" data-label="${escapeHtml(t.colCollection)}"><span class="row-title">${escapeHtml(col.name)}</span></td>
                  <td class="cell-center cell-num" data-label="${escapeHtml(t.colRecords)}">${col.rows.length}</td>
                  <td data-label="${escapeHtml(t.colStatus)}">${statusBreakdownHtml(countByStatus(col.rows), t)}</td>
                  <td class="cell-right" data-label="${escapeHtml(t.colAction)}">
                    <div class="row-actions">
                      <a class="action-link" href="${escapeHtml(col.href)}">${escapeHtml(t.manageAction)} ${icons.chevronRight}</a>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <p>${escapeHtml(t.noReadinessMatch)}</p>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin', keepLang))}">${escapeHtml(t.resetFilters)}</a>
        </div>
      `}
    </section>

    <details class="readiness-bar">
      <summary class="readiness-summary">
        <span>${escapeHtml(t.releaseReadiness)}</span>
        <span class="readiness-action">${escapeHtml(t.viewChecks)} ${icons.chevronRight}</span>
      </summary>
      <div class="readiness-body">
        <div class="check-item">
          <div class="check-label">Book publication state</div>
          <div class="check-detail">${bookCounts.published} published · ${bookCounts.preview} preview · ${bookCounts.draft} draft (${epubCount} with EPUB)</div>
        </div>
        <div class="check-item">
          <div class="check-label">PDF storage verification</div>
          <div class="check-detail">${escapeHtml(storageBackend)} · Object existence verified on publish and in book editor</div>
        </div>
        <div class="check-item">
          <div class="check-label">YouTube talk sources</div>
          <div class="check-detail">${talkCounts.published} published · ${talkCounts.preview} preview · ${talkCounts.draft} draft</div>
        </div>
        <div class="check-item">
          <div class="check-label">Editorial clearance evidence</div>
          <div class="check-detail"><span class="status-pill status-preview">Unavailable · Not stored in catalog schema</span></div>
        </div>
        <div class="check-item">
          <div class="check-label">Teachings search catalog</div>
          <div class="check-detail">${teachingsCount === null ? 'Unavailable' : `${teachingsCount} records in bundled catalog (${publishedTeachings} published &amp; cleared)`}</div>
        </div>
        <div class="check-item">
          <div class="check-label">Runtime configuration</div>
          <div class="check-detail">${escapeHtml(environment)}${role ? ` · ${escapeHtml(role)}` : ''}</div>
        </div>
      </div>
    </details>
  `;
}

export function renderBookList({ lang = 'en', books, query }) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const q = (query.get('q') ?? '').trim();
  const qLower = q.toLowerCase();
  const collection = query.get('collection') ?? '';
  const status = query.get('status') ?? '';
  const sort = query.get('sort') ?? 'position';

  const filtered = books.filter(book => {
    if (collection && book.collection !== collection) return false;
    if (status && book.status !== status) return false;
    if (!qLower) return true;
    return `${book.title ?? ''} ${book.number ?? ''} ${book.id ?? ''} ${book.object_key ?? ''}`.toLowerCase().includes(qLower);
  });

  filtered.sort((a, b) => {
    if (sort === 'title') return (a.title || a.id).localeCompare(b.title || b.id);
    if (sort === 'number') return String(a.number).localeCompare(String(b.number), undefined, { numeric: true });
    if (sort === 'status') return a.status.localeCompare(b.status) || a.position - b.position;
    return a.position - b.position || String(a.id).localeCompare(String(b.id));
  });

  const hasFilters = Boolean(q || collection || status || (sort && sort !== 'position'));

  return `
    <div class="page-head">
      <div>
        <div class="page-title-row">
          <h1 class="page-title">${escapeHtml(t.booksTitle)}</h1>
          <span class="count-pill">${filtered.length} / ${books.length}</span>
        </div>
        <p class="page-subtitle">${escapeHtml(t.booksSubtitle)}</p>
      </div>
      <a class="btn btn-primary" href="${escapeHtml(safeUrl('/admin/books/new', keepLang))}">+ ${escapeHtml(t.addBook)}</a>
    </div>

    <section class="card" aria-label="${escapeHtml(t.booksTitle)}">
      <form class="filter-bar" method="get" action="/admin/books" data-auto-filter>
        ${lang === 'my' ? '<input type="hidden" name="lang" value="my">' : ''}
        <label class="search-field">
          <span class="skip-link">${escapeHtml(t.searchBooksPlaceholder)}</span>
          ${icons.search}
          <input class="input" type="search" name="q" value="${escapeHtml(q)}" placeholder="${escapeHtml(t.searchBooksPlaceholder)}" aria-label="${escapeHtml(t.searchBooksPlaceholder)}">
        </label>
        <select class="select filter-select" name="collection" aria-label="${escapeHtml(t.allLanguages)}">
          <option value="">${escapeHtml(t.allLanguages)}</option>
          <option value="myanmar" ${collection === 'myanmar' ? 'selected' : ''}>${escapeHtml(t.langMyanmar)}</option>
          <option value="english" ${collection === 'english' ? 'selected' : ''}>${escapeHtml(t.langEnglish)}</option>
        </select>
        <select class="select filter-select" name="status" aria-label="${escapeHtml(t.allStatuses)}">
          <option value="">${escapeHtml(t.allStatuses)}</option>
          <option value="published" ${status === 'published' ? 'selected' : ''}>${escapeHtml(t.statusPublished)}</option>
          <option value="preview" ${status === 'preview' ? 'selected' : ''}>${escapeHtml(t.statusPreview)}</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>${escapeHtml(t.statusDraft)}</option>
        </select>
        <select class="select filter-select" name="sort" aria-label="${escapeHtml(t.sortLabel)}">
          <option value="position" ${sort === 'position' ? 'selected' : ''}>${escapeHtml(t.sortPosition)}</option>
          <option value="number" ${sort === 'number' ? 'selected' : ''}>${escapeHtml(t.sortNumber)}</option>
          <option value="title" ${sort === 'title' ? 'selected' : ''}>${escapeHtml(t.sortTitle)}</option>
          <option value="status" ${sort === 'status' ? 'selected' : ''}>${escapeHtml(t.sortStatus)}</option>
        </select>
        <noscript><button type="submit" class="btn btn-secondary btn-sm">${escapeHtml(t.filterSubmit)}</button></noscript>
        ${hasFilters ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin/books', keepLang))}">${escapeHtml(t.resetFilters)}</a>` : ''}
      </form>

      ${books.length === 0 ? `
        <div class="empty-state">
          <p>No book records exist in the catalog yet.</p>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(safeUrl('/admin/books/new', keepLang))}">+ ${escapeHtml(t.addBook)}</a>
        </div>
      ` : filtered.length === 0 ? `
        <div class="empty-state">
          <p>No books match your search or filter criteria.</p>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin/books', keepLang))}">${escapeHtml(t.resetFilters)}</a>
        </div>
      ` : `
        <div class="table-wrap">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th scope="col">Book</th>
                <th scope="col">Language</th>
                <th scope="col">Metadata</th>
                <th scope="col">Status</th>
                <th scope="col">Storage object</th>
                <th scope="col" class="cell-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(book => {
                const editHref = safeUrl(`/admin/books/${encodeURIComponent(book.id)}`, keepLang);
                const pdfHref = `/admin/books/${encodeURIComponent(book.id)}/pdf`;
                return `
                  <tr>
                    <td class="cell-primary" data-label="Book">
                      <div class="row-title">${bookDisplayTitle(book, t)}</div>
                      <div class="row-sub">ID: ${escapeHtml(book.id)}</div>
                    </td>
                    <td data-label="Language">${escapeHtml(book.collection === 'myanmar' ? t.langMyanmar : t.langEnglish)}</td>
                    <td data-label="Metadata" class="cell-num">#${escapeHtml(book.number)} · Pos ${escapeHtml(book.position)}</td>
                    <td data-label="Status">${statusPill(book.status, t)}</td>
                    <td data-label="Object">
                      <div class="row-sub" style="margin-top:0;color:var(--ink-secondary)">${escapeHtml(book.object_key)}</div>
                      ${book.epub_key ? '<span class="nav-tag">EPUB</span>' : ''}
                    </td>
                    <td data-label="Actions" class="cell-right">
                      <div class="row-actions">
                        <a class="action-link" href="${escapeHtml(editHref)}">Edit</a>
                        <a class="action-link" href="${escapeHtml(pdfHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.previewPdf)} ${icons.external}</a>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </section>
  `;
}

export function renderBookEditor({ lang = 'en', book = null, pdfExists = null }) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const isEdit = Boolean(book?.id);
  const currentStatus = book?.status ?? 'draft';
  const currentCollection = book?.collection ?? 'myanmar';
  const listHref = safeUrl('/admin/books', keepLang);
  const pdfHref = isEdit ? `/admin/books/${encodeURIComponent(book.id)}/pdf` : '';

  return `
    <div class="page-head">
      <div>
        <a class="action-link" style="padding-left:0;margin-bottom:6px" href="${escapeHtml(listHref)}">${icons.chevronLeft} ${escapeHtml(t.backToBooks)}</a>
        <h1 class="page-title">${escapeHtml(isEdit ? (book.title?.trim() || `${currentCollection === 'myanmar' ? t.langMyanmar : t.langEnglish} #${book.number}`) : t.newBookTitle)}</h1>
        <p class="page-subtitle">${escapeHtml(isEdit ? `Record ID: ${book.id}` : 'Register a cleared PDF edition or upload a file to storage.')}</p>
      </div>
    </div>

    <form method="post" action="/admin/books" data-book data-dirty-guard class="editor-grid">
      <input type="hidden" name="operation" value="${isEdit ? 'edit' : 'add'}">
      ${isEdit ? `<input type="hidden" name="id" value="${escapeHtml(book.id)}">` : ''}
      ${lang === 'my' ? '<input type="hidden" name="return_lang" value="my">' : ''}

      <div class="editor-panel form-stack">
        <div class="form-row-2">
          <div class="field">
            <label class="field-label" for="book-collection">Collection (language)</label>
            <select class="select" id="book-collection" name="collection" required>
              <option value="myanmar" ${currentCollection === 'myanmar' ? 'selected' : ''}>${escapeHtml(t.langMyanmar)}</option>
              <option value="english" ${currentCollection === 'english' ? 'selected' : ''}>${escapeHtml(t.langEnglish)}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="book-number">Book number</label>
            <input class="input" id="book-number" name="number" type="text" inputmode="numeric" pattern="\\d{1,10}" maxlength="10" value="${escapeHtml(book?.number ?? '')}" placeholder="e.g. 01" required>
            <p class="field-hint">1–10 digits, unique within the selected collection.</p>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="book-title">Title (Myanmar or English)</label>
          <input class="input" id="book-title" name="title" type="text" maxlength="300" value="${escapeHtml(book?.title ?? '')}" placeholder="စာအုပ်အမည် သို့မဟုတ် Book title">
          <p class="field-hint">Supports Burmese Unicode and English titles (max 300 characters).</p>
        </div>

        <div class="form-row-2">
          <div class="field">
            <label class="field-label" for="book-position">Shelf position</label>
            <input class="input" id="book-position" name="position" type="number" step="1" value="${escapeHtml(book?.position ?? 0)}" required>
            <p class="field-hint">Smaller numbers appear earlier in the shelf.</p>
          </div>
          <div class="field">
            <label class="field-label" for="book-object-key">PDF object key</label>
            <input class="input" id="book-object-key" name="object_key" type="text" value="${escapeHtml(book?.object_key ?? '')}" placeholder="e.g. myanmar/01.pdf">
            <p class="field-hint">Leave blank when uploading a new PDF below.</p>
          </div>
        </div>

        <hr class="divider">

        <div class="field">
          <label class="field-label" for="book-file">${isEdit ? 'Replace PDF or attach EPUB' : 'Upload PDF file'}</label>
          <input class="input" id="book-file" type="file" name="file" accept="${isEdit ? '.pdf,.epub' : '.pdf'}">
          <p class="field-hint">Maximum 150 MiB. File headers are verified server-side (%PDF- or EPUB mimetype).</p>
          <output class="field-hint" role="status" aria-live="polite" style="font-weight:600;color:var(--ink-primary)"></output>
        </div>

        ${isEdit ? `
          <hr class="divider">
          <div class="field">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <span class="field-label">${escapeHtml(t.inlinePdfPreview)}</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                ${pdfExists ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(pdfHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.previewPdf)} ${icons.external}</a>` : ''}
                ${pdfExists ? `<button type="button" class="btn btn-secondary btn-sm" data-pdf-preview="${escapeHtml(pdfHref)}">${escapeHtml(t.loadInlinePdf)}</button>` : ''}
              </div>
            </div>
            ${pdfExists ? '<div class="preview-box" data-preview-container hidden></div>' : '<p class="field-hint">Inline preview is unavailable because the PDF file is missing in storage.</p>'}
          </div>
        ` : ''}
      </div>

      <aside class="editor-panel editor-sidebar form-stack" aria-label="Publication settings">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h2 class="card-title">Publication</h2>
          ${statusPill(currentStatus, t)}
        </div>

        <div class="field">
          <label class="field-label" for="book-status">Publication status</label>
          <select class="select" id="book-status" name="status">
            <option value="draft" ${currentStatus === 'draft' ? 'selected' : ''}>${escapeHtml(t.statusDraft)} — Hidden from catalogs</option>
            <option value="preview" ${currentStatus === 'preview' ? 'selected' : ''}>${escapeHtml(t.statusPreview)} — Local preview only</option>
            <option value="published" ${currentStatus === 'published' ? 'selected' : ''}>${escapeHtml(t.statusPublished)} — Public web &amp; mobile</option>
          </select>
        </div>

        <dl class="meta-list">
          <div class="meta-pair">
            <dt>PDF storage</dt>
            <dd>
              ${pdfExists === true
                ? `<span class="status-pill status-published">${icons.check} ${escapeHtml(t.storageVerified)}</span>`
                : pdfExists === false
                  ? `<span class="status-pill status-danger">${icons.alert} ${escapeHtml(t.storageMissing)}</span>`
                  : `<span class="status-pill status-draft">${escapeHtml(t.storagePending)}</span>`}
            </dd>
          </div>
          <div class="meta-pair">
            <dt>EPUB edition</dt>
            <dd>${book?.epub_key ? escapeHtml(book.epub_key) : 'None attached'}</dd>
          </div>
        </dl>

        <p class="field-hint">Publishing requires a verified PDF object in storage. Editorial rights and teacher approvals are tracked outside this schema.</p>

        <div class="sidebar-actions">
          <button type="submit" class="btn btn-primary">${escapeHtml(isEdit ? t.saveChanges : t.createEntry)}</button>
          <button type="submit" class="btn btn-secondary" data-draft-submit>${escapeHtml(t.saveDraft)}</button>
        </div>
      </aside>
    </form>
  `;
}

export function renderTalkList({ lang = 'en', talks, query }) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const q = (query.get('q') ?? '').trim();
  const qLower = q.toLowerCase();
  const kind = query.get('kind') ?? '';
  const status = query.get('status') ?? '';
  const sort = query.get('sort') ?? 'position';

  const filtered = talks.filter(talk => {
    if (kind && talk.kind !== kind) return false;
    if (status && talk.status !== status) return false;
    if (!qLower) return true;
    return `${talk.title ?? ''} ${talk.youtube_id ?? ''} ${talk.id ?? ''} ${talk.kind ?? ''}`.toLowerCase().includes(qLower);
  });

  filtered.sort((a, b) => {
    if (sort === 'title') return (a.title || a.id).localeCompare(b.title || b.id);
    if (sort === 'kind') return a.kind.localeCompare(b.kind) || a.position - b.position;
    if (sort === 'status') return a.status.localeCompare(b.status) || a.position - b.position;
    return a.position - b.position || String(a.id).localeCompare(String(b.id));
  });

  const kindLabels = { channel: t.kindChannel, playlist: t.kindPlaylist, video: t.kindVideo };
  const hasFilters = Boolean(q || kind || status || (sort && sort !== 'position'));

  return `
    <div class="page-head">
      <div>
        <div class="page-title-row">
          <h1 class="page-title">${escapeHtml(t.talksTitle)}</h1>
          <span class="count-pill">${filtered.length} / ${talks.length}</span>
        </div>
        <p class="page-subtitle">${escapeHtml(t.talksSubtitle)}</p>
      </div>
      <a class="btn btn-primary" href="${escapeHtml(safeUrl('/admin/talks/new', keepLang))}">+ ${escapeHtml(t.addTalk)}</a>
    </div>

    <section class="card" aria-label="${escapeHtml(t.talksTitle)}">
      <form class="filter-bar" method="get" action="/admin/talks" data-auto-filter>
        ${lang === 'my' ? '<input type="hidden" name="lang" value="my">' : ''}
        <label class="search-field">
          <span class="skip-link">${escapeHtml(t.searchTalksPlaceholder)}</span>
          ${icons.search}
          <input class="input" type="search" name="q" value="${escapeHtml(q)}" placeholder="${escapeHtml(t.searchTalksPlaceholder)}" aria-label="${escapeHtml(t.searchTalksPlaceholder)}">
        </label>
        <select class="select filter-select" name="kind" aria-label="${escapeHtml(t.allTalkKinds)}">
          <option value="">${escapeHtml(t.allTalkKinds)}</option>
          <option value="channel" ${kind === 'channel' ? 'selected' : ''}>${escapeHtml(t.kindChannel)}</option>
          <option value="playlist" ${kind === 'playlist' ? 'selected' : ''}>${escapeHtml(t.kindPlaylist)}</option>
          <option value="video" ${kind === 'video' ? 'selected' : ''}>${escapeHtml(t.kindVideo)}</option>
        </select>
        <select class="select filter-select" name="status" aria-label="${escapeHtml(t.allStatuses)}">
          <option value="">${escapeHtml(t.allStatuses)}</option>
          <option value="published" ${status === 'published' ? 'selected' : ''}>${escapeHtml(t.statusPublished)}</option>
          <option value="preview" ${status === 'preview' ? 'selected' : ''}>${escapeHtml(t.statusPreview)}</option>
          <option value="draft" ${status === 'draft' ? 'selected' : ''}>${escapeHtml(t.statusDraft)}</option>
        </select>
        <select class="select filter-select" name="sort" aria-label="${escapeHtml(t.sortLabel)}">
          <option value="position" ${sort === 'position' ? 'selected' : ''}>${escapeHtml(t.sortPosition)}</option>
          <option value="title" ${sort === 'title' ? 'selected' : ''}>${escapeHtml(t.sortTitle)}</option>
          <option value="kind" ${sort === 'kind' ? 'selected' : ''}>${escapeHtml(t.sortKind)}</option>
          <option value="status" ${sort === 'status' ? 'selected' : ''}>${escapeHtml(t.sortStatus)}</option>
        </select>
        <noscript><button type="submit" class="btn btn-secondary btn-sm">${escapeHtml(t.filterSubmit)}</button></noscript>
        ${hasFilters ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin/talks', keepLang))}">${escapeHtml(t.resetFilters)}</a>` : ''}
      </form>

      ${talks.length === 0 ? `
        <div class="empty-state">
          <p>No YouTube talk sources configured yet.</p>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(safeUrl('/admin/talks/new', keepLang))}">+ ${escapeHtml(t.addTalk)}</a>
        </div>
      ` : filtered.length === 0 ? `
        <div class="empty-state">
          <p>No talk sources match your search or filter criteria.</p>
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(safeUrl('/admin/talks', keepLang))}">${escapeHtml(t.resetFilters)}</a>
        </div>
      ` : `
        <div class="table-wrap">
          <table class="data-table responsive-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">YouTube source</th>
                <th scope="col">Position</th>
                <th scope="col">Status</th>
                <th scope="col" class="cell-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(talk => {
                const editHref = safeUrl(`/admin/talks/${encodeURIComponent(talk.id)}`, keepLang);
                const ytUrl = youtubeHref(talk.kind, talk.youtube_id);
                return `
                  <tr>
                    <td class="cell-primary" data-label="Title">
                      <div class="row-title">${escapeHtml(talk.title)}</div>
                      <div class="row-sub">ID: ${escapeHtml(talk.id)}</div>
                    </td>
                    <td data-label="Type"><span class="nav-tag">${escapeHtml(kindLabels[talk.kind] ?? talk.kind)}</span></td>
                    <td data-label="Source">
                      <div class="row-sub" style="margin-top:0;color:var(--ink-secondary)">${escapeHtml(talk.youtube_id)}</div>
                      <div class="row-sub">${escapeHtml(ytUrl)}</div>
                    </td>
                    <td data-label="Position" class="cell-num">${escapeHtml(talk.position)}</td>
                    <td data-label="Status">${statusPill(talk.status, t)}</td>
                    <td data-label="Actions" class="cell-right">
                      <div class="row-actions">
                        <a class="action-link" href="${escapeHtml(editHref)}">Edit</a>
                        <a class="action-link" href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.openYouTube)} ${icons.external}</a>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `}
    </section>
  `;
}

export function renderTalkEditor({ lang = 'en', talk = null }) {
  const t = adminCopy[lang] ?? adminCopy.en;
  const keepLang = lang === 'my' ? { lang: 'my' } : {};
  const isEdit = Boolean(talk?.id);
  const currentKind = talk?.kind ?? 'playlist';
  const currentStatus = talk?.status ?? 'draft';
  const listHref = safeUrl('/admin/talks', keepLang);
  const ytUrl = isEdit ? youtubeHref(talk.kind, talk.youtube_id) : '';
  const embedSrc = isEdit ? youtubeEmbedSrc(talk.kind, talk.youtube_id) : '';

  return `
    <div class="page-head">
      <div>
        <a class="action-link" style="padding-left:0;margin-bottom:6px" href="${escapeHtml(listHref)}">${icons.chevronLeft} ${escapeHtml(t.backToTalks)}</a>
        <h1 class="page-title">${escapeHtml(isEdit ? talk.title : t.newTalkTitle)}</h1>
        <p class="page-subtitle">${escapeHtml(isEdit ? `Record ID: ${talk.id}` : 'Add a YouTube channel, playlist, or individual Dhamma talk as a draft.')}</p>
      </div>
    </div>

    <form method="post" action="/admin/youtube" data-dirty-guard class="editor-grid">
      <input type="hidden" name="operation" value="${isEdit ? 'edit' : 'add'}">
      ${isEdit ? `<input type="hidden" name="id" value="${escapeHtml(talk.id)}">` : ''}
      ${lang === 'my' ? '<input type="hidden" name="return_lang" value="my">' : ''}

      <div class="editor-panel form-stack">
        ${!isEdit ? `
          <div class="field">
            <label class="field-label" for="talk-id">Record ID</label>
            <input class="input" id="talk-id" name="id" type="text" pattern="[\\w-]{1,100}" maxlength="100" value="" placeholder="e.g. sayadaw-talk-01" required>
            <p class="field-hint">Stable alphanumeric, underscore, or hyphen identifier.</p>
          </div>
        ` : ''}

        <div class="form-row-2">
          <div class="field">
            <label class="field-label" for="talk-kind">Source type</label>
            <select class="select" id="talk-kind" name="kind" required>
              <option value="playlist" ${currentKind === 'playlist' ? 'selected' : ''}>${escapeHtml(t.kindPlaylist)}</option>
              <option value="channel" ${currentKind === 'channel' ? 'selected' : ''}>${escapeHtml(t.kindChannel)}</option>
              <option value="video" ${currentKind === 'video' ? 'selected' : ''}>${escapeHtml(t.kindVideo)}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="talk-yt-id">YouTube ID</label>
            <input class="input" id="talk-yt-id" name="youtube_id" type="text" maxlength="100" value="${escapeHtml(talk?.youtube_id ?? '')}" placeholder="11-char video, playlist, or UC... channel ID" required>
            <p class="field-hint">Video (11 chars), Playlist (10–100 chars), or Channel (UC + 22 chars).</p>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="talk-title">Title (Myanmar or English)</label>
          <input class="input" id="talk-title" name="title" type="text" maxlength="300" value="${escapeHtml(talk?.title ?? '')}" placeholder="တရားတော်ခေါင်းစဉ် သို့မဟုတ် Talk title" required>
          <p class="field-hint">Displayed in the web and mobile Dhamma talks selector.</p>
        </div>

        <div class="field" style="max-width:240px">
          <label class="field-label" for="talk-position">Display position</label>
          <input class="input" id="talk-position" name="position" type="number" step="1" value="${escapeHtml(talk?.position ?? 0)}" required>
        </div>

        ${isEdit ? `
          <hr class="divider">
          <div class="field">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <span class="field-label">Source verification &amp; player preview</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <a class="btn btn-secondary btn-sm" href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.openYouTube)} ${icons.external}</a>
                <button type="button" class="btn btn-secondary btn-sm" data-talk-preview="${escapeHtml(embedSrc)}" data-talk-title="${escapeHtml(talk.title)}">${escapeHtml(t.loadPlayerPreview)}</button>
              </div>
            </div>
            <p class="field-hint">Source URL: ${escapeHtml(ytUrl)}. Player embeds only on explicit click (no autoplay).</p>
            <div class="preview-box" data-preview-container hidden></div>
          </div>
        ` : ''}
      </div>

      <aside class="editor-panel editor-sidebar form-stack" aria-label="Publication settings">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h2 class="card-title">Publication</h2>
          ${statusPill(currentStatus, t)}
        </div>

        <div class="field">
          <label class="field-label" for="talk-status">Publication status</label>
          <select class="select" id="talk-status" name="status">
            <option value="draft" ${currentStatus === 'draft' ? 'selected' : ''}>${escapeHtml(t.statusDraft)} — Hidden from catalogs</option>
            <option value="preview" ${currentStatus === 'preview' ? 'selected' : ''}>${escapeHtml(t.statusPreview)} — Local preview only</option>
            <option value="published" ${currentStatus === 'published' ? 'selected' : ''}>${escapeHtml(t.statusPublished)} — Public web &amp; mobile</option>
          </select>
        </div>

        <p class="field-hint">New talk sources default to Draft. Confirm speaker attribution and YouTube embedding permission before setting status to Published.</p>

        <div class="sidebar-actions">
          <button type="submit" class="btn btn-primary">${escapeHtml(isEdit ? t.saveChanges : t.createEntry)}</button>
          <button type="submit" class="btn btn-secondary" data-draft-submit>${escapeHtml(t.saveDraft)}</button>
        </div>
      </aside>
    </form>
  `;
}
