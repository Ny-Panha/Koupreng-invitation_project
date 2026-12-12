# Koupreng Pay

Koupreng Pay creates and tracks subscription and template orders. Customers pay directly to **KOEURNG VIREAK** at ABA when the hosted route is enabled. A feature-gated Telegram verifier can settle an authenticated bank alert carrying the order's exact checkout reference. The public ABA link has not been shown to carry that reference, so this feature remains disabled. Static payment links remain the default.

| Topic | Document |
| --- | --- |
| What was observed at ABA | [Checkout feasibility](01-aba-checkout-feasibility.md) |
| V2 matching and buyer lookup | [V2 Telegram settlement and recovery](15-v2-telegram-settlement.md) |
| V3 live qualification | [ABA findings](16-v3-aba-integration-findings.md) · [Telegram delivery](17-v3-live-telegram-delivery.md) · [Order correlation](18-v3-order-correlation.md) · [Live acceptance](19-v3-live-acceptance.md) · [Production readiness](20-v3-production-readiness.md) |
| How checkout and fulfillment work | [Architecture](02-system-architecture.md) · [API](03-api-contract.md) · [Database](04-database-design.md) · [Order lifecycle](05-payment-state-machine.md) |
| Evidence and delivery | [Telegram](06-telegram-integration.md) · [Verification](07-payment-verification.md) · [Webhooks](08-webhook-integration.md) |
| Security and handoff | [Threat model](09-security-threat-model.md) · [Tests](10-testing-report.md) · [Deployment](11-deployment-guide.md) · [Reconciliation](12-reconciliation-runbook.md) · [Readiness](13-production-readiness.md) · [Rollback](14-rollback-guide.md) |

Khmer dark-mode mobile, English desktop, and admin screenshots are in [evidence](evidence/). They show browser fixtures. The test traffic never reaches ABA.
