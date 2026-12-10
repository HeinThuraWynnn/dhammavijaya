export function pdfReaderHtml(library: string, worker: string) {
  return `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:">
  <style>
    html, body { margin: 0; min-height: 100%; background: #efe9dd; }
    #page { width: max-content; min-width: 100%; box-sizing: border-box; padding: 12px 12px 104px; text-align: center; }
    canvas { display: block; margin: auto; background: white; box-shadow: 0 2px 10px #0003; }
  </style>
</head>
<body>
  <main id="page"></main>
  <script type="module">
    const post = (type, data = {}) => window.ReactNativeWebView.postMessage(JSON.stringify({ type, ...data }));
    const toBytes = (base64) => Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    const moduleUrl = (base64) => URL.createObjectURL(new Blob([toBytes(base64)], { type: 'text/javascript' }));
    const stage = document.getElementById('page');
    let pdf, loading, transport, pageNumber = 1, zoom = 1, revision = 0, positionKey;
    function fail() {
      post('error');
    }
    try {
      const { GlobalWorkerOptions, PDFDataRangeTransport, getDocument } = await import(moduleUrl('${library}'));
      GlobalWorkerOptions.workerSrc = moduleUrl('${worker}');
      class LocalPdf extends PDFDataRangeTransport {
        requestDataRange(begin, end) { post('range', { begin, end }); }
      }

      async function render() {
        if (!pdf) return;
        const version = ++revision;
        const number = pageNumber;
        try {
          const page = await pdf.getPage(number);
          if (version !== revision) return;
          const natural = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: Math.max(1, document.documentElement.clientWidth - 24) / natural.width * zoom });
          const resolution = Math.min(window.devicePixelRatio || 1, 3072 / Math.max(viewport.width, viewport.height));
          // Only replace the visible canvas after the new page is fully rendered.
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width * resolution));
          canvas.height = Math.max(1, Math.floor(viewport.height * resolution));
          canvas.style.width = viewport.width + 'px';
          canvas.style.height = viewport.height + 'px';
          await page.render({ canvasContext: canvas.getContext('2d'), viewport, transform: [resolution, 0, 0, resolution, 0, 0] }).promise;
          if (version !== revision) return;
          stage.replaceChildren(canvas);
          post('page', { page: number, total: pdf.numPages });
          try { localStorage.setItem(positionKey, String(number)); } catch {}
        } catch {
          if (version === revision) fail();
        }
      }

      const pendingRanges = new Map();
      window.reader = {
        async open(size, bookId) {
          if (loading) return;
          try {
            positionKey = 'pdf-page:' + bookId;
            transport = new LocalPdf(size, new Uint8Array(0), true);
            loading = getDocument({ range: transport, disableStream: true, disableAutoFetch: true, isEvalSupported: false });
            pdf = await loading.promise;
            try { pageNumber = Math.max(1, Math.min(pdf.numPages, Number(localStorage.getItem(positionKey)) || 1)); } catch {}
            await render();
          } catch { fail(); }
        },
        bytes(begin, offset, end, base64) {
          const chunk = toBytes(base64);
          const range = pendingRanges.get(begin) ?? new Uint8Array(end - begin);
          range.set(chunk, offset - begin);
          if (offset + chunk.length === end) {
            pendingRanges.delete(begin);
            transport?.onDataRange(begin, range);
          } else {
            pendingRanges.set(begin, range);
          }
        },
        go(target) {
          if (!pdf || !Number.isInteger(target) || target < 1 || target > pdf.numPages || target === pageNumber) return;
          pageNumber = target;
          window.scrollTo(0, 0);
          void render();
        },
        zoom(delta) {
          const next = Math.max(0.75, Math.min(3, zoom + delta));
          if (next === zoom) return;
          zoom = next;
          void render();
        },
      };
      window.addEventListener('resize', () => { void render(); });
      post('ready');
    } catch { fail(); }
  </script>
</body>
</html>`;
}
