// Reads an Apple shared album through its public link. Apple doesn't document this interface, so
// treat any failure as "keep the photos we already have".
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const HOST = /^p\d+-sharedstreams\.icloud\.com$/;

export function albumToken(link) {
  const u = new URL(String(link).trim());
  const token = u.hash.replace(/^#/, '').split(';')[0];
  if (u.protocol !== 'https:' || !/(^|\.)icloud\.com$/.test(u.hostname) || !/^[A-Za-z0-9_-]{8,200}$/.test(token)) {
    throw new Error('not an Apple shared album link (it should look like https://www.icloud.com/sharedalbum/#...)');
  }
  return token;
}
export function albumHost(token) {
  const code = token[0] === 'A' ? token[1] : token.slice(1, 3);
  if (/[_-]/.test(code)) return 'p01-sharedstreams.icloud.com'; // any server redirects to the right one
  const n = [...code].reduce((v, ch) => v * 62 + B62.indexOf(ch), 0);
  return 'p' + String(n).padStart(2, '0') + '-sharedstreams.icloud.com';
}

async function post(host, token, path, body) {
  const r = await fetch(`https://${host}/${token}/sharedstreams/${path}`, {
    method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout(20000),
  });
  if (r.status === 330) {
    const next = (await r.json())['X-Apple-MMe-Host'];
    if (!HOST.test(next)) throw new Error('unexpected album server');
    return { redirect: next };
  }
  if (!r.ok) throw new Error('Apple answered ' + r.status);
  return { data: await r.json() };
}

// The smallest copy that still fills the frame, else the largest there is.
export function pickSize(derivatives, want = 1920) {
  const list = Object.values(derivatives || {}).filter((d) => d.checksum && +d.width && +d.height)
    .sort((a, b) => a.width * a.height - b.width * b.height);
  return list.find((d) => Math.max(+d.width, +d.height) >= want) || list[list.length - 1] || null;
}

// Newest first: [{ id, guid, o: 'p' or 'l', date }]
export function parseAlbum(data) {
  return (data.photos || []).filter((p) => p.mediaAssetType !== 'video').map((p) => {
    const d = pickSize(p.derivatives);
    return d && { id: d.checksum, guid: p.photoGuid, o: +d.height > +d.width ? 'p' : 'l', date: (p.dateCreated || p.batchDateCreated || '').slice(0, 10) };
  }).filter((p) => p && /^[A-Za-z0-9]+$/.test(p.id) && /^\d{4}-\d\d-\d\d$/.test(p.date))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 500);
}

export async function listAlbum(link) {
  const token = albumToken(link);
  let host = albumHost(token);
  let r = await post(host, token, 'webstream', { streamCtag: null });
  if (r.redirect) { host = r.redirect; r = await post(host, token, 'webstream', { streamCtag: null }); }
  if (!r.data) throw new Error('album server kept redirecting');
  return parseAlbum(r.data).map((p) => ({ ...p, host, token }));
}

export async function photoBytes(p) {
  const { data } = await post(p.host, p.token, 'webasseturls', { photoGuids: [p.guid] });
  const item = data && data.items && data.items[p.id];
  if (!item) throw new Error('photo is no longer in the album');
  const url = new URL('https://' + item.url_location + item.url_path);
  if (!/(^|\.)icloud-content\.com$/.test(url.hostname)) throw new Error('unexpected photo server');
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('photo download failed: ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}
