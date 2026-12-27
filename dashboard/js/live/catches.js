// Each child's caught Pokémon, saved on the frame.
import { dateKey } from './chores.js';
import { addCatch, cleanCaught, dropCatch, pickPrize } from './prize.js';

const App = window.App, D = window.DATA, KEY = 'hq-caught';
let caught = {};
try { caught = cleanCaught(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first run */ }
function save(pid, list) {
  caught = { ...caught, [pid]: list };
  try { localStorage.setItem(KEY, JSON.stringify(caught)); } catch (e) { App.toast('Couldn’t save the Pokémon on the frame', { icon: 'x' }); }
}
export const collection = (pid) => caught[pid] || [];
export const caughtToday = (pid) => collection(pid).some((c) => c.date === dateKey(App.now()));
export const prizeOf = (pid) => pickPrize(App.now(), dateKey(App.now()), D.people.findIndex((p) => p.id === pid), collection(pid));
export const art = (id) => 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/' + id + '.png';

// Names are looked up ahead of time so a catch shows its name at once.
const names = {};
export function nameOf(id) {
  const saved = Object.values(caught).flat().find((c) => c.id === id && c.name);
  if (saved) return saved.name;
  if (id in names) return names[id];
  names[id] = '';
  fetch('https://pokeapi.co/api/v2/pokemon-species/' + id).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))).then((s) => {
    names[id] = s.names.find((n) => n.language.name === 'en').name;
    Object.keys(caught).forEach((pid) => { if (caught[pid].some((c) => c.id === id && !c.name)) save(pid, caught[pid].map((c) => (c.id === id ? { ...c, name: names[id] } : c))); });
    App.emit('data');
  }).catch(() => { setTimeout(() => { delete names[id]; }, 60e3); });
  return '';
}
// Called whenever chores change: everyone who has finished today's list gets today's Pokémon.
export function giveCatches(kids) {
  kids.filter((k) => k.done === k.total && !caughtToday(k.person.id)).forEach(({ person }) => {
    const id = prizeOf(person.id);
    save(person.id, addCatch(collection(person.id), { id, date: dateKey(App.now()), name: nameOf(id) }));
  });
}
// Un-checking a chore gives today's Pokémon back until the list is finished again.
export const takeBack = (pid) => { if (caughtToday(pid)) save(pid, dropCatch(collection(pid), dateKey(App.now()))); };
