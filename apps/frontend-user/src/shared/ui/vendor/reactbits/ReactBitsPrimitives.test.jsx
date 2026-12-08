import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Aurora,
  BlurText,
  Magnet,
  ShinyText,
  SplitText,
  SpotlightCard,
  StarBorder,
  TiltedCard,
} from "../index";

describe("React Bits primitives (Koupreng Silk Atelier)", () => {
  afterEach(cleanup);

  it("preserves Khmer Unicode clusters and exact accessible heading text in SplitText and BlurText", () => {
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    const { container } = render(
      <div>
        <h1>
          <SplitText text={"សំបុត្រអញ្ជើញបែបខ្មែរ\nសម្រាប់ថ្ងៃពិសេស"} trigger="mount" />
        </h1>
        <h2>
          <BlurText text="Your Story. Beautifully Invited." trigger="mount" />
        </h2>
      </div>
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "សំបុត្រអញ្ជើញបែបខ្មែរសម្រាប់ថ្ងៃពិសេស"
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Your Story. Beautifully Invited."
    );
    expect(container.querySelector("style")).toBeNull();
  });

  it("renders SpotlightCard, TiltedCard, Magnet, ShinyText, StarBorder, and Aurora without inline style tags", () => {
    const { container } = render(
      <div style={{ position: "relative" }}>
        <Aurora variant="emerald" />
        <SpotlightCard>
          <ShinyText text="Cambodian Atelier" />
        </SpotlightCard>
        <TiltedCard>
          <StarBorder>
            <Magnet>
              <button type="button">Create invitation</button>
            </Magnet>
          </StarBorder>
        </TiltedCard>
      </div>
    );

    expect(screen.getByRole("button", { name: "Create invitation" })).toBeInTheDocument();
    expect(screen.getByText("Cambodian Atelier")).toBeInTheDocument();
    expect(container.querySelector("style")).toBeNull();
  });
});
