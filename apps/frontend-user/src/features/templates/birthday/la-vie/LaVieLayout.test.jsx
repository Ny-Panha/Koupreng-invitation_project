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

  it("validates the guest name and confirms a preview response", async () => {
    render(<RSVP copy={(_, en) => en} />);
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
