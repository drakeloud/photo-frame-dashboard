// Countdown tab, and the next one beside the clock on the Today page. Saved on the frame.
import { cleanCountdowns, monthDays, upcoming } from './countdown.js';
import { dateKey } from './chores.js';
import { actions, addTab, nameField, pictures, wireName } from './tabs.js';

const App = window.App, KEY = 'hq-countdowns';
const IDEAS = [['Birthday', '🎂', true], ['Vacation', '✈️'], ['Last day of school', '🎒'], ['Christmas', '🎄', true, '12-25'], ['Halloween', '🎃', true, '10-31'], ['Grandparents visit', '❤️'], ['Party', '🎉']];
const PICS = ['🎂', '🎁', '🎉', '✈️', '🏖️', '🎒', '🎄', '🎃', '⛄', '🐰', '❤️', '🎢', '🏕️', '🏰', '⚽', '🎬', '🚗', '🍼', '🐶', '🎵', '⭐'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let el = null, list = [];
try { list = cleanCountdowns(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first run */ }
function save(next) {
  list = next;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { App.toast('Couldn’t save on the frame', { icon: 'x' }); }
  if (el) render();
  App.emit('data');
}
const big = (n) => (n === 0 ? 'Today!' : n === 1 ? 'Tomorrow' : n);
const nice = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + (d.getFullYear() !== App.now().getFullYear() ? ', ' + d.getFullYear() : '');

// The soonest one, beside the clock on Today.
export const countdownWidget = () => upcoming(list, App.now()).slice(0, 1).map((c) =>
  '<button class="l-count" data-go="countdown"><span><i>' + App.esc(c.emoji) + '</i>' + (c.days > 1 ? '<b class="num">' + c.days + '</b>' : '') + '</span><small>' + (c.days > 1 ? 'days' : big(c.days)) + '</small><em>' + App.esc(c.title) + '</em></button>').join('');

function render() {
  const next = upcoming(list, App.now());
  el.innerHTML = '<div class="tasks"><header class="t-head"><div class="t-title"><h1 class="serif">Countdowns</h1></div><button class="btn btn--solid" data-new>' + App.icon('plus', 22) + 'Add</button></header>' +
    (next.length ? '<div class="cd-grid' + (next.length > 8 ? ' is-many' : '') + '">' + next.map((c) => '<button class="cd" data-cd="' + App.esc(c.id) + '"><span class="cd-pic">' + App.esc(c.emoji) + '</span><span class="cd-num num' + (c.days < 2 ? ' is-word' : '') + '">' + big(c.days) + (c.days > 1 ? '<small>days</small>' : '') + '</span><b>' + App.esc(c.title) + '</b><small>' + nice(c.when) + '</small></button>').join('') + '</div>'
      : '<button class="ch-add cd-first" data-new>' + App.icon('plus', 28) + 'Add your first countdown</button>') + '</div>';
}

function sheet(old) {
  const now = App.now(), c = old ? { ...old } : { id: 'd' + Date.now().toString(36), title: '', emoji: '🎂', date: '', yearly: false };
  const at = c.date ? c.date.split('-').map(Number) : null;
  let year = at ? at[0] : now.getFullYear(), month = at ? at[1] - 1 : now.getMonth();
  if (old && old.yearly) { const w = upcoming([old], now)[0].when; year = w.getFullYear(); month = w.getMonth(); c.date = dateKey(w); }
  App.sheet('<div class="sheet-pad ce">' + nameField(old ? 'Change countdown' : 'New countdown', 'What’s coming up?', c.title) +
    '<div class="ce-cols"><div>' + (old ? '' : '<div class="label">Quick picks</div><div class="ce-ideas">' + IDEAS.map((x, i) => '<button data-idea="' + i + '">' + x[1] + ' ' + x[0] + '</button>').join('') + '</div>') + pictures(PICS) + '</div>' +
    '<div><div class="cd-month"><button class="icon-btn" data-m="-1" aria-label="Previous month">' + App.icon('left', 24) + '</button><b></b><button class="icon-btn" data-m="1" aria-label="Next month">' + App.icon('right', 24) + '</button></div><div class="cd-days"></div>' +
    '<button class="cd-yearly" data-yearly role="switch"><i>' + App.icon('check', 18) + '</i>Repeats every year</button>' + actions(old) + '</div></div></div>', {
    cls: 'sheet--chore',
    onMount(s, close) {
      const input = s.querySelector('input');
      const paint = () => {
        App.$$('[data-pic]', s).forEach((b) => b.classList.toggle('is-on', b.dataset.pic === c.emoji));
        s.querySelector('.cd-month b').textContent = MONTHS[month] + ' ' + year;
        s.querySelector('[data-m="-1"]').disabled = year === now.getFullYear() && month === now.getMonth();
        s.querySelector('.cd-days').innerHTML = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => '<span>' + d + '</span>').join('') + monthDays(year, month).map((d) => {
          if (!d) return '<i></i>';
          const key = dateKey(new Date(year, month, d));
          return '<button data-date="' + key + '"' + (key < dateKey(now) ? ' disabled' : '') + (key === c.date ? ' class="is-on"' : '') + '>' + d + '</button>';
        }).join('');
        const y = s.querySelector('[data-yearly]'); y.classList.toggle('is-on', !!c.yearly); y.setAttribute('aria-checked', !!c.yearly);
        s.querySelector('[data-save]').disabled = !c.title.trim() || !c.date;
      };
      wireName(input, (v) => { c.title = v; paint(); });
      s.addEventListener('click', (e) => {
        const b = e.target.closest('button'), t = b && b.dataset;
        if (!b) return;
        if (t.idea) {
          const [title, emoji, yearly, day] = IDEAS[t.idea];
          Object.assign(c, { title, emoji, yearly: !!yearly }); delete c.rule; input.value = title;
          if (day) { const w = upcoming([{ date: '2000-' + day, yearly: true }], now)[0].when; c.date = dateKey(w); year = w.getFullYear(); month = w.getMonth(); }
        } else if (t.pic) c.emoji = t.pic;
        else if (t.m) { const d = new Date(year, month + +t.m, 1); year = d.getFullYear(); month = d.getMonth(); }
        else if (t.date) { c.date = t.date; delete c.rule; } // a picked date replaces a moving holiday
        else if ('yearly' in t) c.yearly = !c.yearly;
        else if ('save' in t) { close(); const n = { ...c, title: c.title.trim() }; return save(list.some((x) => x.id === n.id) ? list.map((x) => (x.id === n.id ? n : x)) : list.concat(n)); }
        else if ('del' in t) { const before = list; close(); save(list.filter((x) => x.id !== c.id)); return App.toast('<b>' + App.esc(old.title) + '</b> deleted', { icon: 'undo', undo: () => save(before) }); }
        paint();
      });
      paint();
    },
  });
}
export function registerCountdown() {
  let day = '';
  addTab('countdown', 'Countdown', '<path d="M6 3h12M6 21h12M7 3c0 5 10 5.5 10 9s-10 4-10 9M17 3c0 5-10 5.5-10 9s10 4 10 9"/>', 'calendar', {
    show(target) {
      if (!el) {
        el = target;
        el.addEventListener('click', (e) => { const c = e.target.closest('[data-cd]'); if (e.target.closest('[data-new]')) sheet(null); else if (c) sheet(list.find((x) => x.id === c.dataset.cd)); });
      }
      render();
    },
  });
  App.on('minute', () => { const k = dateKey(App.now()); if (el && k !== day) { day = k; render(); } });
}
