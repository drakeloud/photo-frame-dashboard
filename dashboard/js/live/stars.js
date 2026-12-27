// Star balances and rewards, saved on the frame.
import { collection } from './catches.js';
import { cleanRewards, starsOf } from './rewards.js';

const App = window.App, KEY = 'hq-rewards';
let state = cleanRewards(null);
try { state = cleanRewards(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* first run */ }
export const rewards = () => state;
export function setRewards(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { App.toast('Couldn’t save stars on the frame', { icon: 'x' }); }
}
export const daysDone = (pid) => collection(pid).length; // one Pokémon per finished day
export const stars = (pid) => starsOf(state, pid, daysDone(pid));
