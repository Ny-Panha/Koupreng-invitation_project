/**
 * Single HTTP client for the admin app.
 * Wraps axios with JSON handling, base URL, and JWT bearer auth.
 */
import axios from "axios";
import { getAccessToken, clearAuth } from "../utils/authStorage";

/**
 * Normalize VITE_API_URL and recover from Windows Git Bash (MSYS2) POSIX path
 * conversion (e.g. "/api" rewritten to "C:/Program Files/Git/api").
 * @param {string | undefined} raw
 * @returns {string}
 */
export function resolveApiBaseUrl(raw) {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) {
    return "/api";
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return trimmed;
  }
  const msysGitMatch = trimmed.match(/^[A-Za-z]:(?:.*[\\/])?Git([\\/].*)$/i);
  if (msysGitMatch?.[1]) {
    return msysGitMatch[1].replace(/\\/g, "/");
  }
  if (/^[A-Za-z]:/.test(trimmed)) {
    return "/api";
  }
  return trimmed;
}

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
let currentActionContext = null;

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function generateRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "req-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 10);
}

export function generateActionId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return "act-" + crypto.randomUUID().slice(0, 12);
  }
  return "act-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 8);
}

export function setActionContext(actionName, actionId = null) {
  currentActionContext = {
    actionName,
    actionId: actionId || generateActionId(),
  };
  return currentActionContext;
}

export function clearActionContext() {
  currentActionContext = null;
}

export async function runWithAction(actionName, fn) {
  const previous = currentActionContext;
  currentActionContext = {
    actionName,
    actionId: generateActionId(),
  };
  try {
    return await fn(currentActionContext.actionId);
  } finally {
    currentActionContext = previous;
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.metadata = {
      startTime: typeof performance !== "undefined" ? performance.now() : Date.now(),
    };

    if (!config.headers["X-Request-Id"]) {
      config.headers["X-Request-Id"] = generateRequestId();
    }
    config.headers["X-Client-App"] = "frontend-admin";
    if (typeof window !== "undefined" && window.location) {
      config.headers["X-Frontend-Route"] = window.location.pathname || "/";
    }

    if (currentActionContext) {
      config.headers["X-Action-Id"] = currentActionContext.actionId;
      if (!config.clientAction) {
        config.headers["X-Client-Action"] = currentActionContext.actionName;
      }
    }
    if (config.actionId) {
      config.headers["X-Action-Id"] = config.actionId;
      delete config.actionId;
    }
    if (config.clientAction) {
      config.headers["X-Client-Action"] = config.clientAction;
      delete config.clientAction;
    }

    const skipAuth = config.skipAuth || config.auth === false;

    if (config.skipAuth !== undefined) {
      delete config.skipAuth;
    }
    if (config.auth !== undefined) {
      delete config.auth;
    }

    if (!skipAuth) {
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => {
    const startTime = response.config?.metadata?.startTime;
    if (startTime != null) {
      const clientDurationMs = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - startTime
      );
      response.clientDurationMs = clientDurationMs;
    }
    return response.data;
  },
  (error) => {
    const startTime = error.config?.metadata?.startTime;
    const clientDurationMs =
      startTime != null
        ? Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - startTime)
        : 0;

    // Report client-observed failures if no HTTP response arrived
    if (!error.response && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("koupreng:api-error", {
          detail: {
            id: Date.now(),
            requestId: error.config?.headers?.["X-Request-Id"] || generateRequestId(),
            actionId: error.config?.headers?.["X-Action-Id"] || "",
            clientApp: "frontend-admin",
            frontendRoute: typeof window !== "undefined" ? window.location?.pathname || "/" : "/",
            clientAction: error.config?.headers?.["X-Client-Action"] || "",
            method: error.config?.method?.toUpperCase() || "GET",
            path: error.config?.url || "",
            target: error.config?.url || "",
            status: 0,
            durationMs: clientDurationMs,
            clientDurationMs,
            slow: clientDurationMs >= 500,
            source: "CLIENT_OBSERVED",
            contractStatus: "UNMATCHED",
            outcome: "NETWORK_ERROR",
            errorCode: error.code || "ERR_NETWORK",
            errorMessage: error.message || "Network request failed",
            timestamp: new Date().toISOString(),
          },
        })
      );
    }

    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 401) {
      clearAuth();
      if (typeof window !== "undefined" && window.location && !window.location.pathname.startsWith("/login")) {
        const current = window.location.pathname;
        window.location.href = `/login?next=${encodeURIComponent(current)}`;
      }
    }

    const message = data?.message || data?.error || error.message || "Request failed";
    throw new ApiError(message, status, data);
  },
);

export const api = {
  get: (path, opts) => apiClient.get(path, opts),
  post: (path, body, opts) => apiClient.post(path, body, opts),
  put: (path, body, opts) => apiClient.put(path, body, opts),
  patch: (path, body, opts) => apiClient.patch(path, body, opts),
  delete: (path, opts) => apiClient.delete(path, opts),
};

export { apiClient };
export default api;
