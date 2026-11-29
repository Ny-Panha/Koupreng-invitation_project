# របាយការណ៍សាកល្បង Telegram Bot ផ្ទាល់ — Koupreng

កាលបរិច្ឆេទ៖ 2026-11-28 · តំបន់ពេលវេលា៖ Asia/Phnom_Penh

## លទ្ធផលសំខាន់

User Bot និង Admin Bot បានផ្ទៀងផ្ទាត់ជាមួយ Telegram ពិត ហើយទទួល update ពិត។
ការជូនដំណឹងទាំង 7 ប្រភេទបានឆ្លងកាត់ ដោយ Telegram ទទួលយកសារ QA ចំនួន 15។
ព្រឹត្តិការណ៍អាជីវកម្ម និងពេលវេលាក្នុងការសាកល្បងនេះជាទិន្នន័យសាកល្បង;
ការផ្ញើសារប្រើ Telegram ពិត។ មិនមានការធ្វើ bank payment ឬបើក subscription ពិតទេ។

ការទទួលសារ ABA PayWay payment ដើមថ្មីមួយ មិនទាន់បានផ្ទៀងផ្ទាត់។
ដូច្នេះមិនទាន់អាចអនុម័ត production automatic settlement បានទេ។

## ស្ថានភាព bot និងការតភ្ជាប់

| ផ្នែក | ភស្តុតាង និងលទ្ធផល |
|---|---|
| User Bot `@kouprengggggg_INVITATION_bot` | `getMe` ជោគជ័យ; `/start`, `/help`, `/settings` ទទួល update ពិត; អ្នកប្រើបញ្ជាក់ថាឃើញសារខ្មែរ/អង់គ្លេស |
| Admin Bot `@kouprenggg_bot` | `getMe` ជោគជ័យ; token ខុសពី User Bot; private និង group commands ឆ្លើយតាម Telegram ពិត |
| Admin authorization | numeric ID បានមកពី challenge ដែលអ្នកផ្ញើទៅ Admin Bot; បានបញ្ចូលក្នុង local allowlist ដោយមិនបោះពុម្ព credentials |
| Merchant group | Telegram API ផ្ទៀងផ្ទាត់ថា bot ទាំងពីរ និង `PayWayByABA_bot` ជាសមាជិកនៃ group ដែលបានកំណត់ |
| PayWay sender | `getChat` និង `getChatMember` ផ្ទៀងផ្ទាត់ identity; បានកំណត់ sender ID ក្នុង local env ទាំងពីរ |
| Privacy | Admin Bot `can_read_all_group_messages=true`; User Bot នៅ privacy mode សម្រាប់ការប្រើប្រាស់ private chat |
| Bot-to-bot | ផ្ញើ និងទទួល update ពិតទាំង User → Admin និង Admin → User; bot messages មិនអាចប្រើ admin privileges បាន |
| Webhook secrets | secret ទាំងពីរខុសគ្នា; missing/wrong secret និង secret របស់ bot ម្ខាងទៀតត្រូវបានបដិសេធ |
| ngrok | HTTPS ចូល loopback gateway ដែលបើកតែ POST `/telegram/user/webhook` និង `/telegram/admin/webhook`; request inspection ត្រូវបានបិទ |
| Local services | backend readiness, FastAPI health និង frontend ទាំងពីរឆ្លើយ HTTP 200 មុន cleanup; ប្រើ MySQL80 ដែលមានស្រាប់ |

`/events`, `/guests`, `/rsvp`, `/stats`, `/subscription`, `/payment` និង `/menu`
របស់ User Bot ក៏ឆ្លង HTTP integration checks ផងដែរ។ Checks ទាំងនេះប្រើ update ក្លែងធ្វើ
ចូល application ដោយផ្ទាល់ ហើយមិនត្រូវបានរាប់ជាសារ Telegram ពិតឡើយ។

Admin commands ដែលបានទទួលតាម Telegram ពិតរួមមាន `/start`, `/help`, `/status`,
`/payments`, `/pending`, `/review`, `/stats`, `/detect` និង `/debug@kouprenggg_bot`។
Navigation commands បច្ចុប្បន្នណែនាំឱ្យបើក authenticated Admin Dashboard;
វាមិនទាញយកស្ថិតិ ឬបញ្ជី payment មកបង្ហាញក្នុង Telegram ទេ។
`/paid` មិនអនុញ្ញាតឱ្យរំលងការផ្ទៀងផ្ទាត់ bank record ឡើយ។

## លទ្ធផល automation ទាំង 7

តេស្ត opt-in `TelegramLiveDeliveryMySqlTests` ប្រើ schema QA ដាច់ដោយឡែក,
account QA ដែលបានភ្ជាប់តាម Telegram ពិត និង notification dispatcher ពិត។
សារទាំងអស់មានស្លាក `[KOUPRENG QA SIMULATED - NO BANK PAYMENT]`។

| Automation | ចំនួនសារ | លទ្ធផល និងដែនកំណត់ |
|---|---:|---|
| Invitation publication | 1 | ឆ្លង; service event ពី invitation fixture → queue → Telegram |
| RSVP update | 1 | ឆ្លង; RSVP fixture → notification service → Telegram |
| Payment pending | 2 | ឆ្លង; owner និង admin group; គ្មាន bank payment |
| Subscription success | 2 | ឆ្លង; ក្លែងធ្វើ success notification event សម្រាប់ owner/group; មិនបង្កើត subscription ក្នុង live QA schema |
| Countdown 7/3/1 ថ្ងៃ | 4 | ឆ្លង; ប្រើ clock សាកល្បង; មាន event 1 ថ្ងៃបន្ថែមសម្រាប់ guest reminder |
| Daily RSVP report | 4 | ឆ្លង; report ពី event fixtures; មិនបានរង់ចាំថ្ងៃពិត |
| Opt-in guest reminder | 1 | ឆ្លង; fixture consent ត្រូវបានផ្ទៀងផ្ទាត់មុន enqueue និងពេល delivery |

Database ចុងក្រោយបង្ហាញ notifications `SENT=15`, guest consent នៅសល់ `0`
ក្រោយ `/stop` និង subscription rows `0` ក្នុង live QA schema។
ការបញ្ជាក់ `SENT` មានន័យថា Telegram/API ទទួលយកសារ;
វាមិនមែនជាការបញ្ជាក់ថាអ្នកប្រើបានអានសារទាំងអស់ទេ។

ខ្មែរ/អង់គ្លេសត្រូវបានពិនិត្យក្នុងសារ និង Unicode parser tests។
មិនបានអះអាងថាមាន per-user language selector ឬការប្រែភាសាថ្មីទេ។

## Payment reconciliation និងសុវត្ថិភាព

តេស្ត MySQL ដាច់ដោយឡែកបានផ្ទៀងផ្ទាត់ payer name/last-three digits,
amount/currency, merchant, bank-minute window, transaction ID/APV,
ambiguous matches, duplicate/cross-order evidence, manual verified settlement,
concurrent activation និង transaction rollback។
Subscription activation ក្នុងក្រុមតេស្តនេះប្រើ simulated verified bank records
និង database សាកល្បងប៉ុណ្ណោះ។ Schema នីមួយៗត្រូវបានលុបក្រោយតេស្ត។

Python tests ផ្ទៀងផ្ទាត់ spoofed senders, forwarded/edited messages,
unauthorized operators, invalid secrets, duplicate updates, backend failures,
Telegram/network timeout simulations និង notification retry/deduplication។
ការផ្ទៀងផ្ទាត់ timeout ប្រើ controlled simulations; មិនបានបង្កឱ្យ Telegram
ឬ ABA ពិតមាន outage ឡើយ។

HTTP checks ផ្ទៀងផ្ទាត់ថា replay ដែលបានកត់ត្រាក្នុង DB នៅតែត្រូវបានបដិសេធ
ក្រោយ restart backend ពិត។ Link ដែលប្រើរួចមិនអាចប្រើឡើងវិញបាន;
ការភ្ជាប់ថ្មីខណៈ connected ទទួល HTTP 409។ `/stop` និង DELETE link
បានផ្ដាច់ owner/guest consent ដោយជោគជ័យ។

`AUTO_CONFIRM_TELEGRAM_DETECTED=false` និង
`SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=false`
ត្រូវបានកំណត់ជាក់លាក់ក្នុង local env ទាំងពីរ។ គ្មាន production deployment
ឬ production configuration ត្រូវបានកែទេ។

ក្រោយការស្នើបន្ថែមអំពី `.env`, បានបំពេញ `FRONTEND_BASE_URL`,
`TELEGRAM_BOT_HOST=127.0.0.1`, `TELEGRAM_BOT_PORT=8000`,
`TELEGRAM_DAILY_RSVP_TIME=08:00` និង `TELEGRAM_DAILY_RSVP_ENABLED=true`។
បានធ្វើឱ្យ worker/backend ប្រើ Spring API loopback URL ដូចគ្នា និងបន្ថយ
Telegram login max age ពី 86400 ទៅ 600 វិនាទី ស្របនឹង default របស់ application។
Configuration checks 11/11 ឆ្លង; token/secret/admin/group/PayWay settings
ដែលប្រើរួមត្រូវគ្នារវាង env ទាំងពីរ។ Optional welcome-photo ID មិនចាំបាច់
សម្រាប់ dual-bot backend flow ហើយមិនត្រូវបានបំពេញដោយតម្លៃក្លែងក្លាយឡើយ។

Merchant link ដែលអ្នកបានផ្ដល់ត្រូវបានកំណត់ក្នុង local env:
`https://link.payway.com.kh/ABAPAYBK588880v`។ HTTP GET ទទួល 200;
វាមិនបញ្ជាក់ bank transaction, merchant settlement ឬការទូទាត់ជោគជ័យទេ។

## ចំនួនតេស្តពិត

| ក្រុមតេស្តចុងក្រោយ | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Python bot + restricted gateway | 108 | 0 | 0 |
| Backend payment/auth/subscription/security/architecture | 187 | 0 | 22 |
| MySQL owner/evidence/subscription integrity | 29 | 0 | 0 |
| Owner commands + CSRF + architecture follow-up | 30 | 0 | 0 |
| Opt-in live delivery suite | 1 | 0 | 0 |

ក្នុង follow-up 30 មាន 19 ករណីរត់ស្ទួនពី backend batch និង 11 ករណីថ្មី។
សរុប automated cases ដែលបានឆ្លងដោយមិនរាប់ស្ទួន៖ **336**។
22 skipped មកពី opt-in DB tests ក្នុង unit batch; តេស្ត MySQL ដែលបានជ្រើសរើស
ត្រូវបានរត់ដាច់ដោយឡែកតាមតារាងខាងលើ។ មិនមែន full repository suite ទេ។

Acceptance checks បន្ថែម៖ public exposure/secret checks 11/11,
HTTP restart/commands/authorization checks 21/21 និង link/disconnect checks 6/6។
Ruff និង scoped `git diff --check` ឆ្លង។ Frontend ទាំងពីរបានពិនិត្យ HTTP startup;
មិនបានរត់ frontend UI/E2E suites ឬធ្វើ design changes ក្នុង task នេះទេ។

## បញ្ហារកឃើញ និងការកែ

| បញ្ហា | ការកែ និងភស្តុតាង |
|---|---|
| Telegram User webhook ត្រូវ CSRF បដិសេធ HTTP 401 | លើកលែងតែ webhook route ពី browser CSRF; webhook secret នៅតែចាំបាច់; regression tests ឆ្លង |
| Jackson 2 `JsonNode` មិនស៊ីគ្នាជាមួយ Spring Boot 4.1.1 MVC | ប្រើ Jackson 3 type នៅ HTTP boundary និង service; HTTP 500 ត្រូវបានដោះស្រាយ |
| Admin private commands ត្រូវ group allowlist រារាំង | អនុញ្ញាតតែ authorized human operator នៅ private chat របស់ខ្លួន; merchant evidence នៅតែ group-only |
| `/menu` ត្រូវបានផ្សព្វផ្សាយ ប៉ុន្តែ User webhook មិន handle | បន្ថែម alias ទៅ help/menu reply; unit និង HTTP checks ឆ្លង |
| MySQL test fixtures ផ្លាស់ timestamp +7 ម៉ោងលើ laptop | កំណត់ UTC `LocalDateTime` ស្របនឹង Hibernate និងបន្ថែម roundtrip assertion; MySQL tests 29/29 |
| Gateway harness ទទួល malformed empty message list | បដិសេធ HTTP 400; gateway regression tests ឆ្លង |

លទ្ធផលបរាជ័យដំបូងមិនត្រូវបានលាក់៖ MySQL ដំបូង 3 failures
(`expected PAID but was REVIEW_REQUIRED`); diagnostic assertion បញ្ជាក់ shift 7 ម៉ោង។
Webhook regression ដំបូង 2 failures បង្ហាញ Jackson conversion error។
Gateway test ដំបូង 1 failure ត្រូវបានកែ។ Ruff line-length failure ត្រូវបានកែ។
តារាងតេស្តខាងលើបង្ហាញលទ្ធផលក្រោយការកែ។

បរិស្ថានក៏ធ្លាប់មាន native-memory/metaspace failure នៅពេល JVM ច្រើនដំណើរការ។
បានកាត់បន្ថយ heap និងរត់ backend/tests ជាបន្តបន្ទាប់។ Docker daemon មិនដំណើរការ;
បានប្រើ native MySQL80 ដោយជោគជ័យ។ Telegram retry queue ត្រូវបាន drain
ដោយ refresh webhook ហើយមិនប្រើ `drop_pending_updates=true` ទេ។

## Webhook restoration និង cleanup

មុន cleanup, service health ទាំងបួន HTTP 200 និង webhook pending count
ទាំងពីរ = 0។ `getWebhookInfo` នៅរក្សា historical 502/503 errors
ពីពេល restart; successful updates/HTTP 200 និង pending=0 បញ្ជាក់ការស្ដារសេវា។

ក្រោយបញ្ចប់តេស្ត៖

- User Bot webhook URL, `allowed_updates` និង `max_connections` ត្រូវបានស្ដារតាម snapshot ដើម និងផ្ទៀងផ្ទាត់តាម `getWebhookInfo`។
- បានប្រើ legacy webhook secret ដែលមានស្រាប់ក្នុង local env សម្រាប់ route ដើម។ [Telegram `getWebhookInfo`](https://core.telegram.org/bots/api#getwebhookinfo) មិនបង្ហាញ secret ចាស់ ដូច្នេះមិនអាចប្រៀបធៀប secret ចាស់ពី Telegram ឬបញ្ជាក់ health របស់ deployment ដើមបានទេ។
- Admin Bot ដើមមិនមាន webhook; temporary webhook ត្រូវបានដកចេញដោយរក្សា pending updates។
- ngrok, gateway, bot, backend និង frontend processes ដែល task នេះបានបង្កើតត្រូវបានបិទ។ MySQL និង process របស់ការងារផ្សេងទៀតត្រូវបានរក្សា។
- Live QA schema និង temporary authentication/link artifacts ត្រូវបានលុប។ Local env configuration និង code fixes ត្រូវបានរក្សា។
- គ្មាន commit, push ឬ deployment។ ការកែ frontend របស់ការងារផ្សេងទៀតមិនត្រូវបានប៉ះពាល់។

## Blockers និង production readiness

1. Genuine ABA PayWay payment update ថ្មីចំនួន **0** ក្នុង session នេះ។ Sender identity/membership ត្រឹមត្រូវ ប៉ុន្តែ genuine bank alert reception និង real bank reconciliation នៅតែមិនទាន់ផ្ទៀងផ្ទាត់។ មិនបានធ្វើ bank payment ដើម្បីបង្កើតសារនោះទេ។
2. Production ត្រូវការ stable HTTPS hosting និង verification របស់ deployment ពិត; temporary ngrok session ត្រូវបានបិទតាមការស្ដារការកំណត់ដើម។
3. Tokens ដែលបានផ្ញើក្នុង chat ត្រូវប្ដូរមុន production ហើយដាក់ replacement ក្នុង ignored env ដោយមិនផ្សព្វផ្សាយ។
4. Computer Use បដិសេធ Telegram ដោយ “Computer Use was not approved to use Telegram”; BotFather/Desktop UI inspection មិនបានអនុវត្ត។ API-based identity/settings/connectivity tests បានអនុវត្តជំនួស។

សេចក្ដីសម្រេច៖ notification pipeline បានផ្ទៀងផ្ទាត់ក្នុង staging-style local QA;
**មិនទាន់ production-ready សម្រាប់ automatic financial settlement**។

## ពាក្យបញ្ជា និងភស្តុតាង

ពាក្យបញ្ជាសំខាន់ៗដែលបានរត់ពី repository root៖

```powershell
.\apps\telegram-bot\.venv\Scripts\python.exe scripts/qa/probe-live-telegram.py
.\apps\telegram-bot\.venv\Scripts\python.exe -m pytest apps/telegram-bot/tests scripts/qa/test_telegram_webhook_gateway.py -q
.\apps\backend\mvnw.cmd -f apps/backend/pom.xml '-Dtest=*Payment*,*Auth*,*Subscription*,TelegramIdentityVerifierTests,CookieCsrfSecurityTests,ArchitectureRulesTests' '-DargLine=-Xmx512m' test
python scripts/qa/run-studio-access-mysql.py --tests TelegramOwnerMySqlTests,PaymentEvidenceIntegrityMySqlTests,SubscriptionIntegrityMySqlTests --label live-telegram-mysql-fixed
.\apps\backend\mvnw.cmd -f apps/backend/pom.xml '-Dtest=TelegramOwnerServiceTests,CookieCsrfSecurityTests,ArchitectureRulesTests' '-DargLine=-Xmx512m' test
.\apps\telegram-bot\.venv\Scripts\python.exe .cache/live-telegram/run-live-delivery.py
.\apps\telegram-bot\.venv\Scripts\python.exe .cache/live-telegram/final-http-tests.py
.\apps\telegram-bot\.venv\Scripts\python.exe .cache/live-telegram/restore-webhooks.py
.\apps\telegram-bot\.venv\Scripts\python.exe .cache/live-telegram/cleanup-session.py
```

Runtime helpers ក៏បានចាប់ផ្ដើម `uvicorn`, Vite, Java និង
`ngrok http http://127.0.0.1:8010 --inspect=false`។
Maven បានប្រើ `MAVEN_OPTS=-Xmx256m`; MySQL batch ចុងក្រោយក៏ប្រើ
`JDK_JAVA_OPTIONS=-Xmx512m`។ Direct backend JVM ប្រើ heap 384 MB និង metaspace 256 MB។

Sanitized summary៖ `docs/qa/telegram-live-2026-11-28-evidence.json`។
Raw logs និង webhook snapshots នៅ `.cache/live-telegram/` និង
`.cache/next-studio-ux/live-telegram-mysql-fixed.json` ជា ignored local evidence;
កុំ publish raw logs ឬ env files។
