(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  let theme;
  try {
    theme = localStorage.getItem('theme');
  } catch {
    // Keep the current session usable if browser storage is disabled.
  }

  const apply = () => {
    const dark = theme === 'dark' || (theme !== 'light' && system.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const browserColor = document.querySelector('meta[name="theme-color"]');
    const paper = getComputedStyle(document.documentElement)
      .getPropertyValue('--paper')
      .trim();
    if (browserColor && paper) browserColor.content = paper;
    const toggle = document.querySelector('[data-theme-toggle]');
    if (toggle) {
      toggle.textContent = dark ? '淺色' : '深色';
      toggle.setAttribute('aria-label', dark ? '切換淺色主題' : '切換深色主題');
    }
  };

  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;
    apply();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      theme =
        document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('theme', theme);
      } catch {
        // The selection still applies to the current page.
      }
      apply();
    });
  });
})();
