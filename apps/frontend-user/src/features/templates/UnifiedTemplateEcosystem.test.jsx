import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TemplateGrid from "./components/TemplateGrid";
import TemplateFirstPageStage from "./components/TemplateFirstPageStage";
import { templateCatalogService } from "./api/templateCatalogApi";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: false }),
}));

vi.mock("@/shared/i18n/useBackendMessages", () => ({
  useBackendMessages: () => ({ lang: "en", text: (key) => key }),
}));

vi.mock("./api/templateCatalogApi", () => ({
  templateCatalogService: {
    list: vi.fn(),
    subscribe: vi.fn(() => () => {}),
    checkVersion: vi.fn(),
  },
}));

describe("Unified Admin-to-User Template Ecosystem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("koupreng.lang", "en");
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("renders newly published featured and standard Creative Studio templates on homepage without hardcoded config", async () => {
    templateCatalogService.list.mockResolvedValue([
      {
        id: 901,
        code: "creative-atelier-02-silk",
        slug: "creative-atelier-02-silk",
        name: "Atelier Silk Ink 02",
        category: "TRADITIONAL",
        status: "ACTIVE",
        featured: true,
        sortOrder: 1,
        premium: false,
        price: 0,
        currency: "USD",
        creativeVersionId: 42,
        creativeVersionNumber: 1,
        thumbnailUrl: "/creative-assets/essential-cover.webp",
      },
      {
        id: 902,
        code: "creative-standard-catalog",
        slug: "creative-standard-catalog",
        name: "Standard Catalog Design",
        category: "MODERN",
        status: "ACTIVE",
        featured: false,
        sortOrder: 2,
        premium: false,
        price: 0,
        currency: "USD",
        creativeVersionId: 43,
        creativeVersionNumber: 1,
        thumbnailUrl: "/creative-assets/essential-cover.webp",
      },
    ]);

    render(
      <MemoryRouter>
        <TemplateGrid featured />
      </MemoryRouter>
    );

    expect(await screen.findByText("Atelier Silk Ink 02")).toBeInTheDocument();
    expect(screen.getByText("Standard Catalog Design")).toBeInTheDocument();
  });

  it("renders newly published Creative Studio thumbnails in TemplateFirstPageStage without showing Preview unavailable", () => {
    render(
      <TemplateFirstPageStage
        lang="en"
        template={{
          id: 901,
          code: "creative-atelier-02-silk",
          name: "Atelier Silk Ink 02",
          status: "ACTIVE",
          creativeVersionId: 42,
          thumbnailUrl: "/creative-assets/essential-cover.webp",
        }}
      />
    );

    expect(screen.queryByText(/Preview unavailable/i)).not.toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("src", "/creative-assets/essential-cover.webp");
  });

  it("shows the existing engagement poster from the local invitations directory", () => {
    render(<TemplateFirstPageStage lang="en" template={{ code: "engagement-elegance", image: "/invitations/engagement-elegance/preview.svg" }} />);
    expect(screen.queryByText(/Preview unavailable/i)).not.toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute("src", "/invitations/engagement-elegance/preview.svg");
  });
});
