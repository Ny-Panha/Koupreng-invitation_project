# V3 live Telegram delivery

## Read-only results on December 12, 2026

| Check | Result |
| --- | --- |
| `getMe` | Separate User and Admin Payment Bot identities. The Admin Payment Bot reported group privacy disabled |
| `getWebhookInfo` | Both HTTPS webhooks were registered and allowed ordinary `message` updates. Zero pending updates and no reported delivery error at inspection |
| `getChatMember` | The receiving bot is an administrator in the configured merchant group. The allowlisted payment bot is a member |
| Local configuration | Numeric chat and sender allowlists, both webhook secrets, bot identities and the worker-to-backend secret were populated and consistent across the local environment files |
| Bot-to-Bot Communication Mode | The live `getMe` responses did not expose mode status. It remains unverified for this receiver |
| Original PayWay alert reaching Spring Boot | Unverified. This inspection was read-only and generated no bank transaction or Telegram message |

Telegram documents that the receiving bot needs Bot-to-Bot Communication Mode, group administrator membership and disabled group privacy to receive ordinary unsolicited bot messages in a group. The mode can be configured in BotFather. The current Bot API also documents `can_communicate_with_bots` as a setting. The live inspection made no bot settings or webhook changes. [Telegram bot-to-bot communication](https://core.telegram.org/api/bots/bot-to-bot) · [Telegram Bot API](https://core.telegram.org/bots/api#setmysettings)

## Delivery and proof

The supported application path is the original PayWay group message through Telegram's Admin Payment Bot webhook and the existing Python worker to `POST /api/v1/internal/subscription-payments/payway-alert`. The worker checks the admin webhook secret and requires the allowlisted numeric group and bot IDs for evidence. It excludes forwarded, edited and relayed messages. The backend authenticates the worker and independently checks numeric identities. Transient backend errors return a retryable failure. MySQL evidence uniqueness survives worker restarts.

The live proof requires an approved bank transaction and observation of the same original bank alert entering the worker and persisting as structured evidence. Record sanitized outcomes and timestamps at each hop. The delivery path requires no forward, operator reply, command or approval button. Until an original alert reaches the evidence store, membership, webhook health and fixture tests establish only configuration and application behavior. If hosted or Telegram delivery is unavailable, a verified ABA API transaction can independently authorize settlement once that integration exists. [Live acceptance](19-v3-live-acceptance.md)
