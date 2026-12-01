document.addEventListener('submit', async event => {
  const form = event.target;
  if (!form.matches('form[data-book]')) return;
  const file = form.elements.file.files[0];
  if (!file) return;
  event.preventDefault();
  const fields = new FormData(form);
  fields.delete('file');
  const format = file.name.split('.').pop().toLowerCase();
  const message = form.querySelector('output');
  if (!['pdf', 'epub'].includes(format)) {
    message.textContent = 'Choose a PDF or EPUB file.';
    return;
  }
  form.querySelector('button').disabled = true;
  message.textContent = 'Uploading…';
  try {
    const response = await fetch(form.action + '?' + new URLSearchParams(fields), {
      method: 'POST', headers: { 'Content-Type': format === 'pdf' ? 'application/pdf' : 'application/epub+zip' },
      body: file,
    });
    if (response.redirected) {
      message.textContent = 'Sign in again and retry the upload.';
      return;
    }
    if (response.status !== 204) {
      message.textContent = response.status === 413 ? 'File exceeds the upload limit.' :
        (await response.text()) || 'Upload failed.';
      return;
    }
    location.assign('/admin?saved=1');
  } catch {
    message.textContent = 'Upload interrupted. Reload to check the book before retrying.';
  } finally {
    form.querySelector('button').disabled = false;
  }
});
