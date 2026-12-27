// Turns a calendar entry's notes (plain text or Google's HTML) into simple lines to show:
// [{ kind: 'head' | 'item' | 'text', text }]. Text only: callers must still escape it.
const ENTITIES = { nbsp: ' ', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', hellip: '…', bull: '•', amp: '&' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (all, d, x, n) => {
  const code = d ? +d : x ? parseInt(x, 16) : 0;
  if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  return ENTITIES[n.toLowerCase()] || all;
});
const NAMED = /^(ingredients|instructions|directions|method|steps|notes?|tips?)\s*:?$/i;

export function parseNotes(raw) {
  const text = decode(String(raw || '').replace(/\r/g, '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<li\b[^>]*>\s*(?:<p\b[^>]*>)?/gi, '\n\u0001').replace(/<h\d\b[^>]*>/gi, '\n\u0002')
    .replace(/<\/t[dh]>/gi, ' ').replace(/<br\s*\/?>|<\/?(?:p|div|li|ul|ol|h\d|hr|tr|table|section)\b[^>]*>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, ''));
  const out = [];
  text.split('\n').forEach((line) => {
    // Links can't be opened on the frame, so leave them out.
    const s = line.replace(/https?:\/\/\S+/gi, '').replace(/[ \t\u00a0]+/g, ' ').trim();
    const t = s.replace(/^[\u0001\u0002]\s*/, '').replace(/^[-*•]\s+/, '').trim();
    if (!/[\p{L}\p{N}]/u.test(t)) return;
    if (s[0] === '\u0002' || NAMED.test(t)) out.push({ kind: 'head', text: t.replace(/\s*:$/, '') });
    else out.push({ kind: s[0] === '\u0001' || /^[-*•]\s/.test(s) ? 'item' : 'text', text: t });
  });
  return out;
}
// A recipe with both parts is shown side by side: { intro, ingredients, steps }, or null.
export function recipe(lines) {
  const at = (re) => lines.findIndex((l) => l.kind === 'head' && re.test(l.text));
  const a = at(/^ingredients$/i), b = at(/^(instructions|directions|method|steps)$/i);
  if (a < 0 || b < a) return null;
  return { intro: lines.slice(0, a), ingredients: lines.slice(a + 1, b), steps: lines.slice(b + 1) };
}
