// Today page: a column per child with their chore count. Finishing them all catches a Pokémon.
import { art, caughtToday, nameOf, prizeOf } from './catches.js';
import { choresToday } from './chores-view.js';
import { stars } from './stars.js';

const App = window.App;

export function progress() {
  return choresToday().map(({ person: p, done, total }) => {
    const id = prizeOf(p.id), got = caughtToday(p.id), left = total - done;
    return '<button class="lp' + (got ? ' is-caught' : '') + '" data-go="tasks" style="' + App.pstyle(p) + '">' +
      '<span class="lp-head"><b>' + App.esc(p.name) + '</b><i>' + App.icon('star', 16, 'i--fill') + stars(p.id) + '</i></span>' +
      '<span class="lp-poke"><img src="' + art(id) + '" alt=""></span>' +
      '<b class="lp-count' + (got ? '' : ' num') + '">' + (got ? App.esc(nameOf(id) || 'Caught!') : done + '<u> of ' + total + '</u>') + '</b>' +
      '<span class="lp-bar"><i style="width:' + Math.round(done / total * 100) + '%"></i></span>' +
      '<em>' + (got ? 'Caught it! ' : '') + (left ? left + (left === 1 ? ' chore left' : ' chores left') : 'All done!') + '</em></button>';
  }).join('');
}
