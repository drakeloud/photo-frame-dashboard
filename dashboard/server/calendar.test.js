import test from 'node:test';
import assert from 'node:assert/strict';
import { build, calendarUrl, expand } from './calendar.js';
import { makeSorter } from './sort.js';

const TZ = `BEGIN:VTIMEZONE
TZID:America/New_York
BEGIN:DAYLIGHT
TZOFFSETFROM:-0500
TZOFFSETTO:-0400
TZNAME:EDT
DTSTART:19700308T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:-0400
TZOFFSETTO:-0500
TZNAME:EST
DTSTART:19701101T020000
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
END:STANDARD
END:VTIMEZONE`;
let n = 0;
const ev = (body, uid = 'u' + ++n) => `BEGIN:VEVENT\nUID:${uid}\nDTSTAMP:20260101T000000Z\n${body}\nEND:VEVENT`;
const cal = (...evs) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//t//t//EN', TZ, ...evs, 'END:VCALENDAR'].join('\n').replace(/\n/g, '\r\n');
const range = (a, b) => ({ from: Date.parse(a + 'T00:00:00-05:00'), to: Date.parse(b + 'T00:00:00-05:00'), timeZone: 'America/New_York' });
const JAN = range('2027-01-01', '2027-02-01');

test('timed events keep the right instant', () => {
  const [e] = expand(cal(ev('DTSTART;TZID=America/New_York:20270105T153000\nDTEND;TZID=America/New_York:20270105T163000\nSUMMARY:Piano')), JAN);
  assert.equal(e.start, '2027-01-05T20:30:00.000Z');
  assert.equal(e.end, '2027-01-05T21:30:00.000Z');
  assert.equal(e.allDay, false);
});
test('weekly events stay at the same local time across daylight saving', () => {
  const list = expand(cal(ev('DTSTART;TZID=America/New_York:20270301T090000\nDTEND;TZID=America/New_York:20270301T100000\nRRULE:FREQ=WEEKLY\nSUMMARY:X')), range('2027-03-01', '2027-03-20'));
  assert.deepEqual(list.map((e) => e.start), ['2027-03-01T14:00:00.000Z', '2027-03-08T14:00:00.000Z', '2027-03-15T13:00:00.000Z']);
});
test('all-day events stay on their date, and the end is the day after', () => {
  const list = expand(cal(ev('DTSTART;VALUE=DATE:20270105\nDTEND;VALUE=DATE:20270106\nSUMMARY:One'), ev('DTSTART;VALUE=DATE:20270107\nSUMMARY:No end')), JAN);
  assert.deepEqual(list.map((e) => [e.start, e.end, e.allDay]), [['2027-01-05', '2027-01-06', true], ['2027-01-07', '2027-01-08', true]]);
});
test('the range edges use local midnight', () => {
  const c = cal(ev('DTSTART;VALUE=DATE:20261231\nDTEND;VALUE=DATE:20270101\nSUMMARY:Before'), ev('DTSTART;VALUE=DATE:20270201\nSUMMARY:After'), ev('DTSTART;VALUE=DATE:20270131\nSUMMARY:Last'));
  assert.deepEqual(expand(c, JAN).map((e) => e.title), ['Last']);
});
test('deleted, moved, renamed and cancelled occurrences', () => {
  const c = cal(
    ev('DTSTART;TZID=America/New_York:20270104T080000\nDTEND;TZID=America/New_York:20270104T090000\nRRULE:FREQ=WEEKLY;COUNT=4\nEXDATE;TZID=America/New_York:20270111T080000\nSUMMARY:Yoga', 'yoga'),
    ev('RECURRENCE-ID;TZID=America/New_York:20270118T080000\nDTSTART;TZID=America/New_York:20270119T100000\nDTEND;TZID=America/New_York:20270119T110000\nSUMMARY:Yoga (moved)', 'yoga'),
    ev('RECURRENCE-ID;TZID=America/New_York:20270125T080000\nDTSTART;TZID=America/New_York:20270125T080000\nDTEND;TZID=America/New_York:20270125T090000\nSTATUS:CANCELLED\nSUMMARY:Yoga', 'yoga'));
  assert.deepEqual(expand(c, JAN).map((e) => [e.title, e.start]), [['Yoga', '2027-01-04T13:00:00.000Z'], ['Yoga (moved)', '2027-01-19T15:00:00.000Z']]);
});
test('a long-running daily event still reaches today', () => {
  const list = expand(cal(ev('DTSTART;VALUE=DATE:20050101\nRRULE:FREQ=DAILY\nSUMMARY:Vitamins')), range('2027-01-01', '2027-01-04'));
  assert.equal(list.length, 3);
  assert.equal(new Set(list.map((e) => e.id)).size, 3);
});
test('meals and people are split apart', () => {
  const sort = makeSorter({ people: [{ id: 'cy', name: 'Cy' }, { id: 'di', name: 'Di' }], groups: [{ aliases: ['Kids'], members: ['cy'] }], mealTags: { cook: 'dinner' } });
  const day = 'DTSTART;VALUE=DATE:20270105\nSUMMARY:';
  const r = build(cal(ev(day + 'cook: Tacos'), ev(day + 'cy lunch'), ev(day + 'Trash')), sort, JAN);
  assert.deepEqual(r.meals.map((m) => [m.meal, m.title, m.start]), [['dinner', 'Tacos', '2027-01-05']]);
  const n = build(cal(ev(day + 'cook: Tacos\r\nDESCRIPTION:Beef\\, 1 lb\\nCook it')), sort, JAN);
  assert.equal(n.meals[0].notes, 'Beef, 1 lb\nCook it');
  assert.deepEqual(r.events.map((e) => [e.title, e.people]).sort(), [['School lunch', ['cy']], ['Trash', ['cy', 'di']]]);
});
test('only Google iCal addresses are accepted', () => {
  assert.equal(calendarUrl(' webcal://calendar.google.com/calendar/ical/a/private-b/basic.ics '), 'https://calendar.google.com/calendar/ical/a/private-b/basic.ics');
  for (const bad of ['https://calendar.google.com/calendar/u/0/r', 'http://calendar.google.com/a.ics', 'https://evil.example/a.ics', 'hello']) assert.throws(() => calendarUrl(bad));
});
