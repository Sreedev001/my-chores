// Appearance settings. Loaded first so the saved theme applies before the page is drawn.
(function () {
  const KEY = 'chores.theme';
  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  let theme = {};
  try { theme = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const mode = () => ['light', 'dark'].includes(theme.mode) ? theme.mode : 'system';
  const accent = () => ['blue', 'purple', 'orange'].includes(theme.accent) ? theme.accent : 'green';

  function apply() {
    const root = document.documentElement;
    root.dataset.theme = mode() === 'system' ? (dark.matches ? 'dark' : 'light') : mode();
    root.dataset.accent = accent();
  }
  apply();
  dark.addEventListener('change', apply);

  document.addEventListener('DOMContentLoaded', () => {
    for (const [id, key, value] of [['themeMode', 'mode', mode], ['themeAccent', 'accent', accent]]) {
      const select = document.getElementById(id);
      select.value = value();
      select.onchange = () => {
        theme[key] = select.value;
        localStorage.setItem(KEY, JSON.stringify(theme));
        apply();
      };
    }
    if (window.BUILD) document.getElementById('version').textContent = `Build ${window.BUILD}`;
  });
})();
