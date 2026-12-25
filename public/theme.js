// Runs before first paint, so a saved or system theme never flashes the other one.
// It is a file of its own because the content security policy allows no inline scripts.
(() => {
  const KEY = 'opsmaru-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  };
  const save = (theme) => {
    try {
      theme ? localStorage.setItem(KEY, theme) : localStorage.removeItem(KEY);
    } catch {}
  };
  const preferred = () => (system.matches ? 'dark' : 'light');
  const current = () => saved() || preferred();
  const apply = () => {
    const theme = current();
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e131f' : '#ffffff');
    document.querySelectorAll('[data-theme-switch]').forEach((button) => {
      button.hidden = false;
      button.setAttribute('aria-label', theme === 'dark' ? 'Use light theme' : 'Use dark theme');
    });
  };

  apply();
  document.addEventListener('DOMContentLoaded', apply);
  system.addEventListener('change', apply);
  addEventListener('storage', (event) => event.key === KEY && apply());
  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('[data-theme-switch]')) return;
    const next = current() === 'dark' ? 'light' : 'dark';
    // Choosing the system theme again goes back to following the system.
    save(next === preferred() ? null : next);
    apply();
  });
})();
