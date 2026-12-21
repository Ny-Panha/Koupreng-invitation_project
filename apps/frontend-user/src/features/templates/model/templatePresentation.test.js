import { describe, it, expect } from "vitest";
import { templateIdentity, templateUsePath, templatePriceLabel } from "./templateIdentity";
import { localTemplateFor, presentTemplate } from "./templatePresentation";
import { TEMPLATES, KHMER_CELESTIAL_TEMPLATE } from "../data/templatesData";

describe("public template identity and truthful access", () => {
  it("preserves explicit identity through a numeric collision and the login query", () => {
    const template = { id: 2, code: "silk-heritage", slug: "silk-heritage" };
    expect(templateIdentity(template)).toBe("silk-heritage");
    expect(localTemplateFor(template).id).toBe("silk-heritage");
    expect(localTemplateFor({ id: 2, code: "new-custom-design" })).toBeUndefined();
    const login = new URL(templateUsePath("silk-heritage", false), "https://example.test");
    expect(login.pathname).toBe("/login");
    expect(login.searchParams.get("next")).toBe("/app/events/new?template=silk-heritage");
  });
  it("retains premium state without a price and labels local fallback as a demo", () => {
    expect(presentTemplate({ id: 4, code: "silk-heritage", premium: true }, "en")).toMatchObject({ isPremium: true, live: true });
    expect(presentTemplate(TEMPLATES.find(item => item.id === "silk-heritage"), "en", false)).toMatchObject({ name: "Silk Heritage", live: false });
  });
  it("prefers authentic Khmer template name over remote English name in Khmer mode", () => {
    const remoteWithEnglishOnly = {
      id: 9,
      code: "emerald-canva-luxe-wedding",
      name: "Emerald Canva Luxe Wedding",
      description: "English luxury description",
      premium: true
    };
    const presentedKm = presentTemplate(remoteWithEnglishOnly, "km", true);
    expect(presentedKm.name).toContain("សិរីមង្គលត្បូងមរកត");
    expect(presentedKm.name).not.toBe("Emerald Canva Luxe Wedding");
    const presentedEn = presentTemplate(remoteWithEnglishOnly, "en", true);
    expect(presentedEn.name).toContain("Emerald");
  });
  it.each([{}, { price: 0, currency: "USD" }, { price: -1, currency: "USD" }, { price: "bad", currency: "USD" }, { price: 12 }, { price: 12, currency: "invalid" }])("does not invent prices for %j", (template) => {
    expect(templatePriceLabel(template, "en")).toBeNull();
  });
  it("formats USD and KHR separately", () => {
    expect(templatePriceLabel({ price: 12, currency: "USD" }, "en")).toBe("$12.00");
    expect(templatePriceLabel({ price: 48000, currency: "KHR" }, "en")).toContain("KHR");
    expect(templatePriceLabel({ price: 48000, currency: "KHR" }, "en")).not.toContain("$");
  });
  it("displays a server-owned checkout offer without turning Premium plan access into a sale", () => {
    expect(templatePriceLabel({ price: 0, currency: "KHR", checkoutEligible: true, checkoutAmount: 0.01, checkoutCurrency: "USD" }, "en")).toBe("$0.01");
    expect(templatePriceLabel({ premium: true, price: 0, currency: "USD", checkoutEligible: false }, "en")).toBeNull();
  });
});

describe("static demo dates", () => {
  it("uses a valid, consistent flagship calendar date", () => {
    const tpl = KHMER_CELESTIAL_TEMPLATE;
    expect(tpl.targetDate).toBe(tpl.machineEventDate);
    expect(tpl.scheduleDate).toContain(tpl.dateText);
    expect(tpl.dateTextEn).toBe("Sunday, 17 January 2027");
    expect(tpl.dateText).not.toContain("៣២");
  });
  it.each(TEMPLATES)("aligns $id human date with its event date", (tpl) => {
    const date = new Date(`${tpl.targetDate.slice(0, 10)}T12:00:00Z`);
    const locale = tpl.languageMode === "EN" ? "en-GB" : "km-KH";
    const options = (part) => ({
      [part]: part === "day" || part === "year" ? "numeric" : "long",
      timeZone: "UTC",
      ...(tpl.languageMode === "EN" ? {} : { numberingSystem: "khmr" }),
    });
    const formatted = (part) => new Intl.DateTimeFormat(locale, options(part)).format(date);
    expect(tpl.dateText).toContain(formatted("weekday"));
    expect(tpl.dateText).toContain(formatted("day"));
    expect(tpl.dateText).toContain(formatted("month"));
    expect(tpl.dateText).toContain(formatted("year"));
  });
});
