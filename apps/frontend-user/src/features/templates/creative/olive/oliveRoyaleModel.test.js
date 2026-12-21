// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveTemplateRenderer } from "../../registry/templateRegistry";
import { readCreativeDocument } from "../creativeDocument";
import { OLIVE_CODE, isOlivePresentation, oliveDemo, oliveMonogram, oliveQuality, orderOliveSections } from "./oliveRoyaleModel";

const starter = JSON.parse(readFileSync(new URL("../../../../../../frontend-admin/src/features/templates/creative/angkorOliveRoyale.json", import.meta.url), "utf8"));
const migration = readFileSync(new URL("../../../../../../backend/src/main/resources/db/migration/V80__register_angkor_olive_royale.sql", import.meta.url), "utf8");

describe("Angkor Olive Royale creative contract", () => {
  it("resolves the same document in the admin starter and the immutable catalog version", () => {
    const saved = migration.match(/SET @angkor_olive_document = '(.*)';/u)?.[1].replaceAll("''", "'");
    expect(readCreativeDocument(saved)).toEqual(starter);
    const renderer = resolveTemplateRenderer({ code: OLIVE_CODE, creativeVersionId: 23, creativeDocument: saved });
    expect(renderer.available).toBe(true);
    expect(isOlivePresentation(renderer.creative)).toBe(true);
    expect(renderer.creative.components[0].props.textKm).toBe("សិរីសួស្តី");
  });

  it("preserves a configured monogram and takes full Khmer graphemes for the default", () => {
    expect(oliveMonogram({ groomName: "ស្រី វណ្ណា", brideName: "សុភា" }, false)).toBe("ស្រី · សុ");
    expect(oliveMonogram({ ...oliveDemo(true), coupleMonogram: { enabled: true, text: "D + S" } }, true)).toBe("D + S");
    expect(oliveMonogram({}, true)).toBe("");
  });

  it("reorders requested sections without moving the portrait or the mandatory closing", () => {
    const ordered = orderOliveSections(starter.components, ["schedule", "saveTheDate", "closing"]);
    expect(ordered[0].id).toBe("olive-hero");
    expect(ordered[1].id).toBe("olive-program");
    expect(ordered.at(-1).type).toBe("CLOSING");
    expect(new Set(ordered)).toEqual(new Set(starter.components));
  });

  it("selects a conservative tier for data saver, constrained hardware and reduced motion", () => {
    expect(oliveQuality({ reducedMotion: true, memory: 16, cores: 10 })).toBe("static");
    expect(oliveQuality({ saveData: true, memory: 16, cores: 10 })).toBe("low");
    expect(oliveQuality({ memory: 2 })).toBe("low");
    expect(oliveQuality({})).toBe("balanced");
    expect(oliveQuality({ memory: 8, cores: 12 })).toBe("high");
  });
});
