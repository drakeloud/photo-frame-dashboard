// Home server for the frame: calendar and album data, on this computer only (127.0.0.1).
// The frame reaches it through its USB cable (adb reverse). Run: npm run home
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { listAlbum, photoBytes } from './album.js';
import { build, calendarUrl } from './calendar.js';
import { makeSorter } from './sort.js';

const PORT = 8791, DAY = 864e5, MIN = 60e3;
const here = path.dirname(fileURLToPath(import.meta.url));
const FAMILY = path.join(here, '../family.local.json');
const LINKS = path.join(here, '../links.local.json');
const CACHE = path.join(here, '.cache');
const PHOTOS = path.join(CACHE, 'photos');
const ADB = [process.env.ADB, path.join(os.homedir(), 'Library/Android/sdk/platform-tools/adb'), '/opt/homebrew/bin/adb', '/usr/bin/adb'].find((p) => p && existsSync(p));
const FRAME = process.env.FRAME_MODEL || 'FRAME156';
const run = promisify(execFile);
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);

mkdirSync(PHOTOS, { recursive: true, mode: 0o700 });
const family = JSON.parse(readFileSync(FAMILY, 'utf8'));
const sort = makeSorter(family);

const stateFile = path.join(CACHE, 'state.json');
let state = {
  calendar: { status: 'missing', updatedAt: null, events: [], meals: [] },
  album: { status: 'missing', updatedAt: null, photos: [] },
};
try { state = JSON.parse(readFileSync(stateFile, 'utf8')); } catch { /* first run */ }
function save() {
  writeFileSync(stateFile + '.tmp', JSON.stringify(state), { mode: 0o600 });
  renameSync(stateFile + '.tmp', stateFile);
}

// Errors must not print the links: fetch errors can carry the address.
const reason = (e) => String(e && e.message || e).replace(/https?:\/\/\S+/g, '<link>').slice(0, 160);
const links = () => JSON.parse(readFileSync(LINKS, 'utf8'));

async function refresh(key, link, work) {
  if (!link) { state[key].status = 'missing'; save(); return; }
  try {
    Object.assign(state[key], await work(link), { status: 'ok', updatedAt: new Date().toISOString() });
    log(key, 'updated');
  } catch (e) {
    state[key].status = 'error'; // keeps the last good data
    log(key, 'failed:', reason(e));
  }
  save();
}
const refreshCalendar = () => refresh('calendar', safeLinks().googleCalendarSecretAddress, async (link) => {
  const r = await fetch(calendarUrl(link), { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('Google answered ' + r.status);
  const now = Date.now();
  return build(await r.text(), sort, { from: now - 40 * DAY, to: now + 120 * DAY, timeZone: family.timeZone });
});
const refreshAlbum = () => refresh('album', safeLinks().appleSharedAlbumLink, async (link) => ({ photos: await listAlbum(link) }));
function safeLinks() {
  try { return links(); } catch (e) { log('links.local.json could not be read:', e.name); return {}; }
}

async function photo(id) {
  const p = state.album.photos.find((x) => x.id === id);
  if (!p) return null;
  const file = path.join(PHOTOS, id + '.jpg');
  if (!existsSync(file)) {
    const bytes = await photoBytes(p);
    writeFileSync(file + '.tmp', bytes, { mode: 0o600 });
    renameSync(file + '.tmp', file);
  }
  return readFileSync(file);
}

// Only the dashboard may read this. The Host check stops other sites from reaching it by DNS tricks.
const HOSTS = new Set(['127.0.0.1:' + PORT, 'localhost:' + PORT]);
const ORIGINS = new Set(['http://127.0.0.1:8765', 'http://127.0.0.1:5173', 'http://localhost:5173']);
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const send = (code, type, body, extra) => { res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra }); res.end(body); };
  if (!HOSTS.has(req.headers.host) || (origin && !ORIGINS.has(origin)) || req.method !== 'GET') return send(403, 'text/plain', 'no');
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  try {
    if (req.url === '/state.json') {
      const { calendar, album } = state;
      const photos = album.photos.map(({ id, o, date }) => ({ id, o, date }));
      return send(200, 'application/json', JSON.stringify({ calendar, album: { ...album, photos } }), { 'Cache-Control': 'no-store' });
    }
    const m = req.url.match(/^\/photo\/([A-Za-z0-9]+)$/);
    const bytes = m && await photo(m[1]);
    if (bytes) return send(200, 'image/jpeg', bytes, { 'Cache-Control': 'private, max-age=31536000, immutable' });
    send(404, 'text/plain', 'not found');
  } catch (e) {
    log('request failed:', reason(e));
    send(502, 'text/plain', 'unavailable');
  }
});

// The USB tunnel disappears whenever the cable or frame restarts, so keep putting it back.
let linked = null;
async function tunnel() {
  if (!ADB) return;
  let now = false;
  try {
    const { stdout } = await run(ADB, ['devices', '-l'], { timeout: 10000 });
    const row = stdout.split('\n').find((l) => /\sdevice\s/.test(l) && l.includes('model:' + FRAME + ' '));
    if (row) { await run(ADB, ['-s', row.split(/\s/)[0], 'reverse', 'tcp:' + PORT, 'tcp:' + PORT], { timeout: 10000 }); now = true; }
  } catch { /* frame unplugged or restarting */ }
  if (now !== linked) { linked = now; log(now ? 'frame connected over USB' : 'frame not connected over USB'); }
}

let seen = null;
function watchLinks() {
  let m = 0; try { m = statSync(LINKS).mtimeMs; } catch { /* missing */ }
  if (m === seen) return;
  seen = m; refreshCalendar(); refreshAlbum();
}
server.listen(PORT, '127.0.0.1', () => {
  log('ready on 127.0.0.1:' + PORT);
  watchLinks(); setInterval(watchLinks, 5000);
  tunnel(); setInterval(tunnel, 20000);
  setInterval(refreshCalendar, 5 * MIN);
  setInterval(refreshAlbum, 30 * MIN);
});
