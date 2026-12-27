// Settings tab. To add an adjustment: give it a default and limits in prefs.js, then a row here.
import { choresOn, toggleChores } from './chores-view.js';
import { DEFAULTS, atEnd, prefs, savePrefs, step } from './prefs.js';

const App = window.App, D = window.DATA;
const deg = (v) => v + '°', pct = (v) => v + '%', hour = (v) => (v % 12 || 12) + (v < 12 ? ' AM' : ' PM');
const SECTIONS = [
  { title: 'Clothing scale', note: 'Uses the coldest “feels like” during school hours.', rows: [
    { key: 'heavy', icon: 'heavy', label: 'Heavy jacket', sub: 'below', show: deg, by: 1 },
    { key: 'jacket', icon: 'jacket', label: 'Jacket', sub: 'below', show: deg, by: 1 },
    { key: 'hoodie', icon: 'hoodie', label: 'Sweatshirt', sub: 'below (T-shirt above this)', show: deg, by: 1 },
    { key: 'shortsHigh', icon: 'shorts', label: 'Shorts', sub: 'if the day reaches', show: deg, by: 1 },
    { key: 'shortsLow', icon: 'shorts', label: 'Shorts', sub: 'and never drops below', show: deg, by: 1 },
  ] },
  { title: 'Rain and school day', note: 'Rain gear shows up when rain is likely in these hours.', rows: [
    { key: 'rain', icon: 'umbrella', label: 'Rain or snow gear', sub: 'when the chance is at least', show: pct, by: 10 },
    { key: 'start', icon: 'clock', label: 'School day starts', sub: 'leaving the house', show: hour, by: 1 },
    { key: 'end', icon: 'clock', label: 'School day ends', sub: 'back home', show: hour, by: 1 },
    { key: 'flip', icon: 'calendar', label: 'Show tomorrow', sub: 'starting at', show: hour, by: 1 },
  ] },
];
const mins = (v) => (v ? v + ' min' : 'Never');
const SCREEN = [{ title: 'Screensaver', note: 'Daytime shows your photos. Evening shows a dim clock. Tap the screen to wake it.', rows: [
  { key: 'saver', icon: 'photo', label: 'Daytime', sub: 'starts after no one touches it for', show: mins, by: 1 },
  { key: 'saverNight', icon: 'moon', label: 'Evening', sub: 'starts after no one touches it for', show: mins, by: 1 },
  { key: 'evening', icon: 'clock', label: 'Evening begins', sub: 'switch to the dim clock at', show: hour, by: 1 },
  { key: 'morning', icon: 'sunrise', label: 'Morning begins', sub: 'back to daytime at', show: hour, by: 1 },
  { key: 'back', icon: 'home', label: 'Back to Today', sub: 'from other pages after', show: mins, by: 1 },
] }];
const PAGES = [['weather', 'Weather'], ['screen', 'Screensaver'], ['chores', 'Chores']];
const CARDS = { weather: SECTIONS, screen: SCREEN, chores: [] };
let el = null, page = 'weather';
const pageKeys = () => CARDS[page].flatMap((s) => s.rows.map((r) => r.key)); // Reset covers only the open tab

function row(r) {
  const p = prefs(), [low, high] = atEnd(r.key, p), v = p[r.key];
  const btn = (by, icon, off) => '<button class="s-step" data-key="' + r.key + '" data-by="' + by + '"' + (off ? ' disabled' : '') + ' aria-label="' + (by < 0 ? 'Lower ' : 'Raise ') + r.label + '">' + App.icon(icon, 26) + '</button>';
  return '<div class="s-row">' + App.icon(r.icon, 30) + '<div class="s-text"><b>' + r.label + '</b><span>' + r.sub + '</span></div>' +
    btn(-r.by, 'minus', low) + '<output class="num">' + r.show(v) + '</output>' + btn(r.by, 'plus', high) + '</div>';
}
function chores() {
  return '<section class="card s-lists"><div class="label">Who has a chore list</div><div class="ce-who">' + D.people.map((p) =>
    '<button class="who-btn' + (choresOn(p.id) ? ' is-on' : '') + '" role="switch" aria-checked="' + choresOn(p.id) + '" data-list="' + App.esc(p.id) + '" style="' + App.pstyle(p) + '">' + App.avatar(p, 40) + '<span>' + App.esc(p.name) + ' · ' + (choresOn(p.id) ? 'On' : 'Off') + '</span></button>').join('') + '</div></section>';
}
function render() {
  const changed = pageKeys().some((k) => prefs()[k] !== DEFAULTS[k]);
  el.innerHTML = '<div class="settings"><header><h1 class="serif">Settings</h1><div class="seg">' + PAGES.map(([id, name]) => '<button data-page="' + id + '"' + (id === page ? ' class="is-on"' : '') + '>' + name + '</button>').join('') + '</div><div class="s-now">' + (page === 'weather' ? App.wearNote() : '') + '</div>' +
    '<button class="btn btn--ghost' + (changed ? '' : ' is-hidden') + '" data-reset>' + App.icon('undo', 22) + 'Reset</button></header><div class="s-grid">' +
    '<div>' + CARDS[page].map((s) => '<section class="card"><div class="label">' + s.title + '</div>' + s.rows.map(row).join('') + '<p>' + s.note + '</p></section>').join('</div><div>') + (page === 'chores' ? chores() : '') + '</div></div></div>';
}
function change(p) { savePrefs(p); render(); App.emit('data'); }

export function registerSettings() {
  const tab = document.createElement('button');
  tab.className = 'rail-item'; tab.dataset.go = 'settings';
  tab.innerHTML = App.icon('sliders', 26) + '<span>Settings</span>';
  document.querySelector('#railClock').after(tab); // on its own at the very bottom
  const view = document.createElement('section');
  view.className = 'view'; view.id = 'view-settings'; view.dataset.view = 'settings';
  document.querySelector('#banners').before(view);
  App.register('settings', {
    show(target) {
      if (!el) {
        el = target;
        el.addEventListener('click', (e) => {
          const s = e.target.closest('[data-key]'), list = e.target.closest('[data-list]');
          if (s) change(step(prefs(), s.dataset.key, +s.dataset.by));
          else if (e.target.closest('[data-page]')) { page = e.target.closest('[data-page]').dataset.page; render(); }
          else if (list) { toggleChores(list.dataset.list); render(); }
          else if (e.target.closest('[data-reset]')) {
            const old = prefs();
            change({ ...old, ...Object.fromEntries(pageKeys().map((k) => [k, DEFAULTS[k]])) });
            App.toast(PAGES.find(([id]) => id === page)[1] + ' settings reset', { icon: 'undo', undo: () => change(old) });
          }
        });
      }
      render();
    },
  });
}
