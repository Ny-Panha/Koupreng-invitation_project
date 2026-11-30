import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import LaVieLayout from "./LaVieLayout";
import RSVP from "./components/RSVP";

afterEach(cleanup);

describe("La Vie birthday preview", () => {
  it("loads the personalized envelope before showing the invitation", async () => {
    history.replaceState({}, "", "/templates/birthday/la-vie?guest=Nha");
    try {
      render(<MemoryRouter><LaVieLayout /></MemoryRouter>);
      expect(screen.getByRole("status")).toBeTruthy();
      expect(await screen.findByText("Nha", {}, { timeout: 3000 })).toBeTruthy();
      expect(screen.queryByRole("timer")).toBeNull();
    } finally {
      history.replaceState({}, "", "/");
    }
  });

  it("opens the photographic save-the-date before the party and keeps RSVP before the schedule", async () => {
    render(<MemoryRouter><LaVieLayout /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "ចុចបើកសំបុត្រអញ្ជើញ" }, { timeout: 3000 }));
    expect(document.querySelector(".lv-cover").dataset.stage).toBe("glow");
    expect(await screen.findByRole("heading", { name: /Save the Date/i }, { timeout: 4200 })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "BIRTHDAY PARTY" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "បន្ត" }));
    expect(await screen.findByRole("heading", { name: "BIRTHDAY PARTY" })).toBeTruthy();
    expect([...document.querySelectorAll(".lv-main > section")].map(el => el.id)).toEqual([
      "lv-hero", "lv-calendar", "lv-dresscode", "lv-rsvp", "lv-schedule", "lv-gallery", "lv-gift", "lv-wishes",
    ]);
  });

  it("validates the guest name and confirms a preview response", async () => {
    render(<RSVP copy={(_, en) => en} />);
    fireEvent.click(screen.getByText("Respond"));
    const name = screen.getByLabelText(/Your name/);
    fireEvent.change(name, { target: { value: "  " } });
    fireEvent.submit(name.form);
    expect(screen.getByRole("alert").textContent).toContain("Please enter your name");
    fireEvent.change(name, { target: { value: "Nha" } });
    fireEvent.click(screen.getByRole("button", { name: "Increase guests" }));
    fireEvent.submit(name.form);
    expect(screen.getByText("Confirming…")).toBeTruthy();
    expect((await screen.findByRole("status")).textContent).toContain("Nha (2 guests)");
  });
});
