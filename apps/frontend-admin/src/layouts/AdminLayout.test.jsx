import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { AdminLanguageProvider } from "../app/providers/AdminLanguageProvider";

vi.mock("../app/providers/AdminAuthProvider", () => ({
  useAuth: () => ({ user: { fullName: "Sophea", email: "sophea@example.test", role: "ADMIN" }, logout: vi.fn() }),
}));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("koupreng.admin.lang", "en");
  Object.defineProperty(window, "innerWidth", { value: 390, configurable: true });
});
afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
  document.documentElement.classList.remove("dark");
});

function shell(initialEntry = "/dashboard") {
  return render(
    <AdminLanguageProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<h1>Overview</h1>} />
            <Route path="/payments" element={<h1>Payment monitoring</h1>} />
            <Route path="/reports" element={<h1>Reports</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AdminLanguageProvider>
  );
}

describe("admin sidebar-first workspace navigation", () => {
  it("removes the persistent global top bar and exposes every workspace destination in the sidebar", () => {
    const { container } = shell();
    expect(container.querySelector(".admin-header")).toBeNull();
    expect(container.querySelector(".admin-workspace-dock")).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Admin navigation" });
    expect(within(nav).getAllByRole("link")).toHaveLength(12);
    expect(within(nav).getByRole("button", { name: "Reports & Analytics" })).toHaveAttribute("aria-expanded", "false");
    expect(within(nav).getByRole("link", { name: "API Monitor" })).toHaveAttribute("href", "/dev/api-monitor");
    for (const link of within(nav).getAllByRole("link")) expect(link).toHaveAccessibleName();
    expect(screen.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "false");
  });

  it("persists desktop sidebar collapse state and exposes theme, density, and command search inside sidebar", () => {
    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true });
    shell();
    const collapseBtn = screen.getByRole("button", { name: "Compact navigation" });
    expect(collapseBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(collapseBtn);
    expect(localStorage.getItem("koupreng.admin.sidebarCollapsed")).toBe("true");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-pressed", "true");

    const themeBtn = screen.getByRole("button", { name: "Use dark theme" });
    fireEvent.click(themeBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("shows nested report sub-links in the expanded sidebar when on /reports", () => {
    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true });
    shell("/reports?report=payments");
    const subNav = screen.getByRole("list", { name: "Report families" });
    expect(within(subNav).getAllByRole("link")).toHaveLength(10);
    expect(within(subNav).getByRole("link", { name: "Finance Ledger" })).toHaveAttribute("aria-current", "page");
    expect(within(subNav).getAllByRole("link").filter((link) => link.hasAttribute("aria-current"))).toHaveLength(1);
    const toggle = screen.getByRole("button", { name: "Reports & Analytics" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Report families" })).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(screen.getByRole("list", { name: "Report families" })).toBeVisible();
  });

  it("opens the report dropdown from another page and expands a compact sidebar", () => {
    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true });
    shell();
    fireEvent.click(screen.getByRole("button", { name: "Compact navigation" }));
    const toggle = screen.getByRole("button", { name: "Reports & Analytics" });
    fireEvent.click(toggle);
    expect(localStorage.getItem("koupreng.admin.sidebarCollapsed")).toBe("false");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("list", { name: "Report families" })).toBeVisible();
  });

  it("preserves the date range and clears report-specific filters only when switching reports", () => {
    shell("/reports?report=payments&from=2026-11-20&to=2026-12-20&preset=last30&currency=KHR&page=2");
    const list = within(screen.getByRole("list", { name: "Report families" }));
    expect(list.getByRole("link", { name: "Finance Ledger" })).toHaveAttribute("href", "/reports?report=payments&from=2026-11-20&to=2026-12-20&preset=last30&currency=KHR&page=2");
    expect(list.getByRole("link", { name: "KPI Dictionary" })).toHaveAttribute("href", "/reports?report=dictionary&from=2026-11-20&to=2026-12-20&preset=last30");
  });

  it("selects a report in the mobile dropdown and closes the navigation drawer", () => {
    shell("/reports?report=executive");
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = within(screen.getByRole("dialog", { name: "Admin navigation" }));
    fireEvent.click(dialog.getByRole("link", { name: "System & Audit" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("focuses the mobile drawer, filters actual pages, unlocks scroll and restores focus on close", () => {
    shell();
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Admin navigation" });
    expect(within(dialog).getByRole("button", { name: "Close navigation" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "payments" } });
    expect(within(dialog).getByRole("link", { name: "Payments" })).toHaveAttribute("href", "/payments");
    expect(within(dialog).queryByRole("link", { name: "Customers" })).not.toBeInTheDocument();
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
    const trigger = screen.getByRole("button", { name: /Sophea/ });
    fireEvent.click(trigger);
    const menu = document.getElementById("admin-account-options");
    expect(within(menu).getByText("Administrator")).toBeInTheDocument();
    expect(screen.queryByText("Super Admin")).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("keeps the development monitor out of the production navigation", () => {
    vi.stubEnv("DEV", false);
    try {
      shell();
      expect(screen.queryByRole("link", { name: "API Monitor" })).not.toBeInTheDocument();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
