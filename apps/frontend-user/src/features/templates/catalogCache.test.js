import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/shared/api/httpClient";
import { templateCatalogService } from "./api/templateCatalogApi";
import { templateService } from "./api/templateService";
vi.mock("@/shared/api/httpClient", () => ({ api: { get: vi.fn() } }));
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });
beforeEach(async () => { vi.clearAllMocks(); vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-10-02T00:00:00Z")); });
describe("PERF-002 public catalog cache", () => {
  it("includes ACTIVE Premium Royal and rejects unpublished and unallocated inventory", async () => {
    const royal = { id: 614, code: "royal-garden-cinematic", status: "ACTIVE", premium: true, price: 0, currency: "USD" };
    api.get.mockResolvedValue({ data: [royal, { ...royal, id: 615, status: "INACTIVE" }, { ...royal, id: "royal-garden-cinematic" }] });
    expect(await templateCatalogService.list({ force: true })).toEqual([{ ...royal, isPremium: true }]);
  });
  it("deduplicates concurrent callers across public services", async () => {
    api.get.mockResolvedValue({ data: [{ id: 1, price: 0 }] });
    const [a, b] = await Promise.all([templateCatalogService.list({ force: true }), templateService.listPublic()]);
    expect(a).toEqual(b); expect(api.get).toHaveBeenCalledOnce();
  });
  it("refreshes after TTL and isolates translation languages", async () => {
    api.get.mockResolvedValue({ data: [{ id: 1 }] });
    await templateCatalogService.list({ force: true }); await templateCatalogService.list(); expect(api.get).toHaveBeenCalledOnce();
    localStorage.setItem("koupreng.lang", "en"); await templateCatalogService.list(); expect(api.get).toHaveBeenCalledTimes(2);
    vi.setSystemTime(new Date("2026-10-02T00:01:00Z")); await templateCatalogService.list(); expect(api.get).toHaveBeenCalledTimes(3);
  });
  it("does not cache failures or entitlement checks", async () => {
    api.get.mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue({ data: [] });
    await expect(templateCatalogService.list({ force: true })).rejects.toThrow("Unavailable");
    await templateCatalogService.list(); expect(api.get).toHaveBeenCalledTimes(2);
  });
  it("rejects an HTML/malformed response instead of treating it as live empty inventory", async () => {
    api.get.mockResolvedValueOnce("<!doctype html><html></html>").mockResolvedValueOnce({ data: [] });
    await expect(templateCatalogService.list({ force: true })).rejects.toThrow("Invalid template catalog response");
    await expect(templateCatalogService.list()).resolves.toEqual([]);
    expect(api.get).toHaveBeenCalledTimes(2);
  });
  it("supports paginated browse and notifies subscribers when catalog version changes", async () => {
    const listener = vi.fn();
    const unsubscribe = templateCatalogService.subscribe(listener);
    api.get
      .mockResolvedValueOnce({
        data: {
          items: [{ id: 88, code: "creative-silk-atelier", status: "ACTIVE", featured: true, price: 0 }],
          total: 1,
          page: 0,
          size: 12,
          totalPages: 1,
          catalogVersion: 4,
        },
      })
      .mockResolvedValueOnce({ data: { version: 5 } });

    const page = await templateCatalogService.browse({ featured: true });
    expect(page.catalogVersion).toBe(4);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].featured).toBe(true);

    const changed = await templateCatalogService.checkVersion();
    expect(changed).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    templateCatalogService.invalidate();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
  it("persists localStorage snapshot for instant stale-while-revalidate peek and clears on invalidate", async () => {
    const sample = { id: 901, code: "khmer-floral-gold", status: "ACTIVE", price: 0, currency: "USD" };
    api.get.mockResolvedValueOnce({ data: [sample] });
    await templateCatalogService.list({ force: true });
    expect(templateCatalogService.peek("km")).toEqual([{ ...sample, premium: false, isPremium: false }]);

    // Survives in-memory TTL expiry via localStorage snapshot
    vi.setSystemTime(new Date("2026-10-02T01:00:00Z"));
    expect(templateCatalogService.peek("km")).toEqual([{ ...sample, premium: false, isPremium: false }]);

    // Cleared when invalidated
    templateCatalogService.invalidate();
    expect(templateCatalogService.peek("km")).toBeNull();
  });
});
