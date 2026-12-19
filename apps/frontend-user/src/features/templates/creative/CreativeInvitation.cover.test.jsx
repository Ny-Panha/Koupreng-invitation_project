import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CreativeInvitation from "./CreativeInvitation";

const botanical = {
  theme: {},
  opening: { enabled: true, style: "botanical-cinematic", titleKm: "សូមគោរពអញ្ជើញ", labelKm: "បើកសំបុត្រអញ្ជើញ" },
  components: [{ id: "garden-cover", type: "ORNATE_COVER", props: { scalloped: true, captionKm: "ជាមួយក្រុមគ្រួសារយើងខ្ញុំ" } }],
};

afterEach(cleanup);

it("renders the Studio cover when the opening sequence is disabled", () => {
  const document = {
    theme: {},
    opening: { enabled: false, title: "A quiet celebration" },
    components: [{ id: "cover", type: "HERO_COVER", props: { text: "Garden reception" } }],
  };
  const { rerender } = render(<CreativeInvitation document={document} editor stage="cover" />);
  expect(screen.getByRole("heading", { name: "A quiet celebration" })).toBeInTheDocument();

  rerender(<CreativeInvitation document={document} stage="cover" />);
  expect(screen.getByRole("heading", { name: "Garden reception" })).toBeInTheDocument();
});

describe("Botanical welcome cover", () => {
  it("shows the named sample guest only in demo mode", () => {
    render(<CreativeInvitation document={botanical} language="km" demo />);
    expect(screen.getByText("លោក សុខ វណ្ណា ព្រមទាំងគ្រួសារ")).toBeInTheDocument();
  });

  it("renders the published cover wording, personalized name, and sole opening action in order", () => {
    const { container } = render(<CreativeInvitation document={botanical} language="km"
      content={{ guestName: "Generic visitor", guest: { guestName: "Botanical Honored Guest" }, musicTrackId: "none" }} />);
    const parts = [...container.querySelector(".ci-botanical-title").children];

    expect(parts.map(part => part.textContent.trim())).toEqual([
      "សិរីសួស្តីអាពាហ៍ពីពាហ៍", "សូមគោរពអញ្ចើញ", "Botanical Honored Guest", "សូមគោរពអញ្ចើញ",
    ]);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(container.querySelector("audio")).toBeNull();
  });

  it("preserves a separately authored cover title and subtitle", () => {
    const customized = { ...botanical, opening: { ...botanical.opening, titleKm: "Custom title", labelKm: "Custom opening" },
      components: [{ ...botanical.components[0], props: { scalloped: true, captionKm: "Custom subtitle" } }],
    };
    render(<CreativeInvitation document={customized} language="km" content={{ musicTrackId: "none" }} />);

    expect(screen.getByRole("heading", { name: "Custom title" })).toBeInTheDocument();
    expect(screen.getByText("Custom subtitle")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Custom opening" })).toBeInTheDocument();
  });

  it("requests the other locale while keeping the verified guest name in the cover", () => {
    const changeLanguage = vi.fn();
    const content = { guest: { guestName: "Botanical Honored Guest" }, musicTrackId: "none" };
    const { rerender } = render(<CreativeInvitation document={botanical} content={content} language="km" onLanguageChange={changeLanguage} />);

    fireEvent.click(screen.getByRole("button", { name: "អានជាភាសាអង់គ្លេស" }));
    expect(changeLanguage).toHaveBeenCalledWith("en");
    rerender(<CreativeInvitation document={botanical} content={content} language="en" onLanguageChange={changeLanguage} />);
    expect(screen.getByRole("button", { name: "Open invitation" })).toBeInTheDocument();
    expect(screen.getByText("Botanical Honored Guest")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Read in Khmer" }));
    expect(changeLanguage).toHaveBeenLastCalledWith("km");
  });
});
