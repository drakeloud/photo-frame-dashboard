// What to wear to school, from "feels like" temperatures (°F) during school hours.
// The cutoffs come from the Settings tab (prefs.js).
import { DEFAULTS } from './prefs.js';

export const LEVELS = [
  { id: 'shorts', name: 'Shorts', color: '#E8590C' },
  { id: 'tee', name: 'T-shirt', color: '#C98A00' },
  { id: 'hoodie', name: 'Sweatshirt', color: '#2F8F4E' },
  { id: 'jacket', name: 'Jacket', color: '#2B6CD4' },
  { id: 'heavy', name: 'Heavy jacket', color: '#5B3CC4' },
];
export const GEAR = {
  rain: { icon: 'umbrella', name: 'Rain gear', color: '#0B7A94' },
  snow: { icon: 'boot', name: 'Snow boots', color: '#33415C' },
};

// hours: [{ feels, wet, snow }] for the school day
export function pickWear(hours, p = DEFAULTS) {
  if (!hours.length) return null;
  const low = Math.min(...hours.map((h) => h.feels)), high = Math.max(...hours.map((h) => h.feels));
  const level = high >= p.shortsHigh && low >= p.shortsLow ? 0 : low >= p.hoodie ? 1 : low >= p.jacket ? 2 : low >= p.heavy ? 3 : 4;
  const gear = hours.some((h) => h.snow) ? 'snow' : hours.some((h) => h.wet) ? 'rain' : null;
  const extras = [];
  if (level === 4) extras.push('hat + gloves');
  if (gear === 'snow') extras.push('snow boots');
  if (gear === 'rain') extras.push(level === 4 ? 'umbrella' : 'raincoat');
  if (level === 0 && low < p.hoodie) extras.push('sweatshirt early');
  if ((level === 2 || level === 3) && high >= 68) extras.push('T-shirt under');
  return { level, low, high, gear, extras };
}
// Today until the switch-over hour, then tomorrow.
export const wearDay = (now, flip = DEFAULTS.flip) => (now.getHours() < flip ? 0 : 1);
