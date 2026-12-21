import { create } from "zustand";
import authService from "../features/auth/api/authApi";
import {
  clearStoredAuth,
  readStoredAuth,
  writeStoredAuth,
  isCookieAuthStorage,
} from "../shared/storage/authStorage";
import { clearUserPrivateLocalData } from "../shared/pwa/clearUserPrivateData";

/**
 * useAuthStore — Zustand store for authentication state.
 * Pattern: create((set, get) => ({...})) per pmndrs/zustand docs.
 *
 * Reads initial state from the storage selected by VITE_AUTH_STORAGE.
 * Components use this via the useAuth() hook for backward compatibility.
 */

export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const { exp } = JSON.parse(jsonPayload);
    if (typeof exp !== "number" || !Number.isFinite(exp)) return true;
    return Date.now() >= exp * 1000;
  } catch {
    return true;
  }
}

const storedAuth = readStoredAuth();
const cookieAuth = isCookieAuthStorage();
const initialAuth = !cookieAuth && storedAuth?.accessToken && !isTokenExpired(storedAuth.accessToken)
  ? storedAuth
  : null;

if (storedAuth && !initialAuth && !cookieAuth) {
  clearStoredAuth();
}

let sessionGeneration = 0;
let bootstrapRequest = null;
const cookieLogoutKey = "koupreng.auth.cookieLogoutPending";
const cookieLogoutPending = () => {
  try { return localStorage.getItem(cookieLogoutKey) === "1"; } catch { return false; }
};
function setCookieLogoutPending(pending) {
  try {
    if (pending) localStorage.setItem(cookieLogoutKey, "1");
    else localStorage.removeItem(cookieLogoutKey);
  } catch { /* Browser storage can be restricted. */ }
}
const validUser = (user) => user && typeof user === "object" && !Array.isArray(user)
  && user.id != null && typeof user.role === "string" && user.role.length > 0;

export const useAuthStore = create((set, get) => ({
  user: initialAuth?.user || null,
  accessToken: initialAuth?.accessToken || null,
  isAuthenticated: Boolean(initialAuth?.accessToken && initialAuth?.user && !isTokenExpired(initialAuth?.accessToken)),
  authStatus: cookieAuth ? "checking" : initialAuth ? "authenticated" : "anonymous",
  sessionError: "",

  initializeSession: (force = false) => {
    if (!cookieAuth) return Promise.resolve();
    if (bootstrapRequest && !force) return bootstrapRequest;
    if (cookieLogoutPending()) {
      if (bootstrapRequest) return bootstrapRequest;
      set({ user: null, accessToken: null, isAuthenticated: false, authStatus: "anonymous", sessionError: "" });
      if (navigator.onLine === false) return Promise.resolve();
      const request = authService.logout({ suppressAuthRedirect: true })
        .then(() => setCookieLogoutPending(false))
        .catch((error) => { if (error?.status === 401) setCookieLogoutPending(false); })
        .finally(() => { if (bootstrapRequest === request) bootstrapRequest = null; });
      bootstrapRequest = request;
      return request;
    }
    if (!force && get().authStatus !== "checking") return Promise.resolve();
    const generation = ++sessionGeneration;
    set({ authStatus: "checking", sessionError: "", isAuthenticated: false });
    const request = authService.me({ authBootstrap: true })
      .then((user) => {
        if (generation !== sessionGeneration) return;
        if (!validUser(user)) throw new Error("Invalid session response");
        if (get().user?.id != null && String(get().user.id) !== String(user.id)) {
          clearUserPrivateLocalData().catch(() => {});
        }
        writeStoredAuth({ user });
        set({ user, accessToken: null, isAuthenticated: true, authStatus: "authenticated", sessionError: "" });
      })
      .catch((error) => {
        if (generation !== sessionGeneration) return;
        clearStoredAuth();
        const expired = [401, 403].includes(error?.status);
        if (expired) clearUserPrivateLocalData().catch(() => {});
        set({ user: null, accessToken: null, isAuthenticated: false,
          authStatus: expired ? "anonymous" : "error",
          sessionError: expired ? "" : "Could not verify your session. Please try again." });
      })
      .finally(() => { if (bootstrapRequest === request) bootstrapRequest = null; });
    bootstrapRequest = request;
    return request;
  },

  syncSharedSession: () => {
    if (cookieAuth) return;
    const stored = readStoredAuth();
    const next = validUser(stored?.user) && !isTokenExpired(stored?.accessToken) ? stored : null;
    const previous = get().user?.id;
    if (previous != null && String(previous) !== String(next?.user?.id)) {
      clearUserPrivateLocalData().catch(() => {});
    }
    sessionGeneration += 1;
    set({ user: next?.user || null, accessToken: next?.accessToken || null, isAuthenticated: Boolean(next),
      authStatus: next ? "authenticated" : "anonymous", sessionError: "" });
  },

  login: (authData) => {
    if (!validUser(authData?.user)) throw new Error("Invalid authentication response");
    const prevUserId = get().user?.id;
    const nextUserId = authData.user?.id;
    if (prevUserId && nextUserId && String(prevUserId) !== String(nextUserId)) {
      clearUserPrivateLocalData().catch(() => {});
    }
    sessionGeneration += 1;
    if (cookieAuth) setCookieLogoutPending(false);
    const nextState = {
      accessToken: cookieAuth ? null : authData.accessToken,
      tokenType: authData.tokenType || "Bearer",
      expiresAt: authData.expiresAt,
      user: authData.user,
    };
    writeStoredAuth(nextState);
    set({
      user: authData.user,
      accessToken: cookieAuth ? null : authData.accessToken,
      isAuthenticated: true,
      authStatus: "authenticated",
      sessionError: "",
    });
  },

  updateUser: (user) => {
    if (!validUser(user) || !get().isAuthenticated) throw new Error("Invalid profile response");
    const current = readStoredAuth() || {};
    writeStoredAuth({ ...current, user });
    set({ user });
  },

  invalidateSession: (broadcast = false) => {
    const userId = get().user?.id;
    sessionGeneration += 1;
    clearStoredAuth();
    clearUserPrivateLocalData().catch(() => {});
    set({ user: null, accessToken: null, isAuthenticated: false, authStatus: "anonymous", sessionError: "" });
    if (broadcast && userId != null) localStorage.setItem("koupreng.auth.logout", JSON.stringify({ userId, at: Date.now() }));
  },

  logout: async () => {
    const accessToken = get().accessToken;
    const userId = get().user?.id;
    if (cookieAuth) setCookieLogoutPending(true);
    get().invalidateSession();
    localStorage.setItem("koupreng.auth.logout", JSON.stringify({ userId, at: Date.now() }));
    try {
      await authService.logout({ suppressAuthRedirect: true,
        ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}) });
      if (cookieAuth) setCookieLogoutPending(false);
    } catch {
      // Ignore network/logout errors; clear the local session regardless.
    }
  },
}));
