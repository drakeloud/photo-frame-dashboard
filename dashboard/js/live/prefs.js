// Adjustments made on the Settings tab. Saved on the frame itself, so they work without the Mac.
export const DEFAULTS = { heavy: 32, jacket: 50, hoodie: 62, shortsHigh: 75, shortsLow: 55, rain: 50, start: 7, end: 16, flip: 15, saver: 2, evening: 21, saverNight: 2, morning: 6, back: 1 };
// Minutes to pick from; 0 is never.
const MINUTES = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60];
const CHOICES = { saver: MINUTES.concat(0), saverNight: MINUTES, back: [1, 2, 3, 5, 10] };
export const evening = (hour, p) => hour >= p.evening || hour < p.morning;

// Limits depend on the neighbours, so the clothing steps can never cross over.
export const limits = (key, p) => ({
  heavy: [-20, p.jacket - 1], jacket: [p.heavy + 1, p.hoodie - 1], hoodie: [p.jacket + 1, p.shortsHigh - 1],
  shortsHigh: [Math.max(p.hoodie, p.shortsLow) + 1, 100], shortsLow: [30, p.shortsHigh - 1],
  rain: [10, 100], start: [5, p.end - 1], end: [p.start + 1, 20], flip: [12, 22],
  evening: [17, 23], morning: [4, 11],
})[key];
export const atEnd = (key, p) => {
  if (CHOICES[key]) return [p[key] === CHOICES[key][0], p[key] === CHOICES[key][CHOICES[key].length - 1]];
  const [a, b] = limits(key, p);
  return [p[key] <= a, p[key] >= b];
};

export function clean(saved) {
  const p = { ...DEFAULTS };
  Object.keys(DEFAULTS).forEach((k) => { if (saved && Number.isInteger(saved[k])) p[k] = saved[k]; });
  const ok = Object.keys(p).every((k) => { if (CHOICES[k]) return CHOICES[k].includes(p[k]); const [a, b] = limits(k, p); return p[k] >= a && p[k] <= b; });
  return ok ? p : { ...DEFAULTS };
}
export function step(p, key, by) {
  const list = CHOICES[key];
  if (list) return { ...p, [key]: list[Math.min(list.length - 1, Math.max(0, list.indexOf(p[key]) + Math.sign(by)))] };
  const [a, b] = limits(key, p);
  return { ...p, [key]: Math.min(b, Math.max(a, p[key] + by)) };
}

const KEY = 'hq-prefs';
let current = null;
export function prefs() {
  if (!current) { let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* first run */ } current = clean(s); }
  return current;
}
export function savePrefs(p) { current = clean(p); try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (e) { /* storage full */ } }
