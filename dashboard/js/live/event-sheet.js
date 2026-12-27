// What opens when an event is tapped: when, where, who, and its notes or recipe.
import { parseNotes, recipe } from './notes.js';

const App = window.App, D = window.DATA;
const AWAKE = 45 * 60e3; // an open recipe stays up this long after the last touch
const lines = (list) => list.map((l) => '<p class="en-' + l.kind + '">' + App.esc(l.text) + '</p>').join('');
function when(e) {
  if (!e.allDay) return App.fmt.range(e.start, e.end);
  const days = Math.round((e.end - e.start) / 864e5), last = App.addDays(e.end, -1);
  return days > 1 ? 'Until ' + App.fmt.day(last) + ', ' + App.fmt.monthShort(last) + ' ' + last.getDate() : 'All day';
}
export function setUpEventSheet() {
  App.eventSheet = (e) => {
    if (!e) return;
    const fam = App.isFamily(e), notes = parseNotes(e.notes), r = recipe(notes);
    let timer = null;
    App.sheet('<div class="evs" style="' + App.pstyle(App.evColor(e)) + '"><div class="evs-band"><div class="label label--on">' + (e.kind ? e.kind + ' · ' : '') + App.fmt.rel(e.start) + ' · ' + App.fmt.month(e.start) + ' ' + e.start.getDate() + '</div>' +
      '<h2 class="serif">' + App.esc(e.food || e.title) + '</h2>' + (e.kind ? '' : '<div class="evs-time num">' + when(e) + '</div>') + '</div><div class="evs-body">' +
      (e.loc ? '<div class="evs-row">' + App.icon('pin', 28) + '<div><b>' + App.esc(e.loc) + '</b></div></div>' : '') +
      (e.kind ? '' : '<div class="evs-row">' + App.icon('person', 28) + '<div class="evs-people">' + (fam ? D.people : e.people.map(App.person)).map((x) => '<span class="chip" style="' + App.pstyle(x) + '">' + App.avatar(x, 32) + App.esc(x.name) + '</span>').join('') + '</div></div>') +
      (r ? '<div class="en">' + lines(r.intro) + '</div><div class="en en-recipe"><section><h3>Ingredients</h3>' + lines(r.ingredients) + '</section><section><h3>Instructions</h3>' + lines(r.steps) + '</section></div>'
        : notes.length ? '<div class="en">' + lines(notes) + '</div>' : e.kind ? '<div class="en"><p>No recipe in the calendar for this one.</p></div>' : '') + '</div></div>', {
      cls: 'sheet--event is-info' + (r ? ' is-recipe' : ''),
      onClose() { clearInterval(timer); },
      onMount(s) {
        if (!notes.length) return;
        let touched = Date.now();
        const touch = () => { touched = Date.now(); };
        s.addEventListener('pointerdown', touch); s.querySelector('.evs-body').addEventListener('scroll', touch);
        timer = setInterval(() => { if (Date.now() - touched < AWAKE) App.resetIdle(); }, 20e3);
      },
    });
  };
}
