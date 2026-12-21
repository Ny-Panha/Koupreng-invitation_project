import { EVENT_MODULES } from './eventRoutes';

function key(subject, eventId) {
  return 'koupreng.event.lastModule.' + subject + '.' + eventId;
}

export function rememberEventModule(subject, eventId, module) {
  if (!subject || module === 'preview' || !EVENT_MODULES.includes(module)) return;
  try { sessionStorage.setItem(key(subject, eventId), module); } catch { /* Navigation works without memory. */ }
}

export function recentEventModule(subject, eventId) {
  if (!subject) return null;
  try {
    const module = sessionStorage.getItem(key(subject, eventId));
    return EVENT_MODULES.includes(module) ? module : null;
  } catch { return null; }
}
