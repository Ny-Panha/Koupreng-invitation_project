# Customer provisioning and activation

- The Admin customer directory supports email, Cambodia/local or international phone numbers, and both identifiers. The backend assigns the USER role, applies identifier uniqueness, hashes temporary credentials with the project encoder, and records the provisioning event.
- Admin receives a no-store receipt for direct handoff. Generated credentials are masked until explicitly revealed and cleared from the UI after a successful copy or two minutes. Retrying a completed account-creation request returns the same account and omits the credential.
- The customer signs in through Frontend User. A password-change-only token stays in component memory. After a successful password change the customer signs in again with their permanent password.
- Admin recovery issues a replacement temporary credential and invalidates older sessions. Active-account and role checks run on the server. Audit messages record the reason and expiry without the password. Direct handoff is the delivery channel for this version.
- V66 adds the fields and idempotency records. V67 marks ambiguous preexisting account provenance as `LEGACY_UNKNOWN`. Retain applied migrations on rollback and restore application versions forward from a verified backup if schema recovery is needed.

A Chromium run used the actual Admin form, Frontend User sign-in and a disposable MySQL-backed API. The email-only customer created with Premium successfully changed the temporary password and received Premium from the authenticated entitlement endpoint. MySQL tests also covered phone-only and combined identifiers, duplicate and racing creates, and revocation of prior sessions during admin recovery.
