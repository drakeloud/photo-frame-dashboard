// Real data for live mode. Every feed is remembered in localStorage, so the frame still shows the
// last known data after a restart or while Wi-Fi is off. The frame fetches the calendar and photos
// itself when its links are stored on it; otherwise they come from the home server (server/server.js).
import { ownAlbum, ownCalendar, ownLinks } from './ownfeeds.js';
import { prefs } from './prefs.js';
import { tenDays } from './tenday.js';
import { pickWear, wearDay } from './wear.js';

const D = window.DATA, App = window.App;
const HOME = 'http://127.0.0.1:8791'; // the home server, through the USB cable
const MIN = 60e3, HOUR = 36e5;

const remember = (k, v) => { try { localStorage.setItem('hq-' + k, JSON.stringify(v)); } catch (e) { /* full: fine */ } };
const recall = (k) => { try { return JSON.parse(localStorage.getItem('hq-' + k)); } catch (e) { return null; } };
async function getJSON(url, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 15000);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

// ---------------------------------------------------------------- calendar + photos
const day = (s) => { const a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
const when = (s, allDay) => (allDay ? day(s) : new Date(s));
function applyHome(s) {
  D.events = s.calendar.events.map((e) => ({ ...e, start: when(e.start, e.allDay), end: when(e.end, e.allDay) }));
  // Planned meals are ordinary all-day events for everyone.
  s.calendar.meals.forEach((m) => {
    const start = App.dayStart(when(m.start, m.allDay)), kind = m.meal[0].toUpperCase() + m.meal.slice(1);
    D.events.push({ id: 'meal-' + m.id, title: kind + ': ' + m.title, food: m.title, kind, loc: m.loc || '', notes: m.notes || '', allDay: true, start, end: App.addDays(start, 1), people: D.ALL.slice(), everyone: true });
  });
  D.calendarInfo = { status: s.calendar.status, updatedAt: s.calendar.updatedAt };
  D.albumStatus = s.album.status;
  D.photos = s.album.photos.map((p) => ({ seed: p.id, o: p.o, date: p.date, place: '', from: '', tag: p.date }));
}
let lastHome = '';
function takeHome(s) {
  const key = JSON.stringify(s);
  if (key === lastHome) return;
  lastHome = key;
  applyHome(s); remember('home', s);
  App.emit('data');
  if (App.current === 'calendar') App.rerender();
}
let own = { calendar: { status: 'waiting', updatedAt: null, events: [], meals: [] }, album: { status: 'waiting', updatedAt: null, photos: [] } };
async function loadOwn(part, get) {
  let ok = true;
  // Wait first, then read `own`: the other feed may have finished meanwhile.
  try { const got = await get(); own = { ...own, [part]: { ...got, status: 'ok', updatedAt: new Date().toISOString() } }; } catch (e) { ok = false; own = { ...own, [part]: { ...own[part], status: 'error' } }; }
  takeHome(own);
  return ok;
}
async function startCalendarAndPhotos(family) {
  const has = await ownLinks();
  if (!has) { loadHome(); setInterval(loadHome, 30e3); return; }
  const last = recall('home');
  if (last) own = { calendar: last.calendar, album: last.album.photos.every((p) => p.id.includes('/')) ? last.album : own.album };
  if (has.calendar) keep(() => loadOwn('calendar', () => ownCalendar(family)), 5 * MIN);
  if (has.album) keep(() => loadOwn('album', async () => ({ photos: await ownAlbum() })), 30 * MIN);
}
async function loadHome() {
  let s;
  try { s = await getJSON(HOME + '/state.json'); } catch (e) { return; } // keep what we have
  takeHome(s);
}

// ---------------------------------------------------------------- weather (Open-Meteo)
const COND = (c, isDay) => {
  if (c <= 1) return isDay ? ['sun', 'Sunny'] : ['moon', 'Clear'];
  if (c === 2) return ['partly', 'Partly cloudy'];
  if (c === 3) return ['cloud', 'Overcast'];
  if (c === 45 || c === 48) return ['cloud', 'Fog'];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['snow', 'Snow'];
  if (c === 56 || c === 57 || c === 66 || c === 67) return ['rain', 'Freezing rain'];
  if (c >= 95) return ['rain', 'Storms'];
  return ['rain', c <= 55 ? 'Drizzle' : 'Rain'];
};
let W = null;
function hoursFrom(now) {
  const t = Math.floor(now / HOUR) * 3600, i = W ? W.hourly.time.indexOf(t) : -1;
  return i < 0 ? [] : W.hourly.time.slice(i).map((x, k) => ({ at: x * 1000, t: Math.round(W.hourly.temperature_2m[i + k]), feels: Math.round((W.hourly.apparent_temperature || W.hourly.temperature_2m)[i + k]), p: W.hourly.precipitation_probability[i + k] || 0, code: W.hourly.weather_code[i + k], isDay: W.hourly.is_day[i + k] }));
}
function liveWeather() {
  App.wear = () => {
    const off = wearDay(App.now(), prefs().flip), w = App.wearOn(App.addDays(App.dayStart(App.now()), off));
    return w && { ...w, when: off ? 'tomorrow' : 'today' };
  };
  App.tenDays = () => tenDays(W && W.daily, +App.dayStart(App.now())).map((d) => { const [cond, label] = COND(d.code == null ? 3 : d.code, 1); return { ...d, cond, label: d.code == null ? '' : label }; });
  // What to wear for the school hours of a day.
  App.wearOn = (d) => {
    if (!W) return null;
    const p = prefs();
    const from = +new Date(d).setHours(p.start) / 1000, to = +new Date(d).setHours(p.end) / 1000, h = W.hourly;
    const list = h.time.map((t, i) => ({ t, feels: (h.apparent_temperature || h.temperature_2m)[i], wet: (h.precipitation_probability[i] || 0) >= p.rain, code: h.weather_code[i] }))
      .filter((x) => x.t >= from && x.t < to && x.feels != null)
      .map((x) => ({ ...x, snow: x.wet && COND(x.code, 1)[0] === 'snow' }));
    return pickWear(list, p);
  };
  App.hourly = (count) => hoursFrom(+App.now()).slice(0, count).map((x, i) => {
    const h = new Date(x.at).getHours();
    return { h, t: x.t, c: COND(x.code, x.isDay)[0], p: x.p, label: i === 0 ? 'Now' : (h % 12 || 12) + (h >= 12 ? 'p' : 'a') };
  });
  App.weatherNow = () => {
    const now = +App.now(), list = hoursFrom(now);
    if (!list.length) return { temp: '–', feels: '–', cond: 'cloud', label: 'No forecast', hi: '–', lo: '–', summary: 'Waiting for the weather', advice: '', missing: true };
    const fresh = now - W.current.time * 1000 < 2 * HOUR;
    const [cond, label] = fresh ? COND(W.current.weather_code, W.current.is_day) : COND(list[0].code, list[0].isDay);
    const temp = fresh ? Math.round(W.current.temperature_2m) : list[0].t;
    const feels = fresh && W.current.apparent_temperature != null ? Math.round(W.current.apparent_temperature) : list[0].feels;
    const today = App.dayStart(new Date(now)), end = +App.addDays(today, 1);
    let d = 0; W.daily.time.forEach((t, i) => { if (t * 1000 <= now) d = i; });
    // Look to the end of the day, or at least the next six hours in the evening.
    const ahead = list.filter((x, i) => x.at < end || i < 6);
    const wet = ahead.findIndex((x) => x.p >= 50);
    const at = (i) => App.fmt.hour(new Date(ahead[i].at));
    let summary, advice;
    if (wet > -1) {
      const kind = COND(ahead[wet].code, 1)[0] === 'snow' ? 'Snow' : 'Rain';
      let stop = wet; while (stop < ahead.length && ahead[stop].p >= 50) stop++;
      summary = wet > 0 ? kind + ' likely from ' + at(wet) : stop < ahead.length ? kind + ' likely until ' + at(stop) : kind + ' likely for hours';
      advice = kind === 'Snow' ? 'Boots and gloves' : 'Take a rain jacket';
    } else {
      summary = 'Looks dry';
      advice = temp < 20 ? 'Bundle up, it’s bitter out' : temp < 40 ? 'Winter coats' : temp < 58 ? 'Jacket weather' : temp < 85 ? 'Light layers' : 'Stay cool, drink water';
    }
    return { temp, feels, wet: wet > -1, cond, label, night: !(fresh ? W.current.is_day : list[0].isDay), hi: Math.round(W.daily.temperature_2m_max[d]), lo: Math.round(W.daily.temperature_2m_min[d]), summary, advice };
  };
}
async function loadWeather(family) {
  const q = new URLSearchParams({
    latitude: family.place.lat, longitude: family.place.lon, timezone: family.timeZone, timeformat: 'unixtime', forecast_days: 10, temperature_unit: 'fahrenheit', precipitation_unit: 'inch',
    hourly: 'temperature_2m,apparent_temperature,precipitation_probability,weather_code,is_day', current: 'temperature_2m,apparent_temperature,weather_code,is_day', daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum',
  });
  let w;
  try { w = await getJSON('https://api.open-meteo.com/v1/forecast?' + q); } catch (e) { return false; }
  if (!w.hourly || !w.daily || !w.current) return false;
  W = w; remember('weather', w); App.emit('data');
  return true;
}

// ---------------------------------------------------------------- Pokémon of the day (PokéAPI)
const POKEMON = 1025;
// Steps through every Pokémon once before any repeats (421 shares no factor with 1025).
export const pokemonFor = (d) => (Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 421) % POKEMON + 1;
const REGIONS = { i: 'Kanto', ii: 'Johto', iii: 'Hoenn', iv: 'Sinnoh', v: 'Unova', vi: 'Kalos', vii: 'Alola', viii: 'Galar', ix: 'Paldea' };
export async function getPokemon(id) {
  const [p, s] = await Promise.all([getJSON('https://pokeapi.co/api/v2/pokemon/' + id), getJSON('https://pokeapi.co/api/v2/pokemon-species/' + id)]);
  const en = (list) => (list || []).filter((x) => x.language.name === 'en');
  const text = en(s.flavor_text_entries).pop(), inches = Math.round(p.height * 3.937);
  return {
    id, name: (en(s.names)[0] || p).name, genus: (en(s.genera)[0] || { genus: '' }).genus,
    types: p.types.map((t) => t.type.name), region: REGIONS[s.generation.name.replace('generation-', '')] || '',
    height: Math.floor(inches / 12) + '′ ' + (inches % 12) + '″', weight: (p.weight * 0.220462).toFixed(p.weight < 45 ? 1 : 0) + ' lb',
    ability: (p.abilities.filter((a) => !a.is_hidden)[0] || p.abilities[0]).ability.name.replace(/-/g, ' '),
    fact: text ? text.flavor_text.replace(/\u00ad\s*/g, '').replace(/\s+/g, ' ') : '',
    img: p.sprites.other['official-artwork'].front_default || p.sprites.front_default,
    legendary: s.is_legendary || s.is_mythical,
  };
}
let pokemonBusy = false;
async function loadPokemon() {
  const id = pokemonFor(App.now());
  if (pokemonBusy || (D.pokemon && D.pokemon.id === id)) return true;
  pokemonBusy = true;
  try { D.pokemon = await getPokemon(id); remember('pokemon', D.pokemon); } catch (e) { return false; } finally { pokemonBusy = false; }
  App.emit('data');
  return true;
}

// ---------------------------------------------------------------- start
export function fillData(family) {
  D.people = family.people.map((p) => ({ ...p, home: true, status: '' }));
  D.ALL = D.people.map((p) => p.id);
  D.events = []; D.busyExtras = []; D.photos = []; D.pokemon = null;
  D.place = family.place.name;
  D.calendarInfo = { status: 'waiting', updatedAt: null }; D.albumStatus = 'waiting';
  App.img = (id) => (id.includes('/') ? '/live/photo/' : HOME + '/photo/') + id;
  const home = recall('home'); if (home) { try { applyHome(home); } catch (e) { /* older format */ } }
  W = recall('weather');
  const poke = recall('pokemon'); if (poke && poke.id === pokemonFor(new Date())) D.pokemon = poke;
  liveWeather();
}
// Wi-Fi comes up after the dashboard at boot, so retry quickly until the first success.
function keep(fn, every) {
  (async function again() {
    let ok = false;
    try { ok = await fn(); } finally { setTimeout(again, ok ? every : 20e3); }
  })();
}
export function startFeeds(family) {
  keep(() => loadWeather(family), 15 * MIN);
  keep(loadPokemon, 5 * MIN); // cheap: only fetches after midnight
  startCalendarAndPhotos(family);
}
