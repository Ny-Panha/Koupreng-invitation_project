# Koupreng V8.2 device integrations and Web Push

## Enrollment and delivery

Both authenticated notification centers use the existing V8 app registration and the shared push preferences component. The Enable button calls the Push API directly from the user gesture. The app checks the browser subscription and its account-scoped server record before displaying Enabled. Browser denial, missing configuration, device reconnect, and test outcomes each have their own status. iPhone and iPad users get Home Screen guidance. [Apple Web Push requirements](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)

| Entry point | Purpose |
| --- | --- |
| `GET /api/v1/notifications/push` | Availability, VAPID public key, and optional device preferences |
| `PUT /api/v1/notifications/push/{id}` | Enroll one browser subscription for the current account and app |
| `PATCH /api/v1/notifications/push/{id}` | Update the device category mask and language |
| `DELETE /api/v1/notifications/push/{id}` | Revoke the device for the current account and app |
| `POST /api/v1/notifications/push/{id}/test` | Rate-limited test with a provider response classification |

Admin has the corresponding `/api/v1/admin/notifications/push` routes, with Admin authorization. The backend uses V74 for AES-GCM-encrypted subscription material, endpoint uniqueness and durable per-notification delivery. It checks the current account status, token version, Admin role, and device preference again before sending. Existing RSVP, delivery and payment notification records drive delivery. User reminders and daily summaries follow the existing owner schedule and are available where that schedule creates notification records. Moderation alerts require a corresponding existing notification event. Admin sends operational records to their assigned recipient and fans payment review and delivery failures out to eligible device subscriptions.

The dispatcher runs after commits, leases eligible work, retries transient failure with bounded backoff, and removes expired endpoints. Lock-screen copy is generic in Khmer and English. Workers use only their own local binding and a fixed notifications destination. Opening the destination invokes the regular login and role rules. Badges use confirmed account unread counts on supported foreground runtimes, refreshing on push when the app is open.

## Configuration

Set all four variables together on a disposable staging backend first. The service validates a P-256 VAPID key pair and a separate 32-byte AES storage key. Generate these using a trusted standards-based tool and put their Base64URL values in the server's secret store. The public key is an uncompressed P-256 point, the private key is a raw scalar, and the subject is an operator-controlled `mailto:` or HTTPS contact URI. Blank configuration leaves provider delivery disabled.

- `KOUPRENG_PUSH_PUBLIC_KEY`
- `KOUPRENG_PUSH_PRIVATE_KEY`
- `KOUPRENG_PUSH_STORAGE_KEY`
- `KOUPRENG_PUSH_SUBJECT`

Keep the same values across replicas and releases. Re-enroll devices when rotating VAPID keys. Storage-key rotation requires revoking and re-enrolling existing device records or migrating ciphertext under an approved operational procedure. Egress allows vetted provider paths on Google FCM, Mozilla Push and Apple Web Push over HTTPS with no redirects. Provider endpoints and encryption material must stay out of access logs and exports. [OWASP SSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)

## Device interactions

Camera scanning retains manual and HID Enter submission. The scanner cancels stale permission requests, stops tracks when the page is hidden or left, and imports its software decoder when needed. A Chromium synthetic camera reached the live track state and released it after Stop Camera. Welcome and invitation links use native share where available. Ticket PNG sharing prepares the image before a separate activation click. Copy and download remain available. Keep personal tickets and their links restricted to their intended recipients.

MySQL and generated worker tests cover account and app isolation, duplicate enrollment, rate limiting, revocation, filtering and fixed notification destinations. Service acceptance and display on an installed device require a disposable provider subscription. Cloudinary signed playback, printer and physical camera/HID coverage are still open.
