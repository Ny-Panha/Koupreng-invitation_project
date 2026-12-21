import { resolve } from "node:path";
import process from "node:process";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fixtureToken } from "./support/fixtureToken";
import { installIdentityFixtures } from "./support/templateIdentityFixtures";

const merchant = "QA merchant";
const bankUrl = "https://link.payway.com.kh/QA-FIXTURE";
const provider = "ABA_WEB_CHECKOUT";
const capabilities = [{ provider, enabled: true, mode: "HOSTED_HANDOFF", merchantName: merchant, currency: "USD",
  checkoutUrlConfigured: true, dynamicQr: false, statusVerification: false, automaticSettlement: false, requiresPayerDetails: true }];
const template = { id: 4, code: "khmer-celestial", name: "Khmer Celestial", status: "ACTIVE", checkoutEligible: true,
  checkoutAmount: "15.00", checkoutCurrency: "USD", thumbnailUrl: "/invitations/khmer-celestial/burgundy-bokeh-poster.webp" };
const plan = { id: 2, code: "PRO", packageName: "Pro", price: 20, currency: "USD", durationDays: 365, billingInterval: "YEARLY", purchasable: true };
const expiresAt = () => new Date(Date.now() + 20 * 60 * 1000).toISOString();
const reply = (route, data) => route.fulfill({ json: { data } });

async function capture(page, file, fullPage = true) {
  if (!process.env.KOUPRENG_PAY_BROWSER_EVIDENCE) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(process.env.KOUPRENG_PAY_BROWSER_EVIDENCE, file), animations: "disabled", fullPage });
}

async function hostedAudit(page, component, width) {
  await expect(component).toBeVisible();
  expect(await component.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  const result = await new AxeBuilder({ page }).include(await component.getAttribute("class").then(classes => "." + classes.split(" ")[0]))
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(result.violations, `Automated accessibility results at ${width}px`).toEqual([]);
}

test("template checkout retries with the same key and waits for server verification", async ({ page }) => {
  await installIdentityFixtures(page, { catalog: [template], lang: "en" });
  await page.addInitScript(() => localStorage.setItem("koupreng.colorMode", "light"));
  await page.route("https://link.payway.com.kh/**", route => route.abort());
  await page.route("**/api/v1/payments/capabilities", route => reply(route, capabilities));
  const order = { orderCode: "KPR-PAY-QA", templateId: template.id, templateName: template.name, provider,
    amount: "15.00", currency: "USD", merchantName: merchant, expiresAt: expiresAt(), checkoutUrl: bankUrl, status: "PENDING" };
  const attempts = [];
  await page.route("**/api/v1/payments/checkout", route => {
    attempts.push({ key: route.request().headers()["idempotency-key"], data: route.request().postDataJSON() });
    if (attempts.length === 1) return route.fulfill({ status: 503, json: { message: "Checkout response temporarily unavailable" } });
    return reply(route, { ...order, paymentId: order.orderCode, purpose: "TEMPLATE", productName: template.name,
      checkout: { checkoutUrl: bankUrl, expiresAt: order.expiresAt } });
  });
  await page.route(`**/api/v1/template-payments/${order.orderCode}`, route => reply(route, order));
  await page.route(`**/api/v1/template-payments/${order.orderCode}/claim`, route => {
    order.status = "PAID_PENDING_REVIEW";
    return reply(route, { orderCode: order.orderCode, status: order.status });
  });
  await page.route(`**/api/v1/me/payments/${order.orderCode}/receipt`, route => reply(route, {
    ...order, status: "PAID", receiptNumber: "RCPT-QA", itemName: order.templateName, paidAt: "2026-12-10T00:00:00Z",
  }));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/templates/khmer-celestial/checkout");
  await expect(page.getByText(/Continue on ABA PayWay/)).toBeVisible();
  await page.getByLabel("Full ABA account name").fill("QA payer");
  await page.getByLabel("Last 3 digits of the ABA account").fill("247");
  const create = page.getByRole("button", { name: "Create payment order" });
  await create.click();
  await expect(page.getByRole("alert")).toContainText("Checkout response temporarily unavailable");
  await create.click();
  const hosted = page.locator(".kp-hosted");
  await expect(hosted.getByRole("link", { name: /Open ABA PayWay/ })).toHaveAttribute("href", bankUrl);
  await expect(hosted.getByText(merchant)).toBeVisible();
  await expect(hosted.getByText("$15.00")).toBeVisible();
  await expect(page.locator(".payment-qr-box-lux")).toHaveCount(0);
  expect(attempts[0].key).toMatch(/^[a-f\d-]{36}$/);
  expect(attempts).toEqual([attempts[0], attempts[0]]);
  expect(attempts[0].data).toEqual({ purpose: "TEMPLATE", productId: template.id, payerName: "QA payer", payerAccountLast3: "247" });
  await expect(hosted.getByRole("link", { name: "View receipt" })).toHaveCount(0);
  await hostedAudit(page, hosted, 1440);
  await capture(page, "template-hosted-en-desktop.png");

  await page.reload();
  await expect(hosted.getByRole("timer")).toBeVisible();
  await hosted.getByRole("button", { name: "Request payment review" }).click();
  await expect(hosted).toHaveAttribute("data-stage", "review");
  await expect(hosted.getByRole("link", { name: /Open ABA PayWay|View receipt|Use template/ })).toHaveCount(0);
  order.status = "PAID";
  await hosted.getByRole("button", { name: "Check order status" }).click();
  await expect(hosted.getByRole("link", { name: "Use template" })).toBeVisible();
  await hosted.getByRole("link", { name: "View receipt" }).click();
  await expect(page.getByRole("heading", { name: "RCPT-QA" })).toBeVisible();
});

test("subscription hosted checkout resumes on refresh and shows expired recovery in Khmer", async ({ page }) => {
  await installIdentityFixtures(page, { lang: "km" });
  await page.addInitScript(() => localStorage.setItem("koupreng.colorMode", "dark"));
  await page.route("https://link.payway.com.kh/**", route => route.abort());
  await page.route("**/api/v1/payments/capabilities", route => reply(route, capabilities));
  const order = { orderCode: "SUB-PAY-QA", packagePlan: plan, provider, amount: "20.00", currency: "USD", merchantName: merchant,
    expiresAt: expiresAt(), paymentUrl: bankUrl, status: "PENDING_PAYMENT", paymentStatus: "PENDING", active: false };
  let created = false;
  await page.route("**/api/v1/packages", route => reply(route, [plan]));
  await page.route("**/api/v1/me/subscriptions", route => reply(route, created ? [order] : []));
  await page.route("**/api/v1/me/entitlements", route => reply(route, { packagePlan: { id: 1, code: "FREE", packageName: "Free" }, quotas: {} }));
  await page.route(`**/api/v1/me/subscriptions/orders/${order.orderCode}`, route => reply(route, order));
  await page.route("**/api/v1/payments/checkout", route => {
    expect(route.request().postDataJSON()).toEqual({ purpose: "SUBSCRIPTION", productId: plan.id, payerName: "QA payer", payerAccountLast3: "247" });
    created = true;
    return reply(route, { paymentId: order.orderCode, orderCode: order.orderCode, provider, purpose: "SUBSCRIPTION",
      productName: plan.packageName, amount: order.amount, currency: order.currency, status: "PENDING",
      checkout: { checkoutUrl: bankUrl, expiresAt: order.expiresAt } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app/packages");
  await page.locator(".pkg-card button").click();
  await page.locator("#payerNameInput").fill("QA payer");
  await page.locator("#payerLast3Input").fill("247");
  await page.locator("button[form=package-checkout-form]").click();
  await expect(page).toHaveURL(/order=SUB-PAY-QA$/);
  const hosted = page.locator(".kp-hosted");
  await expect(hosted).toHaveAttribute("lang", "km");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(hosted.getByRole("link", { name: /បើក ABA PayWay/ })).toHaveAttribute("href", bankUrl);
  await hostedAudit(page, hosted, 390);
  await capture(page, "subscription-hosted-km-mobile-dark.png", false);
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 840 });
    await hostedAudit(page, hosted, width);
  }
  await page.reload();
  await expect(hosted.getByRole("timer")).toBeVisible();
  await page.context().setOffline(true);
  await expect(hosted.getByRole("alert")).toBeVisible();
  await expect(hosted.getByRole("button", { name: "ពិនិត្យស្ថានភាព" })).toBeDisabled();
  await page.context().setOffline(false);
  await expect(hosted.getByRole("alert")).toHaveCount(0);
  order.status = "EXPIRED";
  order.paymentStatus = "EXPIRED";
  await hosted.getByRole("button", { name: "ពិនិត្យស្ថានភាព" }).click();
  await expect(hosted).toHaveAttribute("data-stage", "expired");
  await expect(hosted.getByRole("link", { name: /បើក ABA PayWay/ })).toHaveCount(0);
  await expect(hosted.getByRole("link", { name: "ជំនួយការទូទាត់" })).toBeVisible();
});

test("closing a hosted checkout requires explicit local confirmation", async ({ page }) => {
  await installIdentityFixtures(page, { catalog: [template], lang: "en" });
  await page.route("https://link.payway.com.kh/**", route => route.abort());
  const code = "EVT261212001";
  const paymentNote = `KPR-${code}-${"A".repeat(32)}`;
  const order = { orderCode: code, templateId: template.id, templateName: template.name, provider,
    amount: "15.00", currency: "USD", merchantName: merchant, expiresAt: expiresAt(), checkoutUrl: bankUrl,
    paymentNote, status: "PENDING" };
  let closures = 0;
  await page.route(`**/api/v1/template-payments/${code}`, route => reply(route, order));
  await page.route(`**/api/v1/payments/${code}/cancel`, route => {
    closures += 1;
    order.status = "CANCELLED";
    return reply(route, { paymentId: code, orderCode: code, status: order.status });
  });
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto(`/payments/${code}/status`);
  const hosted = page.locator(".kp-hosted");
  await expect(hosted.getByRole("link", { name: /Open ABA PayWay/ })).toBeVisible();
  await expect(hosted.getByText(paymentNote)).toBeVisible();
  await expect(hosted.getByText(/ABA’s Remark field/)).toBeVisible();
  await expect(hosted.getByRole("button", { name: "Request payment review" })).toHaveCount(0);
  await hostedAudit(page, hosted, 320);
  await hosted.getByText("Close checkout", { exact: true }).click();
  await expect(hosted.getByText(/ABA controls bank transfers/)).toBeVisible();
  expect(closures).toBe(0);
  await hosted.getByRole("button", { name: "Confirm local closure" }).click();
  await expect(hosted).toHaveAttribute("data-stage", "cancelled");
  await expect(hosted.getByRole("link", { name: /Open ABA PayWay|View receipt/ })).toHaveCount(0);
  expect(closures).toBe(1);
});

test("an expired checkout can look up ABA evidence without claiming payment", async ({ page }) => {
  await installIdentityFixtures(page, { catalog: [template], lang: "en" });
  const orderCode = "EVT261212002";
  const order = { orderCode, templateId: template.id, templateName: template.name, provider,
    amount: "15.00", currency: "USD", merchantName: merchant, expiresAt: new Date(0).toISOString(), status: "EXPIRED" };
  let submitted = false;
  let received = false;
  await page.route("https://link.payway.com.kh/**", route => route.abort());
  await page.route(`**/api/v1/template-payments/${orderCode}`, route => reply(route, order));
  await page.route(`**/api/v1/payments/${orderCode}/recovery`, route => {
    if (route.request().method() === "POST") {
      expect(route.request().postDataJSON()).toEqual({ transactionId: "990000000002", approvalCode: "648921" });
      submitted = true;
      return reply(route, "WAITING_FOR_EVIDENCE");
    }
    return reply(route, received ? "EVIDENCE_RECEIVED" : submitted ? "WAITING_FOR_EVIDENCE" : "READY");
  });
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/payments/${orderCode}/status`);
  const hosted = page.locator(".kp-hosted");
  await hosted.getByText("Find my ABA payment").click();
  await hosted.getByLabel("Transaction ID").fill("990000000002");
  await hosted.getByLabel("Approval code (APV)").fill("648921");
  await hosted.getByRole("button", { name: "Look up payment" }).click();
  await expect(hosted.getByText(/Waiting for a matching ABA alert/)).toBeVisible();
  received = true;
  await page.clock.fastForward(13000);
  await expect(hosted.getByText(/We found a matching ABA alert/)).toBeVisible();
  await expect(hosted.getByRole("link", { name: "View receipt" })).toHaveCount(0);
  await hostedAudit(page, hosted, 390);
  await capture(page, "v2-expired-payment-recovery-en-mobile.png");
});

test("admin sees configured provider capabilities and distinct currencies", async ({ page }) => {
  await page.addInitScript(token => {
    localStorage.setItem("koupreng.admin.auth", JSON.stringify({ accessToken: token, user: { id: 1, fullName: "QA Admin", role: "ADMIN" } }));
    localStorage.setItem("koupreng.admin.lang", "en");
    localStorage.setItem("koupreng.lang", "en");
  }, fixtureToken);
  await page.route("**/api/**", route => reply(route, {}));
  await page.route("**/api/v1/admin/payments", route => reply(route, [
    { orderCode: "KPR-PAY-QA", itemType: "TEMPLATE", templateName: template.name, amount: "15.00", currency: "USD", status: "PAID", provider, createdAt: "2026-12-10T00:00:00Z" },
    { orderCode: "SUB-PAY-QA", itemType: "SUBSCRIPTION", packageName: plan.packageName, amount: "48000", currency: "KHR", status: "PAID", provider: "ABA_PAYWAY_STATIC_TELEGRAM", createdAt: "2026-12-10T00:00:00Z" },
  ]));
  await page.route("**/api/v1/admin/payments/providers/health", route => reply(route, [
    ...capabilities, { provider: "ABA_PAYWAY_STATIC_TELEGRAM", enabled: true, mode: "STATIC_LINK", dynamicQr: false, statusVerification: false, automaticSettlement: false },
  ]));
  await page.route("**/api/v1/admin/payments/reconciliation?**", route => reply(route, { items: [], total: 1 }));
  await page.route("**/api/v1/admin/payments/webhooks/deliveries", route => reply(route, { enabled: false, deliveries: [] }));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${process.env.PLAYWRIGHT_ADMIN_URL || "http://127.0.0.1:4174"}/payments`);
  const providers = page.locator(".payment-providers");
  await expect(providers.getByText("ABA hosted checkout")).toBeVisible();
  await expect(providers.getByText("QA merchant")).toBeVisible();
  await expect(page.locator(".payment-settlement")).toContainText("48,000");
  await expect(page.locator(".payment-settlement")).toContainText("$15.00");
  await expect(page.locator(".payment-operations")).toContainText("Delivery disabled");
  await hostedAudit(page, providers, 1440);
  await capture(page, "admin-koupreng-pay-en-desktop.png");
  await page.getByRole("combobox", { name: "Currency", exact: true }).selectOption("KHR");
  await expect(page.getByRole("button", { name: "KPR-PAY-QA", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "SUB-PAY-QA", exact: true })).toBeVisible();
});
