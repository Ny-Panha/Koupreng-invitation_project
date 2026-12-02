const RECENT_KEY = "koupreng.admin.recentRoutes";

export function readRecentRoutes() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function recordRecentRoute(path, label) {
  try {
    const list = readRecentRoutes().filter((item) => item?.path !== path);
    list.unshift({ path, label, visitedAt: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5)));
  } catch {
    // ignore storage errors
  }
}
