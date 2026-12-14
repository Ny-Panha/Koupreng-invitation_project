// Apply a saved management/marketing preference before React paints. Template
// artwork is independently themed and is never selected by these rules.
(() => {
  let mode = 'light';
  try {
    const preference = localStorage.getItem('koupreng.colorMode');
    if (preference === 'dark' || (preference === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) mode = 'dark';
  } catch { /* session preference */ }
  const root = document.documentElement;
  root.dataset.colorMode = mode;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = themeColor.dataset[mode];
})();
