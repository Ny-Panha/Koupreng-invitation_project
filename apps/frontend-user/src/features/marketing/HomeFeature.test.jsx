import { cleanup, render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import Home from "./HomeFeature";
import MarketingShell from "../../layouts/MarketingShell";
import { useLanguageStore } from "../../stores/useLanguageStore";
import { templateService } from "../templates/api/templateService";

vi.mock("../templates/api/templateService", () => ({ templateService: { listPublic: vi.fn() } }));
vi.mock("../subscriptions/subscriptionService", () => ({ default: { publicPackages: vi.fn().mockResolvedValue([]) } }));
vi.mock("../../shared/api/i18nService", () => ({ i18nService: { messages: vi.fn().mockResolvedValue({ messages: {} }) } }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ isAuthenticated: false, logout: vi.fn() }) }));

beforeEach(() => {
  useLanguageStore.setState({ lang: "en" });
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  templateService.listPublic.mockReset().mockResolvedValue([{ id: 2, code: "silk-heritage", name: "Silk Heritage", premium: true, price: null, category: "TRADITIONAL" }]);
});
afterEach(cleanup);
const show = () => render(<MemoryRouter><Routes><Route element={<MarketingShell />}><Route path="/" element={<Home />} /></Route></Routes></MemoryRouter>);

it.each(["en", "km"])("renders one H1, one footer, valid actions and complete %s content", async (lang) => {
  useLanguageStore.setState({ lang });
  const { container } = show();
  await waitFor(() => expect(container.querySelector(".kp-design-card")).toBeInTheDocument());
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(container.querySelectorAll("footer")).toHaveLength(1);
  expect(container.querySelector("style")).toBeNull();
  expect(container.querySelectorAll("details")).toHaveLength(5);
  for (const link of container.querySelectorAll("a")) expect(link.getAttribute("href")).toMatch(/^(\/|#)/);
});
it("keeps one preview frame and reserves interaction for the mobile dialog", async () => {
  show();
  expect(document.querySelector("iframe")).toHaveAttribute("inert");
  const open = screen.getByRole("button", { name: "Try the invitation" });
  expect(open).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(open);
  const dialog = screen.getByRole("dialog", { name: "Explore Khmer Floral Gold" });
  expect(dialog.querySelector("iframe")).toHaveAttribute("src", "/templates/khmer-floral-gold?embed=demo&lang=en");
  expect(document.querySelectorAll("iframe")).toHaveLength(1);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(document.querySelector("iframe")).toHaveAttribute("inert");
  expect(document.querySelectorAll("iframe")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "View the full demo" })).toHaveAttribute("href", "/templates/khmer-floral-gold");
  await waitFor(() => expect(screen.getByText(/Premium · Included with Premium access/)).toBeInTheDocument());
});
it("labels offline fallback as demo and retries the actual service", async () => {
  templateService.listPublic.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([]);
  show();
  await screen.findByText(/These are demo designs/);
  expect(screen.queryByText("Free design")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByText(/There are no designs in the collection yet/);
  expect(templateService.listPublic).toHaveBeenLastCalledWith({ force: true });
});
it("shows a labeled guest fixture, lazy featured images and connected pricing/help destinations", async () => {
  const { container } = show();
  await screen.findByText(/Premium · Included with Premium access/);
  expect(screen.getByText(/names and responses below are sample data/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Pending", exact: true }));
  expect(screen.getByRole("table", { name: "Illustrative guest response data" }).querySelectorAll("tbody tr")).toHaveLength(1);
  for (const image of container.querySelectorAll(".kp-design-card img")) expect(image).toHaveAttribute("loading", "lazy");
  expect(container.querySelector(".kp-pricing-preview .kp-button")).toHaveAttribute("href", "/pricing");
  expect(container.querySelector(".kp-help-preview .kp-button")).toHaveAttribute("href", "/contact");
});

it.each(["en", "km"])("discovers all event categories beyond wedding-only featured templates in %s", async (lang) => {
  useLanguageStore.setState({ lang });
  templateService.listPublic.mockResolvedValue([
    ...["silk-heritage", "khmer-celestial", "royal-garden-cinematic", "khmer-floral-gold", "emerald-canva-luxe-wedding"].map((code, index) => ({
      id: 30 + index, code, name: code, featured: true, supportedEventTypes: ["WEDDING"],
    })),
    { id: 40, code: "engagement-elegance", name: "Engagement Elegance", supportedEventTypes: ["ENGAGEMENT"] },
    { id: 41, code: "birthday-party", name: "Birthday Party", supportedEventTypes: ["BIRTHDAY"] },
    { id: 42, code: "housewarming-golden-residence", name: "Golden Residence", supportedEventTypes: ["HOUSEWARMING"] },
  ]);
  const { container } = show();
  const collection = container.querySelector(".kp-collection");
  const scope = within(collection);
  await waitFor(() => expect(collection.querySelectorAll(".kp-design-card")).toHaveLength(4));
  for (const code of ["silk-heritage", "engagement-elegance", "birthday-party", "housewarming-golden-residence"]) {
    expect(collection.querySelector(`[data-template="${code}"]`)).toBeInTheDocument();
  }
  const group = within(scope.getByRole("group", { name: lang === "en" ? "Event types" : "ប្រភេទកម្មវិធី" }));
  const engagement = group.getByRole("button", { name: lang === "en" ? "Engagement" : "ភ្ជាប់ពាក្យ", exact: true });
  fireEvent.click(engagement);
  expect(engagement).toHaveAttribute("aria-pressed", "true");
  expect(collection.querySelectorAll(".kp-design-card")).toHaveLength(1);
  expect(collection.querySelector('[data-template="engagement-elegance"]')).toBeInTheDocument();
  expect(collection.querySelector(".kp-section-heading a")).toHaveAttribute("href", "/templates?eventType=ENGAGEMENT");
  fireEvent.click(group.getByRole("button", { name: lang === "en" ? "Birthday" : "ខួបកំណើត", exact: true }));
  expect(collection.querySelectorAll(".kp-design-card")).toHaveLength(1);
  expect(collection.querySelector('[data-template="birthday-party"]')).toBeInTheDocument();
  fireEvent.click(group.getByRole("button", { name: lang === "en" ? "All Events" : "គ្រប់កម្មវិធី", exact: true }));
  fireEvent.click(scope.getByRole("button", { name: /Show more designs|បង្ហាញគំរូបន្ថែម/ }));
  expect(collection.querySelectorAll(".kp-design-card")).toHaveLength(8);
  expect(scope.queryByRole("button", { name: /Show more designs|បង្ហាញគំរូបន្ថែម/ })).not.toBeInTheDocument();
  fireEvent.click(engagement);
  fireEvent.click(group.getByRole("button", { name: lang === "en" ? "All Events" : "គ្រប់កម្មវិធី", exact: true }));
  expect(collection.querySelectorAll(".kp-design-card")).toHaveLength(4);
});

it("shows an honest empty category and resets it without labeling unrelated designs as compatible", async () => {
  templateService.listPublic.mockResolvedValue([
    { id: 40, code: "engagement-elegance", name: "Engagement Elegance" },
    { id: 41, code: "uncategorized-design", name: "Uncategorized Design" },
  ]);
  const { container } = show();
  const scope = within(container.querySelector(".kp-collection"));
  await scope.findByText("Uncategorized Design");
  fireEvent.click(scope.getByRole("button", { name: "Birthday", exact: true }));
  expect(scope.getByText("No designs match this selection")).toBeInTheDocument();
  fireEvent.click(scope.getByRole("button", { name: "Clear filters" }));
  expect(scope.getByText("Uncategorized Design")).toBeInTheDocument();
  fireEvent.click(scope.getByRole("button", { name: "Engagement", exact: true }));
  expect(scope.queryByText("Uncategorized Design")).not.toBeInTheDocument();
  expect(scope.getByText("Engagement Elegance")).toBeInTheDocument();
});

it("uses a full-bleed hero band without decorative SVG frames around the phone simulation and switches templates cleanly", async () => {
  const { container } = show();
  expect(container.querySelector(".kp-hero-band > .kp-hero--live")).toBeInTheDocument();
  expect(container.querySelector(".kp-hero-atelier-aura")).toBeNull();
  expect(container.querySelector(".kp-hero-arch-ornament")).toBeNull();
  expect(container.querySelector(".kp-hero-stage-card")).toBeNull();
  expect(container.querySelector(".public-demo-backdrop")).toBeNull();
  expect(container.querySelector(".public-demo-kbach")).toBeNull();

  const silkBtn = screen.getByRole("button", { name: "Silk Heritage" });
  fireEvent.click(silkBtn);
  expect(silkBtn).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("link", { name: "View the full demo" })).toHaveAttribute("href", "/templates/silk-heritage");
  expect(document.querySelectorAll("iframe")).toHaveLength(1);
});
