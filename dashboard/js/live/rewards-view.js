// Rewards tab: each child's stars, and what they can trade them for.
import { choresOn } from './chores-view.js';
import { dateKey } from './chores.js';
import { askGrownUp } from './grownup.js';
import { buy, give, refund, removeReward, saveReward } from './rewards.js';
import { daysDone, rewards, setRewards, stars } from './stars.js';
import { actions, addTab, nameField, pictures, wireName } from './tabs.js';

const App = window.App, D = window.DATA;
const IDEAS = [['Movie night', '🎬', 5], ['Ice cream', '🍦', 3], ['Pick dinner', '🍕', 3], ['Stay up late', '🌙', 2], ['Screen time', '🎮', 2], ['New Lego set', '🎁', 30], ['Friend over', '🏠', 6]];
const PICS = ['🎬', '🍦', '🍕', '🌙', '🎮', '🎁', '🏠', '🍩', '🍿', '🎢', '⚽', '🎨', '📚', '🚲', '🎳', '🏊', '🐶', '🚗', '💵', '🎉', '⭐'];
const V = { el: null, edit: false };
const people = () => D.people.filter((p) => choresOn(p.id));
const star = (size) => App.icon('star', size, 'i--fill');
function update(next) { setRewards(next); if (V.el) render(); App.emit('data'); }

function row(r, p) {
  const have = stars(p.id), ok = have >= r.cost;
  return '<button class="rw' + (ok && !V.edit ? ' is-ready' : '') + '" data-rw="' + App.esc(r.id) + '" data-who="' + App.esc(p.id) + '"><span class="ch-emoji">' + App.esc(r.emoji) + '</span><span class="rw-text"><b>' + App.esc(r.title) + '</b>' +
    '<span class="rw-bar"><i style="width:' + Math.max(0, Math.min(100, have / r.cost * 100)) + '%"></i></span></span><span class="rw-cost">' + (ok && !V.edit ? 'Get it!' : star(18) + r.cost) + '</span></button>';
}
function lane(p) {
  const list = rewards().rewards.filter((r) => r.who.includes(p.id)), got = rewards().got.filter((g) => g.pid === p.id).slice(-3).reverse();
  return '<section class="ch-lane" style="' + App.pstyle(p) + '"><header class="ch-head">' + App.avatar(p, 42) + '<div><b>' + App.esc(p.name) + '</b></div><span class="rw-stars num">' + star(28) + stars(p.id) + '</span></header>' +
    '<div class="rw-list">' + (list.map((r) => row(r, p)).join('') || '<div class="ch-none serif"><i>No rewards yet</i></div>') + '</div>' +
    (got.length ? '<div class="rw-got"><div class="label">Already earned</div>' + got.map((g) => '<div>' + App.esc(g.emoji) + ' ' + App.esc(g.title) + '<small>' + new Date(g.date + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</small></div>').join('') + '</div>' : '') + '</section>';
}
function render() {
  const kids = people(), any = rewards().rewards.length > 0;
  if (!any) V.edit = false;
  V.el.innerHTML = '<div class="tasks"><header class="t-head"><div class="t-title"><div class="label">' + (V.edit ? 'Tap a reward to change it' : 'Finish a day’s chores to earn 1 star') + '</div><h1 class="serif">' + (V.edit ? 'Edit rewards' : 'Rewards') + '</h1></div>' +
    (V.edit ? '' : '<button class="btn btn--ghost" data-give>' + App.icon('lock', 22) + 'Stars</button>') +
    '<button class="btn ' + (any ? 'btn--ghost' : 'btn--solid') + '" data-new>' + App.icon('plus', 22) + 'Add reward</button>' +
    (any ? '<button class="btn ' + (V.edit ? 'btn--solid' : 'btn--ghost') + '" data-edit>' + App.icon(V.edit ? 'check' : 'sliders', 22) + (V.edit ? 'Done' : 'Edit') + '</button>' : '') + '</header>' +
    '<div class="ch-lanes" style="grid-template-columns:repeat(' + kids.length + ',minmax(0,1fr))">' + kids.map(lane).join('') + '</div></div>';
}
function claim(r, pid) {
  const p = App.person(pid), have = stars(pid);
  if (have < r.cost) return App.toast('<b>' + App.esc(p.name) + '</b> needs ' + (r.cost - have) + ' more ' + (r.cost - have === 1 ? 'star' : 'stars') + ' for ' + App.esc(r.title), { icon: 'star' });
  App.sheet('<div class="sheet-pad rw-ask" style="' + App.pstyle(p) + '"><span>' + App.esc(r.emoji) + '</span><h2 class="serif sheet-h">' + App.esc(r.title) + '?</h2><p class="sheet-p">This uses ' + r.cost + ' of ' + App.esc(p.name) + '’s ' + have + ' stars. Check with a grown-up first!</p>' +
    '<div class="sheet-actions"><button class="btn btn--ghost" data-close>Not yet</button><button class="btn btn--solid" data-yes>' + star(22) + 'Use ' + r.cost + (r.cost === 1 ? ' star' : ' stars') + '</button></div></div>', {
    onMount(s, close) {
      s.querySelector('[data-yes]').addEventListener('click', () => {
        const id = 'g' + Date.now().toString(36);
        close(); update(buy(rewards(), pid, daysDone(pid), r.id, dateKey(App.now()), id));
        App.toast('<b>' + App.esc(p.name) + '</b> earned ' + App.esc(r.title) + '!', { icon: 'star', ms: 8000, undo: () => update(refund(rewards(), id)) });
      });
    },
  });
}
// Add stars by hand, or take some away. Opens only after the grown-up problem.
function giveSheet() {
  const add = {};
  App.sheet('<div class="sheet-pad"><div class="label">Grown-ups</div><h2 class="serif sheet-h">Add stars</h2>' + people().map((p) =>
    '<div class="gv" style="' + App.pstyle(p) + '">' + App.avatar(p, 48) + '<div><b>' + App.esc(p.name) + '</b><small data-now="' + App.esc(p.id) + '"></small></div>' +
    '<button class="icon-btn" data-give-to="' + App.esc(p.id) + '" data-n="-1" aria-label="Fewer stars for ' + App.esc(p.name) + '">' + App.icon('minus', 24) + '</button><output class="num" data-add="' + App.esc(p.id) + '"></output>' +
    '<button class="icon-btn" data-give-to="' + App.esc(p.id) + '" data-n="1" aria-label="More stars for ' + App.esc(p.name) + '">' + App.icon('plus', 24) + '</button><button class="gv-five" data-give-to="' + App.esc(p.id) + '" data-n="5">+5</button></div>').join('') + actions(null) + '</div>', {
    onMount(s, close) {
      const paint = () => {
        people().forEach(({ id }) => {
          const n = add[id] || 0, have = stars(id);
          s.querySelector('[data-add="' + id + '"]').textContent = n > 0 ? '+' + n : String(n).replace('-', '−');
          s.querySelector('[data-now="' + id + '"]').textContent = n ? have + ' → ' + (have + n) + ' stars' : 'Has ' + have + (have === 1 ? ' star' : ' stars');
          s.querySelector('[data-give-to="' + id + '"][data-n="-1"]').disabled = have + n <= 0;
        });
        s.querySelector('[data-save]').disabled = !Object.values(add).some(Boolean);
      };
      s.addEventListener('click', (e) => {
        const b = e.target.closest('[data-give-to]');
        if (b) { add[b.dataset.giveTo] = (add[b.dataset.giveTo] || 0) + +b.dataset.n; return paint(); }
        if (!e.target.closest('[data-save]')) return;
        close(); update(give(rewards(), add));
        App.toast('Stars updated', { icon: 'star', undo: () => update(give(rewards(), Object.fromEntries(Object.entries(add).map(([pid, n]) => [pid, -n])))) });
      });
      paint();
    },
  });
}
function sheet(old) {
  const kids = people(), r = old ? { ...old } : { id: 'r' + Date.now().toString(36), title: '', emoji: '🎁', cost: 5, who: kids.map((p) => p.id) };
  App.sheet('<div class="sheet-pad ce">' + nameField(old ? 'Change reward' : 'New reward', 'What can they earn?', r.title) +
    '<div class="ce-cols"><div>' + (old ? '' : '<div class="label">Quick picks</div><div class="ce-ideas">' + IDEAS.map((x, i) => '<button data-idea="' + i + '">' + x[1] + ' ' + x[0] + '</button>').join('') + '</div>') + pictures(PICS) + '</div>' +
    '<div><div class="label">Stars needed</div><div class="rw-step">' + [-5, -1].map((n) => '<button data-n="' + n + '">' + String(n).replace('-', '−') + '</button>').join('') + '<output class="num"></output>' + [1, 5].map((n) => '<button data-n="' + n + '">+' + n + '</button>').join('') + '</div><p class="cp-note"></p>' +
    '<div class="label">Who</div><div class="ce-who">' + D.people.filter((p) => choresOn(p.id) || r.who.includes(p.id)).map((p) => '<button class="who-btn" data-p="' + App.esc(p.id) + '" style="' + App.pstyle(p) + '">' + App.avatar(p, 48) + '<span>' + App.esc(p.name) + '</span></button>').join('') + '</div>' + actions(old) + '</div></div></div>', {
    cls: 'sheet--chore',
    onMount(s, close) {
      const input = s.querySelector('input');
      const paint = () => {
        App.$$('[data-pic]', s).forEach((b) => b.classList.toggle('is-on', b.dataset.pic === r.emoji));
        App.$$('[data-p]', s).forEach((b) => b.classList.toggle('is-on', r.who.includes(b.dataset.p)));
        s.querySelector('output').textContent = r.cost;
        s.querySelector('.cp-note').textContent = 'That’s ' + r.cost + (r.cost === 1 ? ' day of finished chores.' : ' days of finished chores.');
        s.querySelector('[data-save]').disabled = !r.title.trim() || !r.who.length;
      };
      wireName(input, (v) => { r.title = v; paint(); });
      s.addEventListener('click', (e) => {
        const b = e.target.closest('button'), t = b && b.dataset;
        if (!b) return;
        if (t.idea) { [r.title, r.emoji, r.cost] = IDEAS[t.idea]; input.value = r.title; }
        else if (t.pic) r.emoji = t.pic;
        else if (t.n) r.cost = Math.min(9999, Math.max(1, r.cost + +t.n));
        else if (t.p) r.who = r.who.includes(t.p) ? r.who.filter((x) => x !== t.p) : r.who.concat(t.p);
        else if ('save' in t) { close(); return update(saveReward(rewards(), { ...r, title: r.title.trim() })); }
        else if ('del' in t) { close(); update(removeReward(rewards(), r.id)); return App.toast('<b>' + App.esc(old.title) + '</b> deleted', { icon: 'undo', undo: () => update(saveReward(rewards(), old)) }); }
        paint();
      });
      paint();
    },
  });
}
export function registerRewards() {
  addTab('rewards', 'Rewards', '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>', 'tasks', {
    show(target) {
      if (!V.el) {
        V.el = target;
        target.addEventListener('click', (e) => {
          const b = e.target.closest('[data-rw]'), r = b && rewards().rewards.find((x) => x.id === b.dataset.rw);
          if (e.target.closest('[data-give]')) askGrownUp(giveSheet);
          else if (e.target.closest('[data-new]')) sheet(null);
          else if (e.target.closest('[data-edit]')) { V.edit = !V.edit; render(); }
          else if (r) { if (V.edit) sheet(r); else claim(r, b.dataset.who); }
        });
      }
      render();
    },
    hide() { V.edit = false; },
  });
}
