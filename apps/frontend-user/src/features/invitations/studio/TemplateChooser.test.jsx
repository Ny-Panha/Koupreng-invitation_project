import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import TemplateChooser from "./TemplateChooser";

const auth = vi.hoisted(() => ({ id: 'studio-a' }));
vi.mock('@/features/auth/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: auth.id } }) }));

const royal = { id: "614", backendId: 614, code: "royal-garden-cinematic", name: "Royal Garden Cinematic", status: "ACTIVE", category: "TRADITIONAL", premium: true, price: 0, currency: "USD", thumbnailUrl: "/images/marketing/catalog/royal-garden-cinematic-640.webp", supportedEventTypes: ["WEDDING"], supportedLanguages: ["KH", "EN", "BOTH"] };
const show = (props = {}) => render(<MemoryRouter><TemplateChooser templates={[royal]} status="ready" currentId="silk-heritage" english language="EN" onSelect={vi.fn()} onClose={vi.fn()} onRetry={vi.fn()} {...props} /></MemoryRouter>);
afterEach(() => { cleanup(); auth.id = 'studio-a'; localStorage.clear(); });
it("provides distinct preview, selection and confirmation actions with backend Premium labels", () => {
  const onSelect = vi.fn(); show({ onSelect });
  expect(screen.getAllByRole("heading", { name: "Change template" })).toHaveLength(1);
  expect(screen.getByRole("link", { name: /Preview Royal Garden/ })).toHaveAttribute("href", "/templates/royal-garden-cinematic");
  expect(screen.getByText("Premium · Included with Premium access")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Use selected design" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Select", exact: true }));
  expect(onSelect).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Selected", exact: true })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Use selected design" }));
  expect(onSelect).toHaveBeenCalledWith(royal);
});
it("searches by code and filters Khmer tradition without hiding Royal", () => {
  show(); fireEvent.change(screen.getByRole("searchbox"), { target: { value: "garden-cinematic" } });
  fireEvent.click(screen.getByRole("button", { name: "Khmer tradition" }));
  expect(screen.getByRole("heading", { name: "Royal Garden Cinematic" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "absent" } });
  expect(screen.getByText("No designs match your search or category.")).toBeInTheDocument();
});
it("excludes inactive inventory and disables incompatible event and language selections", () => {
  const { rerender } = show({ templates: [{ ...royal, status: "INACTIVE" }] });
  expect(screen.queryByRole("button", { name: "Select", exact: true })).not.toBeInTheDocument();
  rerender(<MemoryRouter><TemplateChooser templates={[royal]} status="ready" english eventType="BIRTHDAY" language="EN" /></MemoryRouter>);
  expect(screen.getByRole("button", { name: "Select", exact: true })).toBeDisabled();
  expect(screen.getByText("Unavailable for this event or language")).toBeInTheDocument();
});
it("shows honest loading and retryable preview-only catalog errors", () => {
  const retry = vi.fn(); const { rerender } = show({ status: "loading" });
  expect(screen.getByText("Loading the invitation collection…")).toBeInTheDocument();
  rerender(<MemoryRouter><TemplateChooser templates={[]} status="error" english onRetry={retry} /></MemoryRouter>);
  expect(screen.getByText(/The catalog is unavailable/)).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Select", exact: true }).every(button => button.disabled)).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Try again" })); expect(retry).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Use selected design" })).toBeDisabled();
});
it("keeps the library open during confirmation and displays a selection failure beside the action", async () => {
  let resolveSelection;
  const onSelect = vi.fn(() => new Promise(resolve => { resolveSelection = resolve; }));
  const onClose = vi.fn();
  show({ onSelect, onClose });
  fireEvent.click(screen.getByRole("button", { name: "Select", exact: true }));
  const confirm = screen.getByRole("button", { name: "Use selected design" });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  fireEvent.click(screen.getByRole("button", { name: /close modal|បិទប្រអប់/i }));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onSelect).toHaveBeenCalledOnce();
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByText("Checking design…")).toBeVisible();
  await act(async () => resolveSelection({ message: "Could not verify template access. Try again." }));
  expect(screen.getByRole("alert")).toHaveTextContent("Could not verify template access");
  expect(confirm).toBeEnabled();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onClose).toHaveBeenCalledOnce();
});
it("reveals active filters when collapsed and keeps favorites scoped to the current account", () => {
  const { rerender } = show();
  fireEvent.click(screen.getByRole("button", { name: /Favorite Royal Garden/ }));
  fireEvent.click(screen.getByRole("button", { name: /^Favorites/ }));
  expect(screen.getByText("1 active")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByRole("searchbox")).toHaveFocus();
  auth.id = 'studio-b';
  rerender(<MemoryRouter><TemplateChooser templates={[royal]} status="ready" english language="EN" /></MemoryRouter>);
  expect(screen.getByRole("button", { name: /Favorite Royal Garden/ })).toHaveAttribute("aria-pressed", "false");
  expect(localStorage.getItem('koupreng.template-favorites.studio-a')).toContain('royal-garden-cinematic');
  expect(localStorage.getItem('koupreng.template-favorites.studio-b')).toBeNull();
});
