// Works out the calendar away from the page, so big calendars never make taps slow.
import { build } from '../../server/calendar.js';
import { makeSorter } from '../../server/sort.js';

const DAY = 864e5;
self.onmessage = ({ data: { id, text, family } }) => {
  try {
    const now = Date.now();
    self.postMessage({ id, result: build(text, makeSorter(family), { from: now - 40 * DAY, to: now + 120 * DAY, timeZone: family.timeZone }) });
  } catch (e) { self.postMessage({ id, error: String(e && e.message || e).slice(0, 120) }); }
};
