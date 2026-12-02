import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { AdminLanguageProvider } from "../app/providers/AdminLanguageProvider";

vi.mock("../app/providers/AdminAuthProvider", () => ({
  useAuth: () => ({ user: { fullName: "Sophea", email: "sophea@example.test", role: "ADMIN" }, logout: vi.fn() }),
}));

beforeEach(() => {
  localStorage.setItem("koupreng.admin.lang", "en");
  Object.defineProperty(window, "innerWidth", { value: 390, configurable: true });
});
afterEach(() => { cleanup(); document.body.style.overflow = ""; document.documentElement.classList.remove("dark"); });

function shell() {
  return render(<AdminLanguageProvider><MemoryRouter initialEntries={["/dashboard"]}><Routes><Route element={<AdminLayout />}><Route path="/dashboard" element={<h1>Overview</h1>} /><Route path="/payments" element={<h1>Payment monitoring</h1>} /></Route></Routes></MemoryRouter></AdminLanguageProvider>);
}

describe("admin workspace navigation", () => {
  it("keeps the closed drawer out of the document and exposes every workspace destination", () => {
    shell();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Admin navigation" });
    expect(within(nav).getAllByRole("link")).toHaveLength(12);
    expect(within(nav).getByRole("link", { name: "API monitor" })).toHaveAttribute("href", "/dev/api-monitor");
    for (const link of within(nav).getAllByRole("link")) expect(link).toHaveAccessibleName();
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "false");
  });

  it("focuses the mobile drawer, filters actual pages, unlocks scroll and restores focus on close", () => {
    shell();
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    trigger.focus(); fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Admin navigation" });
    expect(within(dialog).getByRole("button", { name: "Close navigation" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "payments" } });
    expect(within(dialog).getByRole("link", { name: "KHQR payments" })).toHaveAttribute("href", "/payments");
    expect(within(dialog).queryByRole("link", { name: "Users" })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close navigation" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(trigger).toHaveFocus();
    fireEvent.click(trigger);
    expect(within(screen.getByRole("dialog")).getByRole("searchbox")).toHaveValue("");
  });

  it("closes a drawer with Escape even when its search query is not empty", () => {
    shell();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog");
    const input = within(dialog).getByRole("searchbox");
    fireEvent.change(input, { target: { value: "payments" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("reports the real administrator role and dismisses account options with Escape", () => {
    shell();
    const trigger = screen.getByRole("button", { name: "Account options" });
    fireEvent.click(trigger);
    expect(screen.getByText("Administrator")).toBeInTheDocument();
    expect(screen.queryByText("Super Admin")).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("keeps the development monitor out of the production navigation", () => {
    vi.stubEnv("DEV", false);
    try {
      shell();
      expect(screen.queryByRole("link", { name: "API monitor" })).not.toBeInTheDocument();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
