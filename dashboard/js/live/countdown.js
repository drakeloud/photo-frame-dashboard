// Countdown logic: { id, title, emoji, date: 'YYYY-MM-DD', yearly, rule }
// rule (with yearly): a holiday whose date moves each year, see RULES.
const parts = (key) => key.split('-').map(Number);
const noon = (y, m, d) => new Date(y, m, d, 12); // noon avoids daylight saving surprises
// Western Easter (the anonymous Gregorian method).
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return noon(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
// The fourth Thursday of November.
const thanksgiving = (y) => noon(y, 10, 22 + (11 - new Date(y, 10, 1).getDay()) % 7);
const RULES = { easter, thanksgiving };
export function nextDate(c, today) {
  if (c.yearly && Object.prototype.hasOwnProperty.call(RULES, c.rule || '')) {
    const now = noon(today.getFullYear(), today.getMonth(), today.getDate()), d = RULES[c.rule](today.getFullYear());
    return d >= now ? d : RULES[c.rule](today.getFullYear() + 1);
  }
  const [y, m, d] = parts(c.date), start = noon(today.getFullYear(), today.getMonth(), today.getDate());
  if (!c.yearly) return noon(y, m - 1, d);
  const first = noon(y, m - 1, d);
  if (first >= start) return first;
  const thisYear = noon(today.getFullYear(), m - 1, d);
  return thisYear >= start ? thisYear : noon(today.getFullYear() + 1, m - 1, d);
}
export const daysUntil = (c, today) => Math.round((nextDate(c, today) - noon(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
// Soonest first; one-time dates that have passed drop off.
export const upcoming = (list, today) => list.map((c) => ({ ...c, days: daysUntil(c, today), when: nextDate(c, today) })).filter((c) => c.days >= 0).sort((a, b) => a.days - b.days);
export function cleanCountdowns(saved) {
  return (Array.isArray(saved) ? saved : []).filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string' && c.title && typeof c.emoji === 'string' && /^\d{4}-\d\d-\d\d$/.test(c.date));
}
// Six weeks of days for a month page, Sunday first; null for blanks.
export function monthDays(year, month) {
  const lead = new Date(year, month, 1).getDay(), count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: 42 }, (_, i) => (i < lead || i >= lead + count ? null : i - lead + 1));
}
