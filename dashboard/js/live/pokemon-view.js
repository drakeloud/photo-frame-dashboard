// Pokémon tab: the Pokémon of the day, and everything each child has caught by finishing chores.
import { art, caughtToday, collection, nameOf, prizeOf } from './catches.js';
import { choresOn, choresToday } from './chores-view.js';
import { getPokemon } from './feeds.js';

const App = window.App, D = window.DATA;
const TYPES = { normal: '#8A8A6B', fire: '#D9541E', water: '#2F6FDB', electric: '#B98A00', grass: '#3F8F3A', ice: '#2E93A3', fighting: '#B0302A', poison: '#8E3A97', ground: '#A6812F', flying: '#6B62C9', psychic: '#D63B6C', bug: '#76861A', rock: '#8C7A2E', ghost: '#5F4B87', dragon: '#5A35D6', dark: '#54463B', steel: '#6E7A8A', fairy: '#C45A86' };
let el = null, html = '';
const day = (key) => new Date(key + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function card(p, label) {
  return '<div class="pk-art" style="background:' + (TYPES[p.types[0]] || '#777') + '"><img src="' + App.esc(p.img) + '" alt=""></div>' +
    '<div class="pk-facts"><div class="label">' + label + '</div><div class="l-poke-name"><b class="serif">' + App.esc(p.name) + '</b><span class="num">#' + p.id + '</span></div>' +
    '<div class="l-poke-types">' + p.types.map((t) => '<i style="background:' + (TYPES[t] || '#777') + '">' + App.esc(t) + '</i>').join('') + '<span>' + App.esc(p.genus) + (p.legendary ? ' · Legendary' : '') + '</span></div>' +
    '<p>' + App.esc(p.fact) + '</p><dl><div><dt>Height</dt><dd>' + p.height + '</dd></div><div><dt>Weight</dt><dd>' + p.weight + '</dd></div><div><dt>From</dt><dd>' + p.region + '</dd></div><div><dt>Ability</dt><dd>' + App.esc(p.ability) + '</dd></div></dl></div>';
}
function lane(p) {
  const list = collection(p.id).slice().reverse(), chores = choresToday().find((k) => k.person.id === p.id), left = chores ? chores.total - chores.done : 0;
  const mystery = chores && !caughtToday(p.id) ? '<div class="pk is-mystery"><img src="' + art(prizeOf(p.id)) + '" alt=""><b>???</b><small>' + left + (left === 1 ? ' chore' : ' chores') + ' to go</small></div>' : '';
  return '<section class="ch-lane" style="' + App.pstyle(p) + '"><header class="ch-head">' + App.avatar(p, 42) + '<div><b>' + App.esc(p.name) + '</b></div><span class="pk-count num">' + list.length + '<small>caught</small></span></header>' +
    '<div class="pk-list">' + mystery + list.map((c) => '<button class="pk" data-pk="' + c.id + '" data-on="' + c.date + '"><img loading="lazy" src="' + art(c.id) + '" alt=""><b>' + App.esc(c.name || nameOf(c.id) || '#' + c.id) + '</b><small>' + day(c.date) + '</small></button>').join('') +
    (mystery || list.length ? '' : '<div class="ch-none serif"><i>Finish a day’s chores to catch the first one!</i></div>') + '</div></section>';
}
function render() {
  const kids = D.people.filter((p) => choresOn(p.id)), p = D.pokemon;
  const next = '<div class="pks"><section class="card pk-day">' + (p ? card(p, 'Pokémon of the day') : '<div class="label">Pokémon of the day</div><div class="h-free serif"><i>Looking in the tall grass…</i></div>') + '</section>' +
    '<div class="pk-lanes" style="grid-template-columns:repeat(' + kids.length + ',minmax(0,1fr))">' + kids.map(lane).join('') + '</div></div>';
  if (next === html) return;
  const at = App.$$('.pk-list', el).map((x) => x.scrollTop);
  html = next; el.innerHTML = html;
  App.$$('.pk-list', el).forEach((x, i) => { x.scrollTop = at[i] || 0; });
}
async function details(id, on) {
  let open = true;
  App.sheet('<div class="pk-sheet"><div class="pk-art"><img src="' + art(id) + '" alt=""></div></div>', { cls: 'sheet--pk', onClose() { open = false; } });
  const box = document.querySelector('.pk-sheet');
  try { const p = await getPokemon(id); if (open) box.innerHTML = card(p, 'Caught ' + day(on)); }
  catch (e) { if (open) box.insertAdjacentHTML('beforeend', '<div class="pk-facts"><p>Can’t load the facts right now. Try again when the Wi-Fi is back.</p></div>'); }
}
export function registerPokemon() {
  const tab = document.createElement('button');
  tab.className = 'rail-item'; tab.dataset.go = 'pokemon';
  tab.innerHTML = '<svg class="i" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h6M15 12h6"/><circle cx="12" cy="12" r="3"/></svg><span>Pokémon</span>';
  document.querySelector('.rail-item[data-go="photos"]').after(tab);
  const view = document.createElement('section');
  view.className = 'view'; view.id = 'view-pokemon'; view.dataset.view = 'pokemon';
  document.querySelector('#banners').before(view);
  App.register('pokemon', {
    show(target) {
      if (!el) {
        el = target;
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-pk]'); if (b) details(+b.dataset.pk, b.dataset.on); });
      }
      render();
    },
  });
  App.on('data', () => { if (el && App.current === 'pokemon') render(); });
}
