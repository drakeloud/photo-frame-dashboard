// Stars and rewards. Every finished day of chores is one star; rewards cost stars.
// Stars earned = days finished (one Pokémon each, see catches.js), so only spending and stars
// added by a grown-up are saved here.
// { spent: { personId: n }, given: { personId: n }, rewards: [{ id, title, emoji, cost, who: [ids] }], got: [{ id, pid, title, emoji, cost, date }] }
export function cleanRewards(saved) {
  const s = saved && typeof saved === 'object' ? saved : {}, text = (x) => typeof x === 'string' && x;
  return {
    spent: Object.fromEntries(Object.entries(s.spent || {}).filter(([, n]) => Number.isInteger(n) && n >= 0)),
    given: Object.fromEntries(Object.entries(s.given || {}).filter(([, n]) => Number.isInteger(n))),
    rewards: (Array.isArray(s.rewards) ? s.rewards : []).filter((r) => r && text(r.id) && text(r.title) && text(r.emoji) && Number.isInteger(r.cost) && r.cost > 0 && Array.isArray(r.who)),
    got: (Array.isArray(s.got) ? s.got : []).filter((g) => g && text(g.id) && text(g.pid) && text(g.title) && text(g.date)).slice(-200),
  };
}
const spent = (s, pid) => s.spent[pid] || 0;
// May go below zero: un-checking a chore after spending that day's star must not leave a free one.
export const starsOf = (s, pid, days) => days + (s.given[pid] || 0) - spent(s, pid);
// changes: { personId: n }, below zero to take stars away.
export const give = (s, changes) => ({ ...s, given: Object.entries(changes).reduce((g, [pid, n]) => ({ ...g, [pid]: (g[pid] || 0) + n }), s.given) });
const spend = (s, pid, n) => ({ ...s, spent: { ...s.spent, [pid]: spent(s, pid) + n } });
export function buy(s, pid, days, rewardId, date, id) {
  const r = s.rewards.find((x) => x.id === rewardId);
  if (!r || starsOf(s, pid, days) < r.cost) return s;
  return { ...spend(s, pid, r.cost), got: s.got.concat({ id, pid, title: r.title, emoji: r.emoji, cost: r.cost, date }) };
}
export function refund(s, gotId) {
  const g = s.got.find((x) => x.id === gotId);
  return g ? { ...spend(s, g.pid, -g.cost), got: s.got.filter((x) => x !== g) } : s;
}
export function saveReward(s, r) {
  const has = s.rewards.some((x) => x.id === r.id);
  return { ...s, rewards: (has ? s.rewards.map((x) => (x.id === r.id ? r : x)) : s.rewards.concat(r)).sort((a, b) => a.cost - b.cost) };
}
export const removeReward = (s, id) => ({ ...s, rewards: s.rewards.filter((r) => r.id !== id) });
