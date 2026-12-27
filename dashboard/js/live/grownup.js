// Asks three small math problems, one per digit, before going on. A new problem every time, and after every wrong answer.
import { puzzle } from './puzzle.js';

const App = window.App;
export function askGrownUp(then) {
  let p = puzzle(), typed = '', note = 'Solve each one. Every answer is one number.';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  App.sheet('<div class="sheet-pad gu"><div><div class="label">Grown-ups only</div><div class="gu-row"></div><p class="cp-note"></p></div>' +
    '<div><div class="gu-keys">' + keys.map((k) => (k ? '<button data-k="' + k + '"' + (k === 'del' ? ' aria-label="Delete"' : '') + '>' + (k === 'del' ? App.icon('left', 26) : k) + '</button>' : '<span></span>')).join('') + '</div></div></div>', {
    cls: 'sheet--wide',
    onMount(s, close) {
      const paint = () => {
        s.querySelector('.gu-row').innerHTML = p.parts.map((x, i) => '<div class="num' + (i === typed.length ? ' is-next' : '') + '"><span>' + x.text + '</span><i>' + (typed[i] || '') + '</i></div>').join('');
        s.querySelector('.cp-note').textContent = note;
      };
      s.querySelector('.gu-keys').addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        typed = b.dataset.k === 'del' ? typed.slice(0, -1) : typed + b.dataset.k;
        if (typed.length === 3) {
          if (typed === p.answer) { close(); return then(); }
          p = puzzle(); typed = ''; note = 'Not quite. Here are new ones.';
        }
        paint();
      });
      paint();
    },
  });
}
