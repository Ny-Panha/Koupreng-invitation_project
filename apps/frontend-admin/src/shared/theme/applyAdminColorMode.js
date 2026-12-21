export function applyAdminColorMode(mode) {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.dataset.colorMode = mode;
  root.dataset.theme = mode;
  root.style.colorScheme = mode;

  const themeColor = document.querySelector('meta[name="theme-color"][data-dark]');
  if (themeColor) themeColor.content = themeColor.dataset[mode];
}
