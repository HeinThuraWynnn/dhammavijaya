import { execFileSync } from 'node:child_process';
import { openCatalog } from './local.js';

const args = process.argv.slice(2);
const remote = args[0] === '--remote';
if (remote) args.shift();
const [id,kind,source,position,status,title] = args;
const formats = {video:/^[\w-]{11}$/,playlist:/^[\w-]{10,100}$/,channel:/^UC[\w-]{22}$/};
if (!/^[\w-]+$/.test(id ?? '') || !Object.hasOwn(formats,kind) || !formats[kind].test(source) ||
    !Number.isSafeInteger(Number(position)) || !['published','preview','draft'].includes(status) || !title?.trim()) {
  throw Error('Usage: node apps/api/manage-youtube.js [--remote] ENTRY_ID video|playlist|channel YOUTUBE_ID POSITION published|preview|draft "TITLE"');
}
const values = [id,kind,source,title,Number(position),status];
const sql = 'INSERT INTO youtube_sources(id,kind,youtube_id,title,position,status) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,youtube_id=excluded.youtube_id,title=excluded.title,position=excluded.position,status=excluded.status';
if (remote) {
  const quoted = values.map(v => typeof v === 'number' ? String(v) : "'" + v.replaceAll("'","''") + "'");
  execFileSync('wrangler',['d1','execute','dhammavijaya-library','--remote','--command',sql.replace(/\?/g,()=>quoted.shift())],{stdio:'inherit'});
} else {
  const db = openCatalog();
  try { db.prepare(sql).run(...values); } finally { db.close(); }
}
