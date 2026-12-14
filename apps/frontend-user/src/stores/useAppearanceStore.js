import { create } from 'zustand';

export const COLOR_MODE_KEY = 'koupreng.colorMode';
export function storedColorMode() {
  try {
    const saved = localStorage.getItem(COLOR_MODE_KEY);
    return ['dark', 'system'].includes(saved) ? saved : 'light';
  } catch {
    return 'light';
  }
}

export function resolveColorMode(mode) {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

export const useAppearanceStore = create((set) => {
  const initialMode = storedColorMode();
  return {
    mode: initialMode,
    resolvedMode: resolveColorMode(initialMode),
    setMode: (mode) => {
      if (!['light', 'dark', 'system'].includes(mode)) return;
      try { localStorage.setItem(COLOR_MODE_KEY, mode); } catch { /* Works for this session if storage is unavailable. */ }
      set({ mode, resolvedMode: resolveColorMode(mode) });
    },
    setResolvedMode: (resolvedMode) => {
      if (resolvedMode !== 'light' && resolvedMode !== 'dark') return;
      set({ resolvedMode });
    },
  };
});
