import { describe, expect, it } from "vitest";
import { apiClient, resolveApiBaseUrl } from "./adminHttpClient";

describe("adminHttpClient resolveApiBaseUrl", () => {
  it("normalizes empty, relative, HTTP, and MSYS2-mangled API base URLs", () => {
    expect(resolveApiBaseUrl(undefined)).toBe("/api");
    expect(resolveApiBaseUrl("")).toBe("/api");
    expect(resolveApiBaseUrl("/api")).toBe("/api");
    expect(resolveApiBaseUrl("https://admin-api.example.com/api")).toBe("https://admin-api.example.com/api");
    expect(resolveApiBaseUrl("C:/Program Files/Git/api")).toBe("/api");
    expect(resolveApiBaseUrl("C:\\Program Files\\Git\\api\\v1")).toBe("/api/v1");
    expect(resolveApiBaseUrl("D:/Custom/Location/api")).toBe("/api");
  });

  it("initializes apiClient with a non-drive-letter baseURL", () => {
    expect(apiClient.defaults.baseURL).not.toMatch(/^[A-Za-z]:/);
  });
});
