// Weather tab: the next ten days, in front of a picture of the weather right now. The weather on Today opens it.
import { sceneFor, sky } from './sky.js';
import { addTab } from './tabs.js';
import { tempColor } from './tempcolor.js';
import { GEAR, LEVELS } from './wear.js';

const App = window.App;
let el = null;
function row(d, i) {
  const on = new Date(d.at), w = App.wearOn(on), wear = w && LEVELS[w.level], gear = w && w.gear && GEAR[w.gear];
  return '<div class="wd' + (i ? '' : ' is-today') + '"><div class="wd-day"><b>' + (i ? App.fmt.day(on) : 'Today') + '</b><small>' + on.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</small></div>' +
    '<span class="wd-sky">' + App.icon(d.cond, 34) + '<span>' + d.label + (d.snow >= 0.5 ? '<small>' + (Math.round(d.snow * 2) / 2) + ' in of snow</small>' : '') + '</span></span>' +
    '<span class="wd-rain' + (d.rain >= 50 ? ' is-wet' : '') + '">' + (d.rain == null ? '' : App.icon('drop', 18) + d.rain + '%') + '</span>' +
    '<b class="wd-lo num">' + d.lo + '°</b><span class="wd-bar"><i style="left:' + d.from.toFixed(1) + '%;width:' + Math.max(4, d.to - d.from).toFixed(1) + '%;background:linear-gradient(90deg,' + tempColor(d.lo) + ',' + tempColor(d.hi) + ')"></i></span><b class="wd-hi num">' + d.hi + '°</b>' +
    '<span class="wd-wear"' + (wear ? ' style="color:' + wear.color + '"' : '') + '>' + (wear ? App.icon(wear.id, 28) + '<b>' + wear.name + '</b>' + (gear ? '<span style="color:' + gear.color + '">' + App.icon(gear.icon, 26) + '</span>' : '') : '') + '</span></div>';
}
function render() {
  const days = App.tenDays(), now = App.weatherNow();
  el.innerHTML = sky(sceneFor(now)) + '<div class="wx"><header class="wx-now">' + (now.missing ? '<h1 class="serif">Weather</h1>' :
    '<b class="num">' + now.temp + '°</b><div><h1 class="serif">' + now.label + '</h1><p>Feels like ' + now.feels + '° · High ' + now.hi + '° · Low ' + now.lo + '°</p></div>') + '</header>' +
    '<div class="wd-list">' + (days.map(row).join('') || '<div class="ch-none serif"><i>Waiting for the weather</i></div>') + '</div></div>';
}
export function registerWeather() {
  addTab('weather', 'Weather', '<path d="M8.5 2.5v1.3M3.4 4.6l.9.9M1.8 9.6h1.3M13.6 4.6l-.9.9M5.200 11.300a3.700 3.700 0 1 1 6.500-3.300M9 20h8.600a3.700 3.700 0 0 0 .3-7.400A5.200 5.200 0 0 0 8 13.700 3.200 3.200 0 0 0 9 20z"/>', 'calendar', { show(target) { el = target; render(); } });
  App.on('data', () => { if (el && App.current === 'weather') render(); });
}
