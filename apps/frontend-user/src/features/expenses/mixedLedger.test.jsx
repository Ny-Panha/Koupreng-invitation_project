import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ExpenseSummaryCards } from "./components/ExpenseSummaryCards";
import GiftStatsCards from "../gifts/components/GiftStatsCards";
afterEach(cleanup);
describe("BE-003 active mixed ledgers", () => {
  it("shows currency-specific expense budget, spent and remaining amounts", () => {
    const expenses=[{id:1,budget:10,amount:8,currency:'USD'},{id:2,budget:40000,amount:30000,currency:'KHR'}];
    const { container,rerender } = render(<ExpenseSummaryCards expenses={expenses} currency="USD" />);
    expect(container.textContent).toContain("$8.00");
    expect(container.textContent).toContain("$2.00");
    expect(container.textContent).not.toContain("30,000");
    rerender(<ExpenseSummaryCards expenses={expenses} currency="KHR" />);
    expect(container.textContent).toMatch(/30,000/);
    expect(container.textContent).toMatch(/10,000/);
    expect(container.textContent).not.toContain("$30,008");
  });
  it("shows gifts separately and does not combine currencies into dollars", () => {
    render(<GiftStatsCards gifts={[{ amount: 10, currency: "USD" }, { amount: 40000, currency: "KHR" }]} />);
    expect(screen.getAllByText(/USD 10/).length).toBeGreaterThan(0); expect(screen.getAllByText(/KHR 40,000/).length).toBeGreaterThan(0);
    expect(screen.queryByText("$40,010")).not.toBeInTheDocument();
  });
});
