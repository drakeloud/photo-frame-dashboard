// Adds a tab to the bar and a page to go with it.
export function addTab(id, label, icon, after, view) {
  const App = window.App, tab = document.createElement('button'), page = document.createElement('section');
  tab.className = 'rail-item'; tab.dataset.go = id;
  tab.innerHTML = '<svg class="i" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg><span>' + label + '</span>';
  document.querySelector('.rail-item[data-go="' + after + '"]').after(tab);
  page.className = 'view'; page.id = 'view-' + id; page.dataset.view = id;
  document.querySelector('#banners').before(page);
  App.register(id, view);
}
// A row of pictures to choose from, shared by the add/change pop-ups.
export const pictures = (list) => '<div class="label">Picture</div><div class="ce-pics">' + list.map((e) => '<button data-pic="' + e + '">' + e + '</button>').join('') + '</div>';
export const nameField = (label, hint, value) => '<div class="label">' + label + '</div><input class="big-input" maxlength="40" placeholder="' + hint + '" aria-label="Name" autocomplete="off" autocapitalize="sentences" value="' + window.App.esc(value) + '">';
export const actions = (old) => '<div class="sheet-actions">' + (old ? '<button class="btn btn--ghost ce-del" data-del>Delete</button>' : '') + '<button class="btn btn--solid" data-save>' + window.App.icon('check', 22) + 'Save</button></div>';
export function wireName(input, onType) {
  input.addEventListener('input', () => { window.App.resetIdle(); onType(input.value); }); // typing isn't a touch, so keep the page awake
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
}
