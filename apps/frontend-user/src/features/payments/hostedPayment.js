export const isHostedPayment = (order) => order?.provider === "ABA_WEB_CHECKOUT";

export function canStartHostedPayment(capabilities, currency) {
  return Array.isArray(capabilities) && capabilities.some((provider) =>
    isHostedPayment(provider) && provider.enabled === true && provider.currency === currency
  );
}

export function hostedPaymentUrl(order) {
  const value = order.checkoutUrl ?? order.checkout?.checkoutUrl ?? order.paymentUrl ?? order.paymentLink;
  try {
    const url = new URL(value);
    return url.origin === "https://link.payway.com.kh" && url.pathname !== "/" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function hostedPaymentStage(status) {
  if (["PAID", "ACTIVE"].includes(status)) return "paid";
  if (["PAID_PENDING_REVIEW", "PENDING_REVIEW", "REVIEW_REQUIRED"].includes(status)) return "review";
  if (["VERIFYING", "CONFIRMED", "PAYMENT_DETECTED"].includes(status)) return "verifying";
  if (status === "EXPIRED") return "expired";
  if (["CANCELLED", "CANCELED"].includes(status)) return "cancelled";
  if (["FAILED", "REJECTED"].includes(status)) return "failed";
  if (["PENDING", "PENDING_PAYMENT", "CREATED", "CHECKOUT_CREATED"].includes(status)) return "pending";
  return "unavailable";
}
