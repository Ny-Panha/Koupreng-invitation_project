import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient, ApiError } from "./httpClient";
import * as authStorage from "../storage/authStorage";

describe("httpClient 401 interceptor", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    vi.spyOn(authStorage, "clearStoredAuth").mockImplementation(() => {});
    delete window.location;
    window.location = {
      pathname: "/dashboard",
      search: "?tab=guests",
      hash: "#rsvp",
      href: "",
    };
  });

  afterEach(() => {
    window.location = originalLocation;
    vi.restoreAllMocks();
  });

  it("handles 401 error: clears auth storage and redirects to /login with encoded return url", () => {
    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const error = {
      response: {
        status: 401,
        data: { message: "Token expired or revoked" },
      },
    };

    expect(() => responseInterceptor.rejected(error)).toThrow(ApiError);
    expect(authStorage.clearStoredAuth).toHaveBeenCalled();
    expect(window.location.href).toBe("/login?next=%2Fdashboard%3Ftab%3Dguests%23rsvp");
  });

  it("does not redirect when already on /login to prevent infinite reload loops", () => {
    window.location.pathname = "/login";
    window.location.search = "";
    window.location.hash = "";
    window.location.href = "/login";

    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const error = {
      response: {
        status: 401,
        data: { message: "Bad credentials" },
      },
    };

    expect(() => responseInterceptor.rejected(error)).toThrow(ApiError);
    expect(authStorage.clearStoredAuth).toHaveBeenCalled();
    expect(window.location.href).toBe("/login");
  });

  it("does not clear auth or redirect on non-401 error (e.g., 400 or 500)", () => {
    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const error = {
      response: {
        status: 400,
        data: { message: "Validation error" },
      },
    };

    expect(() => responseInterceptor.rejected(error)).toThrow(ApiError);
    expect(authStorage.clearStoredAuth).not.toHaveBeenCalled();
    expect(window.location.href).toBe("");
  });

  it("leaves bootstrap 401 handling to the session store, without redirecting public pages or clearing a newer login", () => {
    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const error = { config: { authBootstrap: true }, response: { status: 401, data: { message: "No cookie" } } };
    expect(() => responseInterceptor.rejected(error)).toThrow();
    expect(authStorage.clearStoredAuth).not.toHaveBeenCalled();
    expect(window.location.href).toBe("");
  });

  it("captures the backend CSRF response header and sends it with cross-origin cookie requests", () => {
    vi.spyOn(authStorage, "isCookieAuthStorage").mockReturnValue(true);
    const csrf = "test-csrf-token-1234567890123456";
    apiClient.interceptors.response.handlers[0].fulfilled({ data: { id: 10 }, headers: { "x-xsrf-token": csrf } });
    const config = apiClient.interceptors.request.handlers[0].fulfilled({ headers: {} });
    expect(config).toMatchObject({ withCredentials: true, withXSRFToken: true, headers: { "X-XSRF-TOKEN": csrf } });
    expect(config.headers.Authorization).toBeUndefined();
  });

  it("preserves bearer authorization without cookie-only CSRF configuration", () => {
    vi.spyOn(authStorage, "isCookieAuthStorage").mockReturnValue(false);
    vi.spyOn(authStorage, "getAccessToken").mockReturnValue("test-bearer");
    const config = apiClient.interceptors.request.handlers[0].fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBe("Bearer test-bearer");
    expect(config.withCredentials).toBeUndefined();
    expect(config.headers["X-XSRF-TOKEN"]).toBeUndefined();
  });

  it("injects correlation and tracing headers for API observability", () => {
    const requestInterceptor = apiClient.interceptors.request.handlers[0];
    const config = requestInterceptor.fulfilled({
      headers: {},
      clientAction: "REGISTER_SUBMIT",
    });

    expect(config.headers["X-Request-Id"]).toBeDefined();
    expect(config.headers["X-Request-Id"]).toMatch(/^[A-Za-z0-9._-]+$/);
    expect(config.headers["X-Client-App"]).toBe("frontend-user");
    expect(config.headers["X-Frontend-Route"]).toBe("/dashboard");
    expect(config.headers["X-Client-Action"]).toBe("REGISTER_SUBMIT");
    expect(config.clientAction).toBeUndefined();
  });

  it("propagates X-Action-Id when running within runWithAction context", async () => {
    const { runWithAction } = await import("./httpClient");
    const requestInterceptor = apiClient.interceptors.request.handlers[0];

    await runWithAction("SAVE_INVITATION", async (actionId) => {
      expect(actionId).toMatch(/^act-/);
      const config = requestInterceptor.fulfilled({ headers: {} });
      expect(config.headers["X-Action-Id"]).toBe(actionId);
      expect(config.headers["X-Client-Action"]).toBe("SAVE_INVITATION");
    });

    // After runWithAction completes, context should be reset
    const afterConfig = requestInterceptor.fulfilled({ headers: {} });
    expect(afterConfig.headers["X-Action-Id"]).toBeUndefined();
  });

  it("dispatches koupreng:api-error window event on client-observed network failure", () => {
    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const eventSpy = vi.fn();
    window.addEventListener("koupreng:api-error", eventSpy);

    const networkError = {
      message: "Network Error",
      code: "ERR_NETWORK",
      config: {
        method: "get",
        url: "/api/v1/invitations",
        headers: {
          "X-Request-Id": "req-client-fail",
          "X-Action-Id": "act-test-fail",
        },
        metadata: { startTime: performance.now() - 50 },
      },
    };

    expect(() => responseInterceptor.rejected(networkError)).toThrow(ApiError);
    expect(eventSpy).toHaveBeenCalledTimes(1);
    const detail = eventSpy.mock.calls[0][0].detail;
    expect(detail.source).toBe("CLIENT_OBSERVED");
    expect(detail.requestId).toBe("req-client-fail");
    expect(detail.actionId).toBe("act-test-fail");
    expect(detail.status).toBe(0);
    expect(detail.outcome).toBe("NETWORK_ERROR");

    window.removeEventListener("koupreng:api-error", eventSpy);
  });

  it("never redirects a guest to /login or clears auth on skipAuth 401 responses", () => {
    window.location.pathname = "/i/dara-sophea";
    window.location.search = "?token=secret-guest-token";
    window.location.href = "/i/dara-sophea?token=secret-guest-token";

    const requestInterceptor = apiClient.interceptors.request.handlers[0];
    const responseInterceptor = apiClient.interceptors.response.handlers[0];
    const config = requestInterceptor.fulfilled({ headers: {}, skipAuth: true });
    expect(config.skipAuth).toBeUndefined();
    expect(config.suppressAuthRedirect).toBe(true);

    const error = {
      config,
      response: {
        status: 401,
        data: { message: "Incorrect password" },
      },
    };

    expect(() => responseInterceptor.rejected(error)).toThrow(ApiError);
    expect(authStorage.clearStoredAuth).not.toHaveBeenCalled();
    expect(window.location.href).toBe("/i/dara-sophea?token=secret-guest-token");
  });

  it("recovers relative API base URLs mangled by MSYS2 Git Bash path conversion", async () => {
    const { resolveApiBaseUrl } = await import("./httpClient");

    expect(resolveApiBaseUrl(undefined)).toBe("/api");
    expect(resolveApiBaseUrl("")).toBe("/api");
    expect(resolveApiBaseUrl("/api")).toBe("/api");
    expect(resolveApiBaseUrl("https://api.example.com/api")).toBe("https://api.example.com/api");
    expect(resolveApiBaseUrl("C:/Program Files/Git/api")).toBe("/api");
    expect(resolveApiBaseUrl("C:\\Program Files\\Git\\api\\v1")).toBe("/api/v1");
    expect(resolveApiBaseUrl("D:/Custom/Location/api")).toBe("/api");
  });
});
