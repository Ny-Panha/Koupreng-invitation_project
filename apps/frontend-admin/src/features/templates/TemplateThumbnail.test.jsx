import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TemplateThumbnail from "./TemplateThumbnail";
import {
  resetPreviewManifestCache,
  resolveThumbnailUrl,
  thumbnailSource,
} from "./templateThumbnailUtils";
import { USER_APP_URL } from "../../shared/config/runtime";

const SAMPLE_MANIFEST = {
  entries: [
    {
      templateIdentity: "angkor-sunrise-3d",
      aliases: ["ANGKOR_SUNRISE_3D"],
      locale: "km",
      files: {
        "390w": "/images/marketing/previews/angkor-sunrise-3d-km-390.webp",
        "780w": "/images/marketing/previews/angkor-sunrise-3d-km-780.webp",
      },
    },
    {
      templateIdentity: "angkor-sunrise-3d",
      aliases: ["ANGKOR_SUNRISE_3D"],
      locale: "en",
      files: {
        "390w": "/images/marketing/previews/angkor-sunrise-3d-en-390.webp",
        "780w": "/images/marketing/previews/angkor-sunrise-3d-en-780.webp",
      },
    },
    {
      templateIdentity: "royal-garden-cinematic",
      aliases: ["ROYAL_GARDEN_CINEMATIC"],
      locale: "km",
      files: {
        "390w": "/images/marketing/previews/royal-garden-cinematic-km-390.webp",
      },
    },
  ],
};

describe("TemplateThumbnail", () => {
  beforeEach(() => {
    resetPreviewManifestCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    resetPreviewManifestCache();
    vi.unstubAllGlobals();
  });

  it("rewrites safe user-hosted relative prefixes to USER_APP_URL", () => {
    expect(resolveThumbnailUrl("/templates/angkor-olive-royale/catalog.webp")).toBe(
      `${USER_APP_URL}/templates/angkor-olive-royale/catalog.webp`
    );
    expect(resolveThumbnailUrl("/images/marketing/previews/royal-garden-cinematic-km-390.webp")).toBe(
      `${USER_APP_URL}/images/marketing/previews/royal-garden-cinematic-km-390.webp`
    );
    expect(resolveThumbnailUrl("/creative-assets/botanical-heritage-mountain-garden.webp")).toBe(
      `${USER_APP_URL}/creative-assets/botanical-heritage-mountain-garden.webp`
    );
    expect(resolveThumbnailUrl("/uploads/custom/cover.png")).toBe(
      `${USER_APP_URL}/uploads/custom/cover.png`
    );
    expect(resolveThumbnailUrl("/invitations/engagement-elegance/preview.svg")).toBe(
      `${USER_APP_URL}/invitations/engagement-elegance/preview.svg`
    );
    expect(resolveThumbnailUrl("/facebook/all/03-card/cover-card.jpg")).toBe(
      `${USER_APP_URL}/facebook/all/03-card/cover-card.jpg`
    );

    expect(resolveThumbnailUrl("/templates/../secret.png")).toBe("");
    expect(resolveThumbnailUrl("/templates\\bad.png")).toBe("");
    expect(resolveThumbnailUrl("//evil.example/a.png")).toBe("");
  });

  it("allows USER_APP_URL origin alongside same-origin and https URLs", () => {
    expect(thumbnailSource(`${USER_APP_URL}/templates/angkor-matcha-silk/cinematic-catalog.webp`)).toBe(
      `${USER_APP_URL}/templates/angkor-matcha-silk/cinematic-catalog.webp`
    );
    expect(thumbnailSource("https://cdn.example.com/poster.webp")).toBe("https://cdn.example.com/poster.webp");
    expect(thumbnailSource("http://evil.example.com/poster.webp")).toBe("");
    expect(thumbnailSource("http://user:pass@localhost:5173/a.webp")).toBe("");
  });

  it("overrides thumbnail with canonical manifest poster (default km 390w) and fetches once per session", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_MANIFEST,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <TemplateThumbnail
        src="/templates/angkor-sunrise-3d/cover-preview.svg"
        alt="Angkor Sunrise 3D"
        category="LUXURY"
        name="Angkor Sunrise 3D"
        templateCode="angkor-sunrise-3d"
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Angkor Sunrise 3D" })).toHaveAttribute(
        "src",
        `${USER_APP_URL}/images/marketing/previews/angkor-sunrise-3d-km-390.webp`
      );
    });

    rerender(
      <TemplateThumbnail
        src="/templates/royal-garden-cinematic/fallback.svg"
        alt="Royal Garden"
        category="LUXURY"
        name="Royal Garden"
        slug="ROYAL_GARDEN_CINEMATIC"
        lang="en"
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Royal Garden" })).toHaveAttribute(
        "src",
        `${USER_APP_URL}/images/marketing/previews/royal-garden-cinematic-km-390.webp`
      );
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${USER_APP_URL}/images/marketing/previews/manifest.json`,
      expect.any(Object)
    );
  });

  it("falls back silently to rewritten thumbnailUrl when manifest fetch fails or returns 404", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline"))
    );

    render(
      <TemplateThumbnail
        src="/templates/angkor-olive-royale/catalog.webp"
        alt="Angkor Olive Royale"
        category="LUXURY"
        name="Angkor Olive Royale"
        templateCode="angkor-olive-royale"
      />
    );

    const img = screen.getByRole("img", { name: "Angkor Olive Royale" });
    expect(img).toHaveAttribute(
      "src",
      `${USER_APP_URL}/templates/angkor-olive-royale/catalog.webp`
    );
  });

  it("falls back from broken manifest poster to direct src, then to category swatch", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => SAMPLE_MANIFEST,
      })
    );

    render(
      <TemplateThumbnail
        src="/templates/angkor-sunrise-3d/cover-preview.svg"
        alt="Angkor Sunrise 3D"
        category="LUXURY"
        name="Angkor Sunrise 3D"
        templateCode="angkor-sunrise-3d"
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("img", { name: "Angkor Sunrise 3D" })).toHaveAttribute(
        "src",
        `${USER_APP_URL}/images/marketing/previews/angkor-sunrise-3d-km-390.webp`
      );
    });

    fireEvent.error(screen.getByRole("img", { name: "Angkor Sunrise 3D" }));
    expect(screen.getByRole("img", { name: "Angkor Sunrise 3D" })).toHaveAttribute(
      "src",
      `${USER_APP_URL}/templates/angkor-sunrise-3d/cover-preview.svg`
    );

    fireEvent.error(screen.getByRole("img", { name: "Angkor Sunrise 3D" }));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Imperial Gold")).toBeInTheDocument();
    expect(screen.getByText("AN")).toBeInTheDocument();
  });

  it("resets failed state synchronously when src changes and renders swatch if new src fails", () => {
    const { rerender } = render(
      <TemplateThumbnail
        src="/templates/first/catalog.webp"
        alt="First Cover"
        category="LUXURY"
        name="Angkor Olive Royale"
      />
    );

    fireEvent.error(screen.getByRole("img", { name: "First Cover" }));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("Imperial Gold")).toBeInTheDocument();

    rerender(
      <TemplateThumbnail
        src="/templates/second/catalog.webp"
        alt="Second Cover"
        category="LUXURY"
        name="Angkor Olive Royale"
      />
    );

    expect(screen.getByRole("img", { name: "Second Cover" })).toHaveAttribute(
      "src",
      `${USER_APP_URL}/templates/second/catalog.webp`
    );
  });
});
