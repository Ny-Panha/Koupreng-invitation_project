import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLanguageStore } from "@/stores/useLanguageStore";
import {
  KbachCornerOrnament,
  CeremonialDivider,
  KouprengCrestMark,
  LotusWatermark,
  CommandPalette,
  LivingSilkBackdrop,
} from "./index";
import EventTimelineSection from "@/features/events/workspace/EventTimelineSection";
import ProfilePhotoEditorModal from "@/features/auth/components/ProfilePhotoEditorModal";

function LocationEcho() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname}</output>;
}

describe("Koupreng V3 UI Primitives & Features", () => {
  beforeEach(() => {
    useLanguageStore.setState({ lang: "en" });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders cultural ornaments decoratively without inline styles", () => {
    const { container } = render(
      <div>
        <KbachCornerOrnament />
        <CeremonialDivider />
        <KouprengCrestMark />
        <LotusWatermark />
        <LivingSilkBackdrop />
      </div>
    );
    expect(container.querySelector("style")).toBeNull();
    const svgs = [...container.querySelectorAll("svg")];
    expect(svgs).toHaveLength(4);
    expect(svgs.every((svg) => svg.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("opens CommandPalette, filters event and workspace destinations, and navigates", () => {
    const onOpenChange = vi.fn();
    render(
      <MemoryRouter initialEntries={["/app/events/42/guests"]}>
        <CommandPalette open={true} onOpenChange={onOpenChange} />
        <LocationEcho />
      </MemoryRouter>
    );

    const dialog = screen.getByRole("dialog", { name: /Quick workspace navigation/i });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "Seating" } });
    const option = screen.getByRole("option", { name: /Seating/i });
    fireEvent.click(option);

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("loc")).toHaveTextContent("/app/events/42/seating");
  });

  it("renders EventTimelineSection schedule rows from real invitation designJson", () => {
    const invitation = {
      id: 55,
      eventDate: "2027-02-14",
      eventTime: "07:30:00",
      rsvpDeadline: "2027-02-01",
      designJson: JSON.stringify({
        programDays: [
          {
            id: "day-1",
            title: "ថ្ងៃមង្គលការ",
            titleEn: "Wedding Day",
            date: "2027-02-14",
            items: [
              { id: "c1", time: "07:30", endTime: "08:30", title: "ពិធីហែជំនូន", titleEn: "Gift Procession", locationEn: "Bride Residence" },
            ],
          },
        ],
      }),
    };

    render(
      <MemoryRouter>
        <EventTimelineSection invitation={invitation} eventId="55" en />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: /Ceremony timeline/i })).toBeInTheDocument();
    expect(screen.getByText(/Wedding Day/)).toBeInTheDocument();
    expect(screen.getByText("07:30 – 08:30")).toBeInTheDocument();
    expect(screen.getByText("Gift Procession")).toBeInTheDocument();
    expect(screen.getByText("Bride Residence")).toBeInTheDocument();
  });

  it("renders ProfilePhotoEditorModal with zoom, rotation, size controls, and Escape close", () => {
    const onClose = vi.fn();
    render(
      <ProfilePhotoEditorModal
        open={true}
        imageSrc="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        en
        onClose={onClose}
      />
    );

    const dialog = screen.getByRole("dialog", { name: /Adjust & resize profile photo/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /Export size/i })).toHaveValue("512");

    const zoomSlider = screen.getByRole("slider", { name: /Zoom photo/i });
    fireEvent.change(zoomSlider, { target: { value: "1.8" } });
    expect(screen.getByText("1.80×")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Rotate right/i }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
