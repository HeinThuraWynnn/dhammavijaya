import { accounts } from './accounts.js';
import { admin } from './admin.js';
import { bookList, shelfQuery } from './books.js';

const headers = {
  'Access-Control-Allow-Origin': 'https://appassets.androidplatform.net',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Range, Content-Length',
  'Cache-Control': 'no-store',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const landingHost = url.hostname === 'dhammavijaya.dhammavijaya.workers.dev';
    const requestedPath = url.pathname;
    const path = requestedPath.startsWith('/preview/') ? requestedPath.slice('/preview'.length) : requestedPath;
    if (landingHost && requestedPath === '/') {
      const landingUrl = new URL('/about/', url);
      return env.ASSETS.fetch(new Request(landingUrl, request));
    }
    if (requestedPath === '/preview') return Response.redirect(new URL('/preview/', url), 308);
    if (path.startsWith('/api/v1/auth/')) return accounts(request, env, url);
    if (path === '/admin' || path.startsWith('/admin/')) return admin(request, env, path);
    if (!path.startsWith('/api/')) {
      if (requestedPath.startsWith('/preview/')) {
        const assetUrl = new URL(request.url);
        assetUrl.pathname = path === '/sw.js' ? '/preview/sw.js' : path || '/';
        return env.ASSETS.fetch(new Request(assetUrl, request));
      }
      return env.ASSETS.fetch(request);
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405, headers});
    if (path === '/api/v1/mobile/update-policy') {
      const platform = url.searchParams.get('platform');
      if (platform !== 'android' && platform !== 'ios') {
        return Response.json({ error: 'platform must be android or ios' }, { status: 400, headers });
      }
      const suffix = platform.toUpperCase();
      return Response.json({
        minimumVersion: env[`MOBILE_MIN_VERSION_${suffix}`] || '0.0.0',
        updateUrl: env[`MOBILE_UPDATE_URL_${suffix}`] || '',
        messageMy: env.MOBILE_UPDATE_MESSAGE_MY || '',
        messageEn: env.MOBILE_UPDATE_MESSAGE_EN || '',
      }, { headers });
    }
    if (path === '/api/v1/youtube') {
      const {results} = await env.DB.prepare("SELECT id,kind,youtube_id,title FROM youtube_sources WHERE status='published' ORDER BY position,id").all();
      return Response.json(results, {headers});
    }
    if (path === '/api/v1/books') {
      const { results } = await env.DB.prepare(shelfQuery("'published'")).all();
      return Response.json(bookList(results), {headers});
    }
    const match = path.match(/^\/api\/v1\/books\/([\w-]+)\/pdf$/);
    const book = match && await env.DB.prepare("SELECT object_key FROM books WHERE id = ? AND status = 'published'").bind(match[1]).first();
    if (!book) return new Response(null, {status:404, headers});
    const object = request.method === 'HEAD' ? await env.BOOKS.head(book.object_key) :
      await env.BOOKS.get(book.object_key, {range:request.headers});
    if (!object) return new Response(null, {status:404, headers});
    const responseHeaders = new Headers(headers);
    responseHeaders.set('Content-Type','application/pdf');
    responseHeaders.set('Accept-Ranges','bytes');
    responseHeaders.set('Content-Length', String(object.range?.length ?? object.size));
    if (object.range) {
      const {offset,length} = object.range;
      responseHeaders.set('Content-Range', `bytes ${offset}-${offset+length-1}/${object.size}`);
    }
    return new Response(object.body ?? null, {status:object.range ? 206 : 200, headers:responseHeaders});
  },
};
