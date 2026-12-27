// Today, live: clock, weather, next up, one lane per person, photos and chore progress.
import { countdownWidget } from './countdown-view.js';
import { fit, rowHeight } from './fit.js';
import { progress } from './progress.js';
import { tempColor } from './tempcolor.js';
import { GEAR, LEVELS } from './wear.js';

const D = window.DATA, App = window.App;
const V = {};

function clock() {
  const n = App.now();
  return '<div class="h-time num">' + App.fmt.time(n, false) + '<span class="h-ampm">' + App.fmt.ampm(n) + '</span></div>' +
    '<div class="h-date"><b>' + App.fmt.day(n) + '</b> ' + App.fmt.month(n) + ' ' + n.getDate() + '</div>' + countdownWidget();
}
function wearScale() {
  const w = App.wear();
  if (!w) return '';
  const tile = (icon, name, color, on) => '<div class="' + (on ? 'is-on' : '') + '" style="--w:' + color + '">' + App.icon(icon, on ? 34 : 28) + '<span>' + name + '</span></div>';
  const g = w.gear && GEAR[w.gear]; // an extra lit tile, only on wet days
  return '<div class="l-wear' + (g ? ' has-gear' : '') + '">' + LEVELS.map((l, i) => tile(l.id, l.name, l.color, i === w.level)).join('') + (g ? tile(g.icon, g.name, g.color, true) : '') + '</div>';
}
function wearNote() {
  const w = App.wear();
  return w ? '<div class="l-wear-note"><small>Wear ' + w.when + '</small><b>' + LEVELS[w.level].name + '</b>' + (w.extras.length ? '<span>+ ' + w.extras.join(', ') + '</span>' : '') + '</div>' : '';
}
App.wearNote = wearNote;
function weather(count) {
  const w = App.weatherNow();
  return '<div class="h-wx-top"><span class="h-wx-icon">' + App.icon(w.cond, 60) + '</span><span class="h-wx-temp num">' + w.temp + '°</span>' +
    '<span class="h-wx-meta"><b>' + (w.wet ? w.summary : w.label) + '</b><span class="l-feels">Feels like ' + w.feels + '°</span><span>H ' + w.hi + '°  L ' + w.lo + '°</span></span>' + wearNote() + '</div>' + wearScale() +
    '<div class="h-wx-hours" style="grid-template-columns:repeat(' + count + ',1fr)">' + App.hourly(count).map((h) => '<div class="h-hr' + (h.p >= 50 ? ' is-wet' : '') + '"><span class="h-hr-l">' + h.label + '</span><span class="h-hr-i">' + App.icon(h.c, 22) + '</span><b style="background:' + tempColor(h.t) + '">' + h.t + '°</b></div>').join('') + '</div>';
}
function notice() {
  const c = D.calendarInfo;
  if (c.status === 'missing' || (c.status === 'waiting' && !c.updatedAt)) return 'Calendar not connected yet';
  if (c.status === 'error' && !c.updatedAt) return 'Calendar link isn’t working';
  const h = (Date.now() - Date.parse(c.updatedAt)) / 36e5;
  return h > 3 ? 'Calendar last updated ' + (h < 24 ? Math.round(h) + ' hours' : Math.round(h / 24) + (h < 36 ? ' day' : ' days')) + ' ago' : '';
}
function hero() {
  const e = App.nextEvent(), now = App.now(), known = !!D.calendarInfo.updatedAt;
  if (!e) {
    const t = App.timedOn(App.addDays(now, 1))[0];
    return '<div class="h-hero h-hero--empty" data-go="calendar"><div class="label label--light">' + (known ? 'Rest of today' : 'Calendar') + '</div>' +
      '<div class="h-hero-title serif">' + (known ? 'Nothing else scheduled.' : 'Waiting for your calendar.') + '</div>' +
      (t ? '<div class="h-hero-meta">Tomorrow starts with ' + (App.isFamily(t) ? '' : t.people.map((id) => App.avatar(App.person(id), 28)).join(' ') + ' ') + '<b>' + App.esc(t.title) + '</b> at ' + App.fmt.time(t.start) + '</div>' : '') + '</div>';
  }
  const mins = Math.max(0, Math.ceil((e.start - now) / 60000));
  const who = App.isFamily(e) ? 'Everyone' : e.people.map((id) => App.person(id).name).join(' + ');
  return '<button class="h-hero" style="' + App.pstyle(App.evColor(e)) + '" data-ev="' + App.esc(e.id) + '"><div class="h-hero-main"><div class="label label--on">Next up · ' + App.esc(who) + '</div>' +
    '<div class="h-hero-title serif">' + App.esc(e.title) + '</div><div class="h-hero-meta">' + App.fmt.range(e.start, e.end) + (e.loc ? ' · ' + App.esc(e.loc) : '') + '</div></div>' +
    (mins < 100 ? '<div class="h-hero-count num">' + mins + '<small>min</small></div>' : '<div class="h-hero-count h-hero-count--at num">' + App.fmt.time(e.start, false) + '<small>' + App.fmt.ampm(e.start) + '</small></div>') + '</button>';
}
// Today's events still to come: all-day ones first.
function left(pid) {
  const now = App.now();
  return App.allDayOn(now, pid).concat(App.timedOn(now, pid).filter((e) => e.end > now));
}
// "Di painting" under Di reads better as "Painting".
function short(e, p) {
  if (e.people.length !== 1) return e.title;
  const name = [p.name].concat(p.aliases || []).filter((n) => e.title.toLowerCase().startsWith(n.toLowerCase() + ' '))[0];
  const rest = name ? e.title.slice(name.length).trim() : '';
  return /^[\p{L}\p{N}]/u.test(rest) && !/^(and|with|is|has|to|at|in|or|vs)\b/i.test(rest) ? rest[0].toUpperCase() + rest.slice(1) : e.title;
}
function time(e) { return e.allDay ? 'All day' : e.start <= App.now() ? 'Now' : App.fmt.time(e.start, false); }
function everyone() {
  const list = left().filter(App.isFamily), warn = notice();
  if (!list.length && !warn) return '';
  return (warn ? '<span class="l-warn">' + warn + '</span>' : '') + (list.length ? '<b>Everyone</b>' : '') +
    list.slice(0, 3).map((e) => '<button data-ev="' + App.esc(e.id) + '"><small>' + (e.kind || time(e)) + '</small>' + '<span>' + App.esc(e.food || e.title) + '</span></button>').join('') +
    (list.length > 3 ? '<button data-go="calendar">+' + (list.length - 3) + '</button>' : '');
}
// Today's events, then tomorrow's underneath when there's room.
function lanes(height) {
  const next = App.addDays(App.dayStart(App.now()), 1);
  // "School lunch: Tacos" reads as a label with the food under it, like the family's meals.
  const parts = (e, p) => { const m = e.allDay && e.title.match(/^(School lunch): (.+)/); return m ? { t: m[1], n: m[2] } : { t: time(e), n: short(e, p) }; };
  return D.people.map((p) => {
    const mine = (e) => !App.isFamily(e), names = (list) => list.map((e) => parts(e, p).n);
    const today = left(p.id).filter(mine), tomorrow = App.allDayOn(next, p.id).concat(App.timedOn(next, p.id)).filter((e) => mine(e) && e.start >= next);
    const room = height - 46, shown = today.slice(0, Math.max(1, fit(names(today), room))), more = today.length - shown.length;
    const rest = room - 28 - (today.length ? names(today).reduce((n, t) => n + rowHeight(t), 0) : 40);
    const ahead = more ? [] : tomorrow.slice(0, fit(names(tomorrow), rest, 0));
    const row = (e) => '<button class="h-ev' + (!e.allDay && e.start <= App.now() ? ' is-now' : '') + '" data-ev="' + App.esc(e.id) + '"><span class="h-ev-t">' + parts(e, p).t + '</span><span class="h-ev-n">' + App.esc(parts(e, p).n) + '</span></button>';
    return '<div class="h-lane" style="' + App.pstyle(p) + '"><div class="h-lane-head">' + App.avatar(p, 30) + '<b>' + App.esc(p.name) + '</b></div>' +
      (today.length ? shown.map(row).join('') : '<div class="h-free serif"><i>' + (D.calendarInfo.updatedAt ? 'All clear' : '–') + '</i></div>') +
      (ahead.length ? '<div class="l-next">Tomorrow</div>' + ahead.map(row).join('') : '') +
      (more > 0 ? '<button class="h-more" data-go="calendar">+' + more + ' more</button>' : '') + '</div>';
  }).join('');
}

const put = (sel, html) => { const el = V.el.querySelector(sel); if (el._html !== html) { el._html = html; el.innerHTML = html; } };
function paintDay() {
  put('.h-clock', clock()); put('.h-hero-slot', hero()); V.el.querySelector('.h-hero-slot').classList.toggle('is-quiet', !App.nextEvent());
  const all = everyone(); put('.l-all', all); V.el.querySelector('.h-main').classList.toggle('has-all', !!all);
  const kids = progress(); put('.l-chores', kids); V.el.querySelector('.h-side').classList.toggle('has-chores', !!kids);
  put('.h-lanes', lanes(V.el.querySelector('.h-lanes').clientHeight));
  put('.h-weather', weather(12));
}
function paint() {
  paintDay();
  const has = D.photos.length > 0;
  V.el.querySelector('.h-photo').classList.toggle('is-empty', !has);
  document.querySelector('.rail-item[data-go="photos"]').style.display = has ? '' : 'none';
  if (!has) put('.h-photo-cap', '<b>' + (D.albumStatus === 'error' ? 'Album link isn’t working' : 'Photos not connected yet') + '</b>');
}
function caption(s) {
  const m = App.photoMeta(s.photos[0]);
  put('.h-photo-cap', '<b>' + (m.onThisDay ? 'On this day · ' : '') + m.kicker + '</b><span>' + m.monthYear + '</span>');
}

export function registerHome() {
  App.register('home', {
    show(el) {
      V.el = el;
      if (!el.firstChild) {
        el.innerHTML = '<div class="home home--live"><div class="h-clock" data-go="calendar"></div><div class="h-weather" data-go="weather"></div>' +
          '<div class="h-main" data-go="calendar"><div class="h-hero-slot"></div><div class="l-all"></div><div class="h-lanes" style="grid-template-columns:repeat(' + D.people.length + ',minmax(0,1fr))"></div></div>' +
          '<div class="h-side"><button class="h-photo" data-go="photos"><div class="h-photo-stage"></div><div class="h-photo-cap"></div></button><div class="l-chores"></div></div></div>';
        el.addEventListener('click', (e) => {
          const ev = e.target.closest('[data-ev]'), go = e.target.closest('[data-go]');
          if (ev) App.eventSheet(App.findEvent(ev.dataset.ev));
          else if (go && (go.dataset.go !== 'photos' || D.photos.length)) App.go(go.dataset.go);
        });
        V.slides = new App.Slideshow(el.querySelector('.h-photo-stage'), { layout: 'tile', captions: false, interval: 20000, onChange: caption });
      }
      paint(); V.slides.start();
    },
    resume() { V.slides.start(); },
    hide() { if (V.slides) V.slides.stop(); },
  });
  App.on('minute', () => { if (V.el) paintDay(); });
  App.on('data', () => { if (V.el) { paint(); if (App.current === 'home' && D.photos.length && !V.slides.current) V.slides.next(); } });
}
