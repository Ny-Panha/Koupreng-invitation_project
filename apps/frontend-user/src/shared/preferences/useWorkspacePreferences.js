import { create } from 'zustand';

const storageKey = 'koupreng.workspace.preferences';
const options = { motion: ['system', 'reduce'], density: ['comfortable', 'compact'], text: ['default', 'large'] };

function load() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Use defaults. */ }
  return Object.fromEntries(Object.entries(options).map(([name, values]) => [
    name, values.includes(saved?.[name]) ? saved[name] : values[0],
  ]));
}

export const useWorkspacePreferences = create(set => ({
  preferences: load(),
  setPreference(name, value) {
    if (!options[name]?.includes(value)) return;
    set(state => {
      const preferences = { ...state.preferences, [name]: value };
      try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch { /* Session only. */ }
      return { preferences };
    });
  },
}));
