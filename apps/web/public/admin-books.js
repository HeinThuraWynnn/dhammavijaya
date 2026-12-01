(() => {
  const sidebar = document.getElementById('studio-sidebar');
  const backdrop = document.querySelector('[data-drawer-backdrop]');
  const openBtn = document.querySelector('[data-drawer-open]');
  const closeBtn = document.querySelector('[data-drawer-close]');

  function setDrawer(open) {
    if (!sidebar || !backdrop || !openBtn) return;
    sidebar.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    openBtn.setAttribute('aria-expanded', String(open));
    if (open) closeBtn?.focus({ preventScroll: true });
    else openBtn.focus({ preventScroll: true });
  }

  openBtn?.addEventListener('click', () => setDrawer(true));
  closeBtn?.addEventListener('click', () => setDrawer(false));
  backdrop?.addEventListener('click', () => setDrawer(false));

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (sidebar?.classList.contains('is-open')) setDrawer(false);
    document.querySelectorAll('details[data-menu][open]').forEach(menu => {
      menu.open = false;
    });
  });

  document.addEventListener('click', event => {
    document.querySelectorAll('details[data-menu][open]').forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });

  document.querySelectorAll('form[data-auto-filter]').forEach(form => {
    let timer;
    form.querySelectorAll('select').forEach(select => {
      select.addEventListener('change', () => form.requestSubmit());
    });
    const search = form.querySelector('input[type="search"]');
    search?.addEventListener('input', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => form.requestSubmit(), 280);
    });
  });

  let dirty = false;
  let submitting = false;
  const dirtyForm = document.querySelector('form[data-dirty-guard]');
  if (dirtyForm) {
    const markDirty = () => { dirty = true; };
    dirtyForm.addEventListener('input', markDirty);
    dirtyForm.addEventListener('change', markDirty);
    dirtyForm.querySelectorAll('[data-draft-submit]').forEach(button => {
      button.addEventListener('click', () => {
        const statusSelect = dirtyForm.elements.status;
        if (statusSelect) statusSelect.value = 'draft';
      });
    });
    dirtyForm.addEventListener('submit', () => {
      submitting = true;
      dirty = false;
    });
    window.addEventListener('beforeunload', event => {
      if (dirty && !submitting) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
  }

  document.querySelectorAll('[data-pdf-preview]').forEach(button => {
    button.addEventListener('click', () => {
      const container = button.closest('.field')?.querySelector('[data-preview-container]');
      if (!container) return;
      if (!container.hidden) {
        container.hidden = true;
        container.replaceChildren();
        return;
      }
      const frame = document.createElement('iframe');
      frame.className = 'preview-frame';
      frame.src = button.getAttribute('data-pdf-preview') || '';
      frame.title = 'PDF preview';
      container.replaceChildren(frame);
      container.hidden = false;
    });
  });

  document.querySelectorAll('[data-talk-preview]').forEach(button => {
    button.addEventListener('click', () => {
      const container = button.closest('.field')?.querySelector('[data-preview-container]');
      if (!container) return;
      if (!container.hidden) {
        container.hidden = true;
        container.replaceChildren();
        return;
      }
      const frame = document.createElement('iframe');
      frame.className = 'video-frame';
      frame.src = button.getAttribute('data-talk-preview') || '';
      frame.title = button.getAttribute('data-talk-title') || 'YouTube preview';
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      container.replaceChildren(frame);
      container.hidden = false;
    });
  });

  document.querySelectorAll('[data-login-btn]').forEach(link => {
    link.addEventListener('click', () => {
      const loading = link.getAttribute('data-loading-text');
      if (loading) link.textContent = loading;
      link.setAttribute('aria-disabled', 'true');
    });
  });

  document.querySelectorAll('[data-password-toggle]').forEach(toggle => {
    const inputId = toggle.getAttribute('aria-controls');
    const input = inputId ? document.getElementById(inputId) : null;
    if (!input) return;
    toggle.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      toggle.setAttribute('aria-pressed', String(!showing));
      const nextText = showing ? toggle.getAttribute('data-show-label') : toggle.getAttribute('data-hide-label');
      const nextAria = showing ? toggle.getAttribute('data-show-aria') : toggle.getAttribute('data-hide-aria');
      if (nextText) toggle.textContent = nextText;
      if (nextAria) toggle.setAttribute('aria-label', nextAria);
    });
  });

  document.querySelectorAll('form[data-login-form]').forEach(form => {
    const input = form.querySelector('input[name="password"]');
    const errorEl = form.querySelector('[data-password-error]');
    const submitBtn = form.querySelector('[data-login-submit]');
    if (!input || !submitBtn) return;

    input.addEventListener('input', () => {
      if (input.value.length > 0) {
        input.removeAttribute('aria-invalid');
        if (errorEl) {
          errorEl.hidden = true;
          errorEl.textContent = '';
        }
      }
    });

    form.addEventListener('submit', event => {
      if (input.value.length === 0) {
        event.preventDefault();
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) {
          errorEl.textContent = errorEl.getAttribute('data-empty-message') || 'Password is required.';
          errorEl.hidden = false;
        }
        input.focus();
        return;
      }
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
      const loadingText = submitBtn.getAttribute('data-loading-text');
      if (loadingText) submitBtn.textContent = loadingText;
    });
  });

  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches('form[data-book]')) return;
    const file = form.elements.file?.files?.[0];
    if (!file) return;
    event.preventDefault();
    const fields = new FormData(form);
    fields.delete('file');
    const format = file.name.split('.').pop()?.toLowerCase();
    const message = form.querySelector('output');
    const buttons = Array.from(form.querySelectorAll('button[type="submit"]'));
    if (!['pdf', 'epub'].includes(format)) {
      submitting = false;
      if (message) message.textContent = 'Choose a PDF or EPUB file.';
      return;
    }
    buttons.forEach(btn => { btn.disabled = true; });
    if (message) message.textContent = 'Uploading…';
    try {
      const response = await fetch(form.action + '?' + new URLSearchParams(fields), {
        method: 'POST',
        headers: { 'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/epub+zip' },
        body: file,
      });
      if (response.redirected || response.status === 401 || response.status === 403) {
        submitting = false;
        if (message) message.textContent = 'Sign in again and retry the upload.';
        return;
      }
      if (response.status !== 204) {
        submitting = false;
        if (message) {
          message.textContent = response.status === 413
            ? 'File exceeds the upload limit.'
            : (await response.text()) || 'Upload failed.';
        }
        return;
      }
      const next = response.headers.get('X-Saved-Location') || '/admin/books?saved=1';
      location.assign(next);
    } catch {
      submitting = false;
      if (message) message.textContent = 'Upload interrupted. Reload to check the book before retrying.';
    } finally {
      buttons.forEach(btn => { btn.disabled = false; });
    }
  });
})();
