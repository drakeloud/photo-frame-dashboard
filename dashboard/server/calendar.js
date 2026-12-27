// Reads an iCalendar feed and expands it to plain events between two dates. Runs in Node and in the page.
import ICAL from 'ical.js';

const DAY = 864e5;
const MAX_STEPS = 30000; // a daily event running for 80 years

// A short, stable id (cyrb53). Not for security.
export function hash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(14, '0');
}

export function calendarUrl(raw) {
  const u = new URL(String(raw).trim().replace(/^webcal:/i, 'https:'));
  if (u.protocol !== 'https:' || u.hostname !== 'calendar.google.com' || !u.pathname.endsWith('.ics')) {
    throw new Error('not a Google Calendar iCal address (it should start with https://calendar.google.com/calendar/ical/ and end in .ics)');
  }
  return u.href;
}

// All-day dates stay as YYYY-MM-DD, so no time zone can move them to another day.
const out = (t) => (t.isDate ? t.toString() : t.toJSDate().toISOString());
const ms = (t, tz) => (t.isDate ? zoned(t, tz) : +t.toJSDate());
function zoned(t, tz) {
  const utc = Date.UTC(t.year, t.month - 1, t.day);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(new Date(utc)).map((x) => [x.type, +x.value]));
  return utc - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - utc);
}

export function expand(text, { from, to, timeZone }) {
  const root = new ICAL.Component(ICAL.parse(text));
  if (root.name !== 'vcalendar') throw new Error('the feed is not a calendar');
  root.getAllSubcomponents('vtimezone').forEach((z) => ICAL.TimezoneService.register(z));

  const byUid = new Map();
  root.getAllSubcomponents('vevent').forEach((c) => {
    const uid = c.getFirstPropertyValue('uid') || '';
    if (!byUid.has(uid)) byUid.set(uid, { masters: [], exceptions: [] });
    byUid.get(uid)[c.hasProperty('recurrence-id') ? 'exceptions' : 'masters'].push(c);
  });

  const events = [];
  function add(item, start, end) {
    if (String(item.component.getFirstPropertyValue('status') || '').toUpperCase() === 'CANCELLED') return;
    const a = ms(start, timeZone), b = Math.max(ms(end, timeZone), a + 1);
    if (a >= to || b <= from) return;
    events.push({
      id: hash(item.uid + '|' + start.toString()),
      title: item.summary || '', loc: item.location || '', notes: String(item.description || '').slice(0, 12000),
      allDay: start.isDate, start: out(start), end: out(end), at: a,
    });
  }

  for (const { masters, exceptions } of byUid.values()) {
    if (!masters.length) {
      exceptions.map((c) => new ICAL.Event(c)).forEach((e) => add(e, e.startDate, e.endDate));
      continue;
    }
    masters.forEach((c) => {
      const e = new ICAL.Event(c, { exceptions: exceptions });
      if (!e.isRecurring()) return add(e, e.startDate, e.endDate);
      const it = e.iterator();
      // Look a month past the window, in case a later occurrence was moved into it.
      for (let i = 0, next; i < MAX_STEPS && (next = it.next()); i++) {
        if (ms(next, timeZone) > to + 31 * DAY) break;
        const d = e.getOccurrenceDetails(next);
        add(d.item, d.startDate, d.endDate);
      }
    });
  }
  return events.sort((x, y) => x.at - y.at).map(({ at, ...e }) => e);
}

export function build(text, sort, range) {
  const events = [], meals = [];
  expand(text, range).forEach((e) => {
    const s = sort(e);
    if (s.kind === 'meal') meals.push({ id: e.id, meal: s.meal, title: s.title, allDay: e.allDay, start: e.start, loc: e.loc, notes: e.notes });
    else events.push({ ...e, title: s.title, people: s.people, everyone: s.everyone });
  });
  return { events, meals };
}
