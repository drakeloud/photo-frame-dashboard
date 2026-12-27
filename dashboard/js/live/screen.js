// When the screensaver starts, from the Settings tab. Daytime shows photos; evening shows the dim clock.
import { evening, prefs } from './prefs.js';

const App = window.App;
export function setUpScreen() {
  App.isNight = () => evening(App.now().getHours(), prefs());
  Object.defineProperties(App.idle, { // seconds; read on every idle tick
    home: { get: () => prefs().back * 60 },
    ambient: { get: () => (App.isNight() ? prefs().saverNight : prefs().saver || Infinity) * 60 },
  });
  // Change over at the set hours even when the screensaver is already on.
  App.on('minute', () => {
    if (App.mode === 'ambient' && App.isNight()) App.setMode('night');
    else if (App.mode === 'night' && !App.isNight()) App.setMode(prefs().saver ? 'ambient' : 'day');
  });
}
