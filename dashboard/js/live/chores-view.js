// Chores tab: one lane per person for today, plus an edit mode to add, change and remove chores.
import { DAY_NAMES, EVERY, SCHOOL, WEEKEND, clean, clearCopied, copyDay, dateKey, daysFor, daysText, dueOn, isDone, regular, removeChore, saveChore, setDone, tidyDays, week } from './chores.js';

import { giveCatches, nameOf, prizeOf, takeBack } from './catches.js';

const App = window.App, D = window.DATA, KEY = 'hq-chores';
// Only pictures that Android 8.1 can draw (Emoji 5 or older).
const IDEAS = [['Make bed', '🛏️'], ['Brush teeth', '😁'], ['Get dressed', '👕'], ['Pack backpack', '🎒'], ['Homework', '✏️'], ['Read', '📖'], ['Clear the table', '🍽️'], ['Clean room', '✨'], ['Take out trash', '🗑️'], ['Shower', '🚿']];
const PICS = ['🛏️', '😁', '👕', '🎒', '✏️', '📖', '🍽️', '✨', '🗑️', '🚿', '🐶', '🐱', '🐟', '🌳', '🌱', '♻️', '👟', '🧦', '🎹', '⚽', '🚗', '❄️', '🥄', '🍎', '🛁', '📬', '📱', '⭐'];
const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
const V = { el: null, edit: false, off: 0, day: '', busy: {} };
let state = clean(null);
try { state = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first run */ }

function update(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { App.toast('Couldn’t save chores on the frame', { icon: 'x' }); }
  giveCatches(choresToday());
  if (V.el) render();
  App.emit('data');
}
function uncheck(day, id, pid) {
  takeBack(pid);
  update(setDone(state, day, id, pid, false));
}
const people = () => D.people.filter((p) => !state.hidden.includes(p.id));
// Everyone with chores today, for the Today page.
export const choresToday = () => people().map((p) => {
  const list = dueOn(state, App.now(), p.id);
  return { person: p, total: list.length, done: list.filter((c) => isDone(state, App.now(), c.id, p.id)).length };
}).filter((x) => x.total);
// Used by the Settings tab. Switching a list off keeps its chores for later.
export const choresOn = (pid) => !state.hidden.includes(pid);
export function toggleChores(pid) {
  const hidden = choresOn(pid) ? state.hidden.concat(pid) : state.hidden.filter((x) => x !== pid);
  if (D.people.every((p) => hidden.includes(p.id))) return App.toast('Keep at least one chore list on', { icon: 'person' });
  update({ ...state, hidden });
}
const editing = () => V.edit || !state.list.length;
const viewed = () => App.addDays(App.now(), V.off); // the day picked at the top: today or one of the next six
const nice = (d) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const when = (c, pid) => (c.date ? 'Just ' + nice(new Date(c.date + 'T12:00')) : daysText(daysFor(c, pid)));
const listFor = (pid) => (editing() ? state.list.filter((c) => c.who.includes(pid) && (!c.date || c.date >= dateKey(App.now()))) : dueOn(state, viewed(), pid));

function row(c, pid) {
  const done = !editing() && isDone(state, viewed(), c.id, pid);
  return '<button class="ch' + (done ? ' is-done' : '') + '" data-ch="' + App.esc(c.id) + '" data-who="' + App.esc(pid) + '">' +
    '<span class="ch-emoji">' + App.esc(c.emoji) + '<span class="ch-check"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 12.5l4.5 4.5L19 7"/></svg></span></span>' +
    '<span class="ch-text"><b>' + App.esc(c.title) + '</b>' + (editing() ? '<small>' + when(c, pid) + '</small>' : '') + '</span></button>';
}
function lane(p) {
  const now = App.now(), list = listFor(p.id), done = list.filter((c) => isDone(state, viewed(), c.id, p.id)).length;
  const all = !editing() && list.length > 0 && done === list.length;
  return '<section class="ch-lane" style="' + App.pstyle(p) + '"><header class="ch-head">' + App.avatar(p, 42) + '<div><b>' + App.esc(p.name) + '</b></div>' +
    (editing() || V.off || !list.length ? '' : '<div class="ch-ring">' + App.ring(done, list.length, 46) + '<span class="num">' + (all ? '✓' : done + '/' + list.length) + '</span></div>') +
    (editing() ? '' : '<button class="ch-once" data-once="' + App.esc(p.id) + '" aria-label="Add a one-time chore for ' + App.esc(p.name) + '">' + App.icon('plus', 24) + '</button>') + '</header>' +
    '<div class="ch-list' + (list.length > (people().length < 4 ? 12 : 6) ? ' is-tight' : '') + '">' + list.map((c) => row(c, p.id)).join('') +
    (editing() ? '<button class="ch-add" data-add="' + App.esc(p.id) + '">' + App.icon('plus', 24) + 'Add chore</button>' : list.length ? '' : '<div class="ch-none serif"><i>Nothing ' + (V.off ? 'yet' : 'today') + '</i></div>') +
    (all ? '<div class="ch-alldone serif">All done<i>!</i></div>' : '') + '</div>' +
    (editing() ? '' : '<div class="ch-week"><div class="ch-week-row">' + week(state, now, p.id).map((w, i) =>
      '<span class="' + (w === 'ahead' || w === 'none' ? 'is-future ' : '') + (w === 'done' ? 'is-hit ' : '') + (i === (now.getDay() + 6) % 7 ? 'is-today' : '') + '"><i></i>' + 'MTWTFSS'[i] + '</span>').join('') + '</div></div>') +
    '</section>';
}
function render() {
  const now = viewed(), due = people().flatMap((p) => dueOn(state, now, p.id).map((c) => isDone(state, now, c.id, p.id)));
  const scroll = App.$$('.ch-list', V.el).map((x) => x.scrollTop);
  V.day = dateKey(App.now());
  V.el.innerHTML = '<div class="tasks"><header class="t-head"><div class="t-title"><div class="label">' + (editing() ? 'Tap a chore to change it' : nice(now)) + '</div>' +
    '<h1 class="serif">' + (editing() ? 'Edit chores' : 'Chores') + '</h1></div>' +
    (editing() ? '' : '<div class="seg t-days">' + EVERY.map((i) => '<button data-off="' + i + '"' + (i === V.off ? ' class="is-on"' : '') + '>' + (i ? DAY_NAMES[App.addDays(App.now(), i).getDay()] : 'Today') + '</button>').join('') + '</div>') +
    (editing() || V.off || !due.length ? '' : '<div class="t-progress"><span class="num">' + due.filter(Boolean).length + '<small>/' + due.length + '</small></span><span class="label">done</span></div>') +
    (editing() ? '' : '<button class="btn btn--ghost" data-copy>Copy</button>') +
    (state.list.length ? '<button class="btn ' + (V.edit ? 'btn--solid' : 'btn--ghost') + '" data-edit>' + App.icon(V.edit ? 'check' : 'sliders', 22) + (V.edit ? 'Done' : 'Edit') + '</button>' : '') +
    '</header><div class="ch-lanes' + (people().length < 4 ? ' is-wide' : '') + '" style="grid-template-columns:repeat(' + people().length + ',minmax(0,1fr))">' + people().map(lane).join('') + '</div></div>';
  App.$$('.ch-list', V.el).forEach((x, i) => { x.scrollTop = scroll[i] || 0; });
}

function check(c, pid, btn) {
  if (V.off) return App.toast('You can check this off on ' + nice(viewed()), { icon: 'calendar' });
  const day = App.now(), key = c.id + ':' + pid;
  if (V.busy[key]) return;
  if (isDone(state, day, c.id, pid)) return uncheck(day, c.id, pid);
  V.busy[key] = true; btn.classList.add('is-checking');
  setTimeout(() => {
    delete V.busy[key];
    update(setDone(state, day, c.id, pid, true));
    const all = dueOn(state, day, pid).every((x) => isDone(state, day, x.id, pid));
    App.toast(all ? '<b>' + App.esc(App.person(pid).name) + '</b> caught <b>' + App.esc(nameOf(prizeOf(pid)) || 'a new Pokémon') + '</b>! +1 star' : '<b>' + App.esc(c.title) + '</b> done', { icon: all ? 'star' : 'check', undo: () => uncheck(day, c.id, pid) });
  }, 350);
}

// Copy a weekday's regular chores onto the day being viewed.
function copySheet() {
  const to = viewed(), copied = (state.extra[dateKey(to)] || []).length;
  App.sheet('<div class="sheet-pad ce"><div class="label">Add chores to ' + nice(to) + '</div><h2 class="serif sheet-h">Copy from…</h2><div class="cp-days">' +
    DAYS.map(([d, n]) => { const k = new Set(regular(state, d).map((x) => x.split(":")[0])).size; return '<button data-from="' + d + '"' + (k && d !== to.getDay() ? '' : ' disabled') + '><b>' + n + '</b><span>' + (k ? k + (k === 1 ? ' chore' : ' chores') : 'None') + '</span></button>'; }).join('') + '</div>' +
    '<p class="cp-note">Only changes ' + nice(to) + '. To fill another day, pick it at the top of the Chores page first.</p>' +
    (copied ? '<div class="sheet-actions"><button class="btn btn--ghost ce-del" data-clear>Remove copied chores</button></div>' : '') + '</div>', {
    cls: 'sheet--wide',
    onMount(s, close) {
      s.addEventListener('click', (e) => {
        const b = e.target.closest('[data-from], [data-clear]'), before = state.extra;
        if (!b) return;
        close();
        update('clear' in b.dataset ? clearCopied(state, to) : copyDay(state, +b.dataset.from, to));
        App.toast('clear' in b.dataset ? 'Copied chores removed' : '<b>' + DAY_NAMES[b.dataset.from] + '</b> chores copied to ' + nice(to), { icon: 'check', undo: () => update({ ...state, extra: before }) });
      });
    },
  });
}

// once: start as a one-time chore for the day being viewed
function sheet(old, pid, once) {
  const day = (old && old.date) || dateKey(viewed());
  const c = old ? { ...old } : { ...(once ? { date: day } : {}), id: 'c' + Date.now().toString(36), title: '', emoji: '⭐', who: [pid], days: once ? [] : EVERY, since: dateKey(App.now()) };
  App.sheet('<div class="sheet-pad ce"><div class="label">' + (old ? 'Change chore' : 'New chore') + '</div>' +
    '<input class="big-input" maxlength="40" placeholder="What needs doing?" aria-label="Chore name" autocomplete="off" autocapitalize="sentences" value="' + App.esc(c.title) + '">' +
    '<div class="ce-cols"><div>' + (old ? '' : '<div class="label">Quick picks</div><div class="ce-ideas">' + IDEAS.map((x, i) => '<button data-idea="' + i + '">' + x[1] + ' ' + x[0] + '</button>').join('') + '</div>') +
    '<div class="label">Picture</div><div class="ce-pics">' + PICS.map((e) => '<button data-pic="' + e + '">' + e + '</button>').join('') + '</div></div>' +
    '<div><div class="label">Who</div><div class="ce-who">' + D.people.filter((p) => choresOn(p.id) || c.who.includes(p.id)).map((p) => '<button class="who-btn" data-p="' + App.esc(p.id) + '" style="' + App.pstyle(p) + '">' + App.avatar(p, 48) + '<span>' + App.esc(p.name) + '</span></button>').join('') + '</div>' +
    '<div class="label">Days<button class="ce-split" data-split></button></div><div class="ce-by"></div><div class="ce-days">' + DAYS.map(([d, n]) => '<button data-d="' + d + '">' + n + '</button>').join('') + '</div>' +
    '<div class="ce-sets"><button data-set="once">Just ' + (day === dateKey(App.now()) ? 'today' : nice(new Date(day + 'T12:00'))) + '</button><button data-set="every">Every day</button><button data-set="school">School days</button><button data-set="weekend">Weekends</button></div>' +
    '<div class="sheet-actions">' + (old ? '<button class="btn btn--ghost ce-del" data-del>Delete</button>' : '') + '<button class="btn btn--solid" data-save>' + App.icon('check', 22) + 'Save</button></div></div></div></div>', {
    cls: 'sheet--chore',
    onMount(s, close) {
      const input = s.querySelector('input'), all = (q) => App.$$(q, s);
      const paint = () => {
        all('[data-pic]').forEach((b) => b.classList.toggle('is-on', b.dataset.pic === c.emoji));
        all('[data-p]').forEach((b) => b.classList.toggle('is-on', c.who.includes(b.dataset.p)));
        all('[data-d]').forEach((b) => b.classList.toggle('is-on', c.days.includes(+b.dataset.d)));
        s.querySelector('[data-set=once]').classList.toggle('is-on', !!c.date);
        const daysOk = paintBy() ? c.who.every((p) => daysFor(c, p).length) : c.days.length;
        s.querySelector('[data-save]').disabled = !c.title.trim() || !c.who.length || !(c.date || daysOk);
      };
      // Separate days: one row of day buttons per person on the chore.
      const paintBy = () => {
        const split = !!c.daysBy && c.who.length > 1 && !c.date;
        s.querySelector('.ce').classList.toggle('is-split', split);
        const b = s.querySelector('[data-split]');
        b.style.display = c.who.length > 1 && !c.date ? '' : 'none';
        b.textContent = split ? 'Use the same days' : 'Different days for each';
        s.querySelector('.ce-by').innerHTML = split ? D.people.filter((p) => c.who.includes(p.id)).map((p) => '<div style="' + App.pstyle(p) + '">' + App.avatar(p, 40) +
          DAYS.map(([d, n]) => '<button data-by="' + App.esc(p.id) + '" data-bd="' + d + '" class="' + (daysFor(c, p.id).includes(d) ? 'is-on' : '') + '" aria-label="' + App.esc(p.name) + ' ' + n + '">' + n + '</button>').join('') + '</div>').join('') : '';
        return split;
      };
      const flip = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : list.concat(x));
      input.addEventListener('input', () => { c.title = input.value; App.resetIdle(); paint(); }); // typing isn't a touch, so keep the page awake
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
      s.addEventListener('click', (e) => {
        const b = e.target.closest('button'), t = b && b.dataset;
        if (!b) return;
        if (t.idea) { [c.title, c.emoji] = IDEAS[t.idea]; input.value = c.title; }
        else if (t.pic) c.emoji = t.pic;
        else if (t.p) c.who = flip(c.who, t.p);
        else if ('split' in t) { if (c.daysBy) { c.days = daysFor(c, c.who[0]); delete c.daysBy; } else c.daysBy = {}; }
        else if (t.by) c.daysBy = { ...c.daysBy, [t.by]: flip(daysFor(c, t.by), +t.bd) };
        else if (t.d) { c.days = flip(c.days, +t.d); delete c.date; }
        else if (t.set === 'once') { c.days = []; c.date = day; }
        else if (t.set) { c.days = { every: EVERY, school: SCHOOL, weekend: WEEKEND }[t.set]; delete c.date; }
        else if ('save' in t) { V.edit = !once && editing(); close(); return update(saveChore(state, tidyDays({ ...c, title: c.title.trim() }))); }
        else if ('del' in t) {
          const before = state.list; close(); update(removeChore(state, c.id));
          return App.toast('<b>' + App.esc(old.title) + '</b> deleted', { icon: 'undo', undo: () => update({ ...state, list: before }) });
        }
        paint();
      });
      paint();
    },
  });
}

export function registerChores() {
  giveCatches(choresToday()); // lists finished before the frame restarted
  App.register('tasks', {
    show(el) {
      if (!V.el) {
        V.el = el;
        el.addEventListener('click', (e) => {
          const add = e.target.closest('[data-add]'), once = e.target.closest('[data-once]'), off = e.target.closest('[data-off]'), ch = e.target.closest('[data-ch]');
          if (e.target.closest('[data-edit]')) { V.edit = !V.edit; render(); }
          else if (add) sheet(null, add.dataset.add);
          else if (once) sheet(null, once.dataset.once, true);
          else if (off) { V.off = +off.dataset.off; render(); }
          else if (e.target.closest('[data-copy]')) copySheet();
          else if (ch) {
            const c = state.list.find((x) => x.id === ch.dataset.ch);
            if (c && editing()) sheet(c); else if (c) check(c, ch.dataset.who, ch);
          }
        });
      }
      render();
    },
    hide() { V.edit = false; V.off = 0; },
  });
  App.on('minute', () => { if (V.el && V.day !== dateKey(App.now())) { V.off = 0; render(); } }); // new day, fresh list
}
