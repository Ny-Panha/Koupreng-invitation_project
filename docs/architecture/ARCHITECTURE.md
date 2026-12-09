# Koupreng Architecture V2

Status: repository migration complete; external release gates remain
Last updated: 2026-09-15

## System context

Koupreng is a monorepo with one authoritative Spring Boot modular monolith, two independent React applications, and a Telegram integration adapter. MySQL is the source of durable business state. Redis is optional locally and is used in production only for cross-instance rate limiting. External providers never own Koupreng business rules.

```mermaid
flowchart TB
    Guest[Guest browser] --> Edge[Cloudflare / TLS / edge WAF]
    Host[Host browser] --> Edge
    Admin[Admin browser] --> Edge
    Edge --> Proxy[Nginx]
    Proxy --> User[frontend-user]
    Proxy --> AdminWeb[frontend-admin]
    Proxy --> API[Spring Boot modular monolith]
    User --> API
    AdminWeb --> API
    API --> MySQL[(MySQL)]
    API -. rate limits .-> Redis[(Redis)]
    API --> Storage[Local or Cloudinary storage]
    Telegram[Telegram payment adapter] --> API
    API --> Google[Google identity keys]
    API --> ABA[ABA / PayWay adapter]
    API -. optional suggestions .-> AI[Future AI adapter]
```

## Application responsibilities

| Application | Owns | Must not own |
| --- | --- | --- |
| `apps/backend` | authentication, authorization, invariants, transactions, persistence, entitlements, provider orchestration | browser presentation or provider-specific UI |
| `apps/frontend-user` | marketing, host workflows, builder, public invitation presentation, client UX state | authorization, trusted payment confirmation, durable business state |
| `apps/frontend-admin` | independent operational UI and guarded routes | final admin authority; the backend always enforces it |
| `apps/telegram-bot` | Telegram update validation/parsing and backend adapter calls | payment state, entitlement, pricing, or order ownership |
| `packages/api-contracts` | generated, checked-in runtime OpenAPI snapshot | hand-maintained API definitions or unreviewed contract drift |

## Backend target modules

```text
com.koupreng.backend
  shared/
    config/ exception/ i18n/ response/ security/ validation/ persistence/
  auth/
    api/ application/ domain/ infrastructure/
  user/
    api/ application/ domain/ infrastructure/
  organization/
  template/
  event/
  invitation/
  media/
  guest/
  rsvp/
  checkin/
  seating/
  delivery/
  budget/
  gift/
  payment/
  subscription/
  notification/
  reporting/
  admin/
  audit/
  integration/    provider adapters only; optional AI boundary
```

Simple modules may omit layers. Package depth is not a goal; explicit ownership is. A module's API package may call its application layer. Application code may use its domain and its own infrastructure interfaces. Cross-module work goes through an explicit application service or small published type, not another module's controller or repository.

```mermaid
flowchart LR
    API[api: HTTP DTOs/controllers] --> APP[application: use cases/transactions]
    APP --> DOMAIN[domain: states and policies]
    APP --> PORTS[infrastructure ports]
    PORTS --> DB[JPA/MySQL]
    PORTS --> PROVIDERS[Telegram/ABA/Google/Storage]
    SHARED[shared kernel] --> API
    SHARED --> APP
    SHARED --> PORTS
```

### Dependency rules

1. Controllers never expose JPA entities.
2. Controllers do not call repositories.
3. Transaction boundaries represent business use cases.
4. A child resource lookup includes its owning aggregate identifier where applicable.
5. Provider SDKs and payloads stay in infrastructure adapters.
6. `shared` contains only cross-cutting code used by multiple modules; it is not a dumping ground.
7. New code is created in its owning domain module; reintroducing global technical-layer packages is prohibited.
8. A package move does not change the HTTP contract in the same step.

These rules are executable in `ArchitectureRulesTests`: REST controllers cannot access repositories or depend on JPA/domain types directly, V2 domain packages cannot depend outward on API/application/infrastructure or legacy delivery/service/config packages, and REST controllers must live in an explicit controller/API package.

## API contract

The target canonical prefix is `/api/v1`. Authentication exposes `/api/v1/auth/**`, current-user operations expose `/api/v1/users/me/**`, and both retain their unversioned paths as compatibility aliases with the same policy. `/api/admin` remains a compatibility path until canonical routes exist and all consumers are migrated. Runtime springdoc output is the machine-readable source of truth. Backend verification diffs it against the generated, checked-in `packages/api-contracts/openapi.yaml` review artifact.

Success responses may retain the current `ApiResponse<T>` envelope. Error responses use:

```json
{
  "timestamp": "2026-09-15T01:00:00Z",
  "status": 400,
  "error": "Bad Request",
  "code": "REQUEST_INVALID",
  "message": "Request validation failed",
  "path": "/api/v1/invitations",
  "fieldErrors": {}
}
```

Clients branch on `status`, `code`, and typed response fields, never on translated messages. The legacy validation alias `fields` remains until consumers are verified not to use it.

## Authentication and authorization

The backend hashes passwords, validates signed JWT issuer/expiry, reloads active-user/token-version state, and maps roles to Spring authorities. Google and Telegram login accept provider proof that is verified server-side. Public routes are allowlisted; everything else requires authentication. Admin operations require backend `ROLE_ADMIN` regardless of frontend visibility.

Invitation children use ownership-aware lookups to prevent BOLA/IDOR. The organization module will publish an explicit action-to-role permission policy before organization members receive invitation permissions. Cookie authentication conditionally enables a cookie-backed CSRF token repository; missing-token, valid-token, hostile-origin, recovery-route, and canonical/compatibility mutation behavior is integration-tested. Bearer-only mode remains stateless with CSRF disabled by design.

## Invitation and public access boundary

`UserInvitation` is the host-owned aggregate. Sections, media, guests, RSVPs, delivery events, tables, assignments, check-ins, budget, and gifts are scoped to it. Public reads expose dedicated DTOs only after publication/privacy checks. Guest invitation tokens are opaque and must be scoped to the requested invitation. The backend owns RSVP deadlines, attendee limits, state transitions, and access-password validation.

## Payment architecture

The target payment flow separates request, provider verification, state transition, and fulfillment:

```mermaid
sequenceDiagram
    participant UI as User/Admin UI
    participant Pay as Payment application service
    participant Provider as ABA/Telegram adapter
    participant DB as MySQL
    UI->>Pay: create order (template/package identifier)
    Pay->>DB: persist server-priced pending order
    Provider->>Pay: verified callback/detection
    Pay->>DB: lock order and re-check state/evidence
    Pay->>DB: idempotent paid transition + entitlement
    Pay-->>UI: typed status for polling/history
```

Telegram detection remains an adapter and defaults to pending review. A duplicate callback must return the existing result without granting a second entitlement. Template purchase and subscription purchase share the ADMIN-only `/api/v1/admin/payments/confirm` dispatch boundary but retain separate fulfillment policies and locked transitions. Subscription activation records confirmation evidence and is protected by a one-active-subscription-per-user database invariant. Frontend success pages never mark an order paid.

## Persistence and migrations

MySQL is authoritative. Flyway migrations are append-only. Production never uses `create`, `create-drop`, or `update`. Every schema change includes a new migration, entity mapping update, clean-database test, upgrade-path review, and rollback/forward-fix note. Existing V1 and V3-V18 history is immutable; V2 remains intentionally absent.

## Frontend boundaries

Both React applications keep route composition in `app`, route-level composition in `pages`, business UI/data in `features`, and genuinely reusable code in `shared`. Raw Axios calls belong only in centralized clients or feature API modules. Business-specific UI is not moved to a shared package merely because it looks reusable.

The user and admin applications keep independent routing, authorization UX, build, and deployment. Existing visual identity, Khmer fonts, templates, and animations are compatibility requirements.

## Operations and observability

Nginx is the reverse proxy; Cloudflare owns edge TLS/WAF/DDoS concerns; Spring Security owns identity/authorization/validation and application abuse controls. Actuator provides health/info/Prometheus endpoints with restricted details. Logs use structured events and never include passwords, tokens, secrets, full provider credentials, or unnecessary personal data.

Health probe semantics:
- `/actuator/health/liveness`: includes `livenessState` (`200 UP` whenever the JVM is responsive; isolated from external dependencies).
- `/actuator/health/readiness` and `/actuator/health`: include `readinessState`, `db`, and `redis` (with bounded 1.5s ping and 2s Redis client timeouts). When `app.rate-limit.backend=redis` (production / `application-prod.properties`), an unreachable Redis returns `503 DOWN`. When `app.rate-limit.backend=memory` (local `dev` / `test` fallback), an unreachable Redis reports component status `DEGRADED` (`available=false`, `required=false`, in-memory rate limits and DB auth cache fallback active) with HTTP `200 DEGRADED` rather than falsely claiming Redis is `UP` or failing local startup, while keeping MySQL (`db`) strict (`503 DOWN` on failure). Diagnostic details expose exception class names only, never connection strings or credentials.

The tracked Docker topology uses host-based routing so both existing React applications can preserve their root-relative routes: the public/host app owns the primary hostname and the admin app owns a separate hostname. Only the Nginx gateway publishes a host port; MySQL and Redis stay on an internal data network. See `docs/deployment/DOCKER.md` for the executable topology and operating constraints.

## Migration record

For each domain:

```text
inventory callers and tables
  -> add/move V2 module behind the existing contract
  -> run focused tests
  -> update runtime OpenAPI and contract artifact
  -> migrate user consumer
  -> migrate admin/bot consumer
  -> run full tests and smoke checks
  -> remove verified legacy code
```

All business modules listed above have completed the package migration. Compatibility routes, JSON fields, and database mappings were preserved while canonical v1 routes and semantic OpenAPI drift enforcement were added. Verified legacy packages and duplicate frontend implementations were removed only after focused and full gates passed. Provider ports were introduced where they isolate a genuine adapter or testable boundary; no speculative framework was added.

## Known decisions deferred by evidence

- Do not merge `Event` and `UserInvitation` until product semantics and frontend consumers are reconciled.
- Do not merge the payment table families until data ownership and active routes are proven.
- Do not add an AI service until a real provider-backed capability is approved.
- Do not add Redis beyond the demonstrated distributed rate-limit need.
- Do not remove compatibility endpoints without caller search, telemetry where available, and contract tests.
