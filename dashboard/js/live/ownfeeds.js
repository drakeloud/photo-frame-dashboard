// Calendar and photos fetched by the frame itself (see kiosk LiveFeeds.java), with no computer.
import { hash } from '../../server/calendar.js';
import { parseAlbum } from '../../server/album.js';
import CalendarWorker from './calendar.worker.js?worker&inline';

let worker = null, calls = 0;
const waiting = {};
function work(text, family) {
  if (!worker) {
    worker = new CalendarWorker();
    worker.onmessage = ({ data }) => { const w = waiting[data.id]; delete waiting[data.id]; if (w) (data.error ? w.no(new Error(data.error)) : w.ok(data.result)); };
    worker.onerror = () => { Object.values(waiting).forEach((w) => w.no(new Error('calendar worker failed'))); Object.keys(waiting).forEach((k) => delete waiting[k]); worker = null; };
  }
  return new Promise((ok, no) => { const id = ++calls; waiting[id] = { ok, no }; worker.postMessage({ id, text, family }); });
}
async function get(path) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
  try {
    const r = await fetch('/live/' + path, { signal: c.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}
// Which links are stored on this frame, or null when it can't fetch by itself (such as in a normal browser).
export async function ownLinks() {
  try { const s = JSON.parse(await get('status')); return s.calendar || s.album ? s : null; } catch (e) { return null; }
}
let last = { key: '', result: null };
export async function ownCalendar(family) {
  const text = await get('calendar'), key = new Date().toDateString() + hash(text);
  if (key !== last.key) last = { result: await work(text, family), key };
  return last.result;
}
export async function ownAlbum() {
  return parseAlbum(JSON.parse(await get('album'))).map((p) => ({ id: p.guid + '/' + p.id, o: p.o, date: p.date }));
}
