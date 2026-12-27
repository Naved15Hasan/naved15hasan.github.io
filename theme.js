{
  const root = document.documentElement;
  const button = document.getElementById('theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;

  // Match the phone browser's address bar to the page.
  function paintBar() {
    const colour = isDark() ? '#18191b' : '#ffffff';
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) meta.content = colour;
  }

  button.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    // Choosing what the device already uses goes back to following the device.
    const auto = (next === 'dark') === system.matches;
    if (auto) delete root.dataset.theme;
    else root.dataset.theme = next;
    try {
      if (auto) localStorage.removeItem('theme');
      else localStorage.setItem('theme', next);
    } catch {}
    paintBar();
  });

  system.addEventListener('change', paintBar);
  paintBar();
  button.hidden = false;
}
