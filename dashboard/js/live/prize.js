// A mystery Pokémon per child per day, caught by finishing that day's chores.
// A child's collection: [{ id, name, date: 'YYYY-MM-DD' }], at most one per day, oldest first.
export const POKEMON = 1025;
export function prizeId(date, index) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return (day * 97 + index * 503 + 250) % POKEMON + 1;
}
// Today's Pokémon: the one already caught today, else the first this child doesn't have yet.
export function pickPrize(date, key, index, caught) {
  const today = caught.find((c) => c.date === key);
  if (today) return today.id;
  const have = new Set(caught.map((c) => c.id)), first = prizeId(date, index);
  if (have.size >= POKEMON) return first; // caught them all
  let id = first;
  while (have.has(id)) id = id % POKEMON + 1;
  return id;
}
export const addCatch = (caught, c) => (caught.some((x) => x.date === c.date) ? caught : caught.concat(c));
export const dropCatch = (caught, key) => caught.filter((c) => c.date !== key);
export function cleanCaught(saved) {
  const ok = (c) => c && Number.isInteger(c.id) && c.id >= 1 && c.id <= POKEMON && /^\d{4}-\d\d-\d\d$/.test(c.date);
  const out = {};
  Object.entries(saved && typeof saved === 'object' ? saved : {}).forEach(([pid, list]) => {
    if (Array.isArray(list)) out[pid] = list.filter(ok).map((c) => ({ id: c.id, date: c.date, name: typeof c.name === 'string' ? c.name : '' }));
  });
  return out;
}
