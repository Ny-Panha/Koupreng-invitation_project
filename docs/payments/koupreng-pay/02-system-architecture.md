# System architecture

The Spring Boot application is the system of record. One checkout interface routes to the existing subscription and template order services. Each order stores the server-resolved price and ABA checkout URL. ABA handles transfer and settlement. Koupreng can grant the purchased benefit from an original, independently correlated Telegram alert when the hosted verification gate is enabled. The existing official-record workflow handles exceptions.

## Context and level-one data flow

```mermaid
flowchart LR
    Buyer -->|JWT and catalog selection| Web[React checkout]
    Web -->|Order request and idempotency key| API[Spring Boot checkout]
    API -->|Order code and merchant URL| Web
    Buyer -->|Enters USD amount and pays on ABA| ABA[ABA merchant page]
    ABA -->|Merchant transaction record| Admin[Authorized administrator]
    ABA -->|Merchant alert when delivered| Bot[Telegram payment worker]
    Bot -->|Authenticated evidence and optional checkout reference| API
    Admin -->|Verified transaction and match rationale| API
    API --> MySQL[(Orders, evidence, entitlements and outboxes)]
    MySQL -->|Committed delivery jobs| Worker[Notification and signed webhook workers]
```

## Level-two data flow and transaction boundaries

```mermaid
sequenceDiagram
    participant C as React checkout
    participant G as Checkout API
    participant D as MySQL
    participant B as ABA
    participant A as Admin
    C->>G: Buy catalog item with Idempotency-Key
    G->>D: Claim key and create priced order
    G-->>C: Pending order and hosted link
    C->>B: Open hosted checkout
    A->>B: Inspect official merchant record
    A->>G: Reconcile exact amount, currency and transaction
    G->>D: Lock order, claim evidence, fulfill and enqueue
    C->>G: Read local order and receipt
```

The hosted route uses the verified public ABA link for USD. No network call to ABA is needed to create a Koupreng order. The fixed-link resolver continues to serve the existing static offers. The existing credentialed ABA code and callback remain separate from hosted orders. The optional sandbox exposes deterministic mock status fixtures behind an admin-only local profile.
