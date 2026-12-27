// Chore list logic. Everything is saved on the frame, so chores work without the Mac.
// Chore: { id, title, emoji, who: [person ids], days: [0-6, Sunday = 0], since: 'YYYY-MM-DD' }
// daysBy: { personId: [days] } is optional, for people whose days differ from `days`.
// A one-time chore has `date` ('YYYY-MM-DD') and no days.
// Extra: { 'YYYY-MM-DD': ['choreId:personId'] }, chores copied onto that day from another weekday.
// Hidden: [person ids] whose list is switched off in Settings; their chores are kept.
// Done:  { 'YYYY-MM-DD': ['choreId:personId'] }
export const EVERY = [0, 1, 2, 3, 4, 5, 6], SCHOOL = [1, 2, 3, 4, 5], WEEKEND = [0, 6];
const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export const daysFor = (c, pid) => (c.daysBy && c.daysBy[pid]) || c.days;
// Tidy before saving: keep separate days only for people on the chore, and only if they really differ.
export function tidyDays({ daysBy, ...c }) {
  if (!daysBy || c.date || !c.who.length) return c;
  const by = Object.fromEntries(c.who.map((p) => [p, daysBy[p] || c.days])), first = by[c.who[0]];
  return c.who.every((p) => same(by[p], first)) ? { ...c, days: first } : { ...c, days: first, daysBy: by };
}

export const dateKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export function daysText(days) {
  if (same(days, EVERY)) return 'Every day';
  if (same(days, SCHOOL)) return 'School days';
  if (same(days, WEEKEND)) return 'Weekends';
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => NAMES[d]).join(', ');
}
export const DAY_NAMES = NAMES;
export function clean(saved, today = new Date()) {
  const ok = (c) => c && typeof c.id === 'string' && typeof c.title === 'string' && c.title && typeof c.emoji === 'string' && Array.isArray(c.who) && Array.isArray(c.days) && typeof c.since === 'string';
  const s = saved && typeof saved === 'object' ? saved : {};
  const old = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 14)); // two weeks is plenty
  const recent = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => k >= old && Array.isArray(v)));
  return { list: Array.isArray(s.list) ? s.list.filter((c) => ok(c) && !(c.date && c.date < old)).map((c) => (c.daysBy && !(typeof c.daysBy === 'object' && Object.values(c.daysBy).every(Array.isArray)) ? { ...c, daysBy: undefined } : c)) : [], done: recent(s.done), extra: recent(s.extra), hidden: Array.isArray(s.hidden) ? s.hidden.filter((x) => typeof x === 'string') : [] };
}
export function dueOn(s, date, pid) {
  const k = dateKey(date), extra = s.extra[k] || [];
  return s.list.filter((c) => c.who.includes(pid) && (c.date ? c.date === k : (daysFor(c, pid).includes(date.getDay()) && c.since <= k) || extra.includes(c.id + ':' + pid)));
}
// The regular list for a weekday (0-6), as 'choreId:personId'
export const regular = (s, day) => s.list.filter((c) => !c.date).flatMap((c) => c.who.filter((p) => daysFor(c, p).includes(day)).map((p) => c.id + ':' + p));
export const copyDay = (s, day, date) => ({ ...s, extra: { ...s.extra, [dateKey(date)]: [...new Set((s.extra[dateKey(date)] || []).concat(regular(s, day)))] } });
export const clearCopied = (s, date) => ({ ...s, extra: { ...s.extra, [dateKey(date)]: [] } });
export const isDone = (s, date, id, pid) => (s.done[dateKey(date)] || []).includes(id + ':' + pid);
export function setDone(s, date, id, pid, on) {
  const k = dateKey(date), rest = (s.done[k] || []).filter((x) => x !== id + ':' + pid);
  return { ...s, done: { ...s.done, [k]: on ? rest.concat(id + ':' + pid) : rest } };
}
export function saveChore(s, c) {
  const has = s.list.some((x) => x.id === c.id);
  return { ...s, list: has ? s.list.map((x) => (x.id === c.id ? c : x)) : s.list.concat(c) };
}
export const removeChore = (s, id) => ({ ...s, list: s.list.filter((c) => c.id !== id) });
// Monday to Sunday: 'done', 'some' (not finished), 'none' (nothing due) or 'ahead'
export function week(s, today, pid) {
  return EVERY.map((i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) + i);
    if (dateKey(d) > dateKey(today)) return 'ahead';
    const due = dueOn(s, d, pid);
    return !due.length ? 'none' : due.every((c) => isDone(s, d, c.id, pid)) ? 'done' : 'some';
  });
}
