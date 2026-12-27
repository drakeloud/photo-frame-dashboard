// The picture behind the Weather tab, drawn to match the weather right now.
// Still pictures on purpose: endless animation makes this frame slow.
export const SCENES = {
  sunny: { sky: ['#1668B8', '#4FA3E0', '#FFD98A'] },
  clear: { sky: ['#0B1440', '#1D2B6B', '#4A4A9C'] },
  partly: { sky: ['#1F6DB5', '#5FA8DC', '#CFE6F5'] },
  partlynight: { sky: ['#0E1740', '#27356F', '#56609A'] },
  cloudy: { sky: ['#5F7486', '#8A9CAB', '#C3CCD3'] },
  cloudynight: { sky: ['#1B2430', '#323F4F', '#596878'] },
  fog: { sky: ['#6E7B84', '#9BA6AC', '#D5DADB'] },
  rain: { sky: ['#2B4560', '#456788', '#7F9DB5'] },
  storm: { sky: ['#1C1B33', '#3A3658', '#6B6488'] },
  snow: { sky: ['#4C6C93', '#86A5C6', '#E3EDF6'] },
};
// cond and label come from the forecast (feeds.js).
export function sceneFor({ cond, label, night }) {
  if (label === 'Storms') return 'storm';
  if (label === 'Fog') return 'fog';
  if (cond === 'rain' || cond === 'snow') return cond;
  if (cond === 'moon') return 'clear';
  if (cond === 'sun') return 'sunny';
  if (cond === 'partly') return night ? 'partlynight' : 'partly';
  return night ? 'cloudynight' : 'cloudy';
}
// The same scattered spots every time, so the picture never jumps when the page refreshes.
function spots(n, w, h) {
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: n }, () => [Math.round(r() * w), Math.round(r() * h), r()]);
}
const W = 1348, H = 800;
const cloud = (x, y, k, fill, o) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="' + fill + '" opacity="' + o + '"><circle cx="60" cy="70" r="42"/><circle cx="120" cy="46" r="56"/><circle cx="188" cy="66" r="46"/><rect x="60" y="66" width="128" height="46"/></g>';
const sun = (x, y) => [250, 180, 120].map((r, i) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFE27A" opacity="' + [0.14, 0.2, 0.3][i] + '"/>').join('') +
  Array.from({ length: 16 }, (_, i) => '<path d="M' + x + ' ' + (y - 98) + 'l9 -' + (i % 2 ? 34 : 58) + 'h-18z" fill="#FFD54A" transform="rotate(' + i * 22.5 + ' ' + x + ' ' + y + ')"/>').join('') + '<circle cx="' + x + '" cy="' + y + '" r="80" fill="#FFCB2E"/>';
const moon = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="130" fill="#F6EFCB" opacity=".1"/><circle cx="' + x + '" cy="' + y + '" r="64" fill="#F6EFCB"/><circle cx="' + (x - 20) + '" cy="' + (y - 16) + '" r="12" fill="#DDD3A4"/><circle cx="' + (x + 24) + '" cy="' + (y + 14) + '" r="17" fill="#DDD3A4"/><circle cx="' + (x - 12) + '" cy="' + (y + 30) + '" r="8" fill="#DDD3A4"/>';
const stars = (n) => spots(n, W, 300).map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (1 + r * 2).toFixed(1) + '" fill="#fff" opacity="' + (0.4 + r * 0.6).toFixed(2) + '"/>').join('');
const drops = (n, o) => '<g stroke="#D3E8FA" stroke-width="3" stroke-linecap="round" opacity="' + o + '">' + spots(n, W, H).map(([x, y, r]) => { const l = 14 + r * 20; return '<path d="M' + x + ' ' + y + 'l' + (-l * 0.35).toFixed(1) + ' ' + l.toFixed(1) + '"/>'; }).join('') + '</g>';
const flakes = (n) => '<g fill="#fff">' + spots(n, W, H).map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + (2 + r * 5).toFixed(1) + '" opacity="' + (0.55 + r * 0.45).toFixed(2) + '"/>').join('') + '</g>';
const deck = (a, b) => cloud(560, 10, 1.1, b, 0.7) + cloud(1060, 20, 1.35, b, 0.8) + cloud(760, 36, 1.3, a, 0.9) + cloud(380, -30, 1.2, a, 0.5);
const ART = {
  sunny: () => sun(1010, 92) + cloud(560, 70, 0.6, '#fff', 0.75),
  clear: () => stars(110) + moon(1040, 92),
  partly: () => sun(960, 84) + cloud(1010, 50, 1.1, '#fff', 0.95) + cloud(640, 30, 0.8, '#fff', 0.8),
  partlynight: () => stars(60) + moon(970, 84) + cloud(1000, 60, 1.05, '#8E99C4', 0.92) + cloud(640, 30, 0.8, '#7581B0', 0.7),
  cloudy: () => deck('#E9EEF1', '#B7C3CC'),
  cloudynight: () => deck('#6C7B8B', '#4B5969'),
  fog: () => [30, 74, 118, 162].map((y, i) => '<rect x="' + (i % 2 ? 420 : 560) + '" y="' + y + '" width="' + (900 - i * 60) + '" height="22" rx="11" fill="#fff" opacity="' + (0.28 + i * 0.09).toFixed(2) + '"/>').join(''),
  rain: () => drops(150, 0.6) + deck('#A9BBCB', '#6F8AA3'),
  storm: () => drops(150, 0.45) + deck('#77729A', '#504B72') + '<path d="M1010 96l-46 74h34l-18 62 66-86h-36l24-50z" fill="#FFD23F"/>',
  snow: () => cloud(1060, 20, 1.3, '#DCE7F2', 0.9) + cloud(720, 10, 1.1, '#C6D6E7', 0.8) + flakes(170) + '<path d="M0 772q180 -30 380 -8t420 -6 548 2v40H0z" fill="#fff"/>',
};
export const sky = (scene) => '<svg class="wx-sky" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><defs><linearGradient id="wxsky" x1="0" y1="0" x2="0" y2="1">' +
  SCENES[scene].sky.map((c, i) => '<stop offset="' + [0, 0.35, 1][i] + '" stop-color="' + c + '"/>').join('') + '</linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#wxsky)"/>' + ART[scene]() + '</svg>';
