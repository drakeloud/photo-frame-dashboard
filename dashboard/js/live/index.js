// Live mode: replaces the demo household with the one in family.local.json (kept out of git).
// Without that file this does nothing and the demo runs as before.
import { fillData, startFeeds } from './feeds.js';
import { registerChores } from './chores-view.js';
import { registerCountdown } from './countdown-view.js';
import { setUpEventSheet } from './event-sheet.js';
import { registerHome } from './home.js';
import { registerPokemon } from './pokemon-view.js';
import { registerRewards } from './rewards-view.js';
import { registerWeather } from './weather-view.js';
import { setUpScreen } from './screen.js';
import { registerSettings } from './settings.js';

const found = Object.values(import.meta.glob('../../family.local.json', { eager: true, import: 'default' }));
const family = found[0];

if (family) {
  const App = window.App;
  App.live = true;
  document.body.classList.add('is-live');
  // Sections that aren't connected to anything real yet stay hidden.
  ['shopping', 'control', 'agents'].forEach((k) => {
    delete App.views[k];
    document.querySelector('.rail-item[data-go="' + k + '"]').remove();
  });
  document.querySelector('#railClock').setAttribute('aria-label', 'Clock');
  App.openDemo = function () {};
  fillData(family);
  setUpScreen();
  setUpEventSheet();
  registerHome();
  registerChores();
  registerCountdown();
  registerWeather();
  registerRewards();
  registerPokemon();
  registerSettings();
  App.on('ready', () => startFeeds(family));
}
