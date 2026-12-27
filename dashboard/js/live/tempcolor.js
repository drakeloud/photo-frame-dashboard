// Forecast colors: blue is cold, red is hot. Every step is dark enough for white text.
const STOPS = [[10, 45, 50, 190], [32, 38, 100, 215], [45, 18, 122, 150], [58, 40, 128, 72], [70, 150, 108, 0], [80, 196, 78, 8], [92, 196, 26, 26]];
export function tempColor(t) {
  const i = STOPS.findIndex((s) => t <= s[0]);
  if (i === 0) return 'rgb(' + STOPS[0].slice(1).join(',') + ')';
  if (i < 0) return 'rgb(' + STOPS[STOPS.length - 1].slice(1).join(',') + ')';
  const a = STOPS[i - 1], b = STOPS[i], k = (t - a[0]) / (b[0] - a[0]);
  return 'rgb(' + [1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k)).join(',') + ')';
}
