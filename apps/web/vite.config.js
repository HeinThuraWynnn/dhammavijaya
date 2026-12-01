import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

import { localBooksApi } from '../api/local.js';

export default defineConfig({
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  plugins: [{ name: 'library-api', configureServer: localBooksApi, configurePreviewServer: localBooksApi }, {
    name: 'practice-offline-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const publicFiles = ['manifest.webmanifest', 'images.png', 'sayadaw-u-pandita.jpg', 'favicon.png', 'icon-192.png', 'icon-512.png',
        ...['cmaps', 'standard_fonts'].flatMap(dir => readdirSync(new URL('./public/pdfjs/' + dir + '/', import.meta.url)).map(file => 'pdfjs/' + dir + '/' + file))];
      const template = readFileSync(new URL('./service-worker.js', import.meta.url), 'utf8');
      const files = ['/', ...Object.keys(bundle).filter((file) => file !== 'index.html').map((file) => '/' + file),
        ...publicFiles.map((file) => '/' + file)];
      const hash = createHash('sha256').update(template).update(JSON.stringify(files));
      hash.update(readFileSync(new URL('./index.html', import.meta.url)));
      for (const file of publicFiles) hash.update(readFileSync(new URL('./public/' + file, import.meta.url)));
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__CACHE__', 'dhamma-shell-' + hash.digest('hex').slice(0, 16))
          .replace('__FILES__', JSON.stringify(files)),
      });
    },
  }],
});
