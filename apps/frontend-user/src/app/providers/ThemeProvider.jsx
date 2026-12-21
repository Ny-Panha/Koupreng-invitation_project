import { useLayoutEffect } from 'react';
import { useAppearanceStore, storedColorMode, resolveColorMode, COLOR_MODE_KEY } from '@/stores/useAppearanceStore';
import '@/shared/styles/app-experience.css';

export default function ThemeProvider({ children }) {
  const mode = useAppearanceStore((state) => state.mode);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = mode === 'system' ? (system?.matches ? 'dark' : 'light') : mode;
      root.dataset.colorMode = resolved;
      root.classList.toggle('dark', resolved === 'dark');
      root.style.colorScheme = resolved;
      const themeColor = document.querySelector('meta[name="theme-color"][data-dark]');
      if (themeColor) themeColor.content = themeColor.dataset[resolved];
      useAppearanceStore.getState().setResolvedMode(resolved);
    };
    apply();
    if (mode === 'system') system?.addEventListener('change', apply);
    return () => system?.removeEventListener('change', apply);
  }, [mode]);
  useLayoutEffect(() => {
    const sync = (event) => {
      if (event.key !== COLOR_MODE_KEY && event.key !== null) return;
      const mode = storedColorMode();
      useAppearanceStore.setState({ mode, resolvedMode: resolveColorMode(mode) });
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  return children;
}
