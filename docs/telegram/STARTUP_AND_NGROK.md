# ការរត់ Koupreng លើ Windows

QA profile ប្រើ backend `28080`, User frontend `25173` និង Admin frontend `25174` ដើម្បីជៀសវាង services ផ្សេងដែលកំពុងប្រើ។ Profile ធម្មតាប្រើ `8080`, `5173`, `5174`។ Worker ប្រើ `8000`, gateway ប្រើ `8010` និង ngrok inspection API នៅ loopback `4040`។ កុំប្ដូរ profile មុនបិទ services ដែល launcher បានបង្កើត។

បើ log បង្ហាញ V58 checksum mismatch៖ source V58 ត្រូវស្របនឹង checksum ដែលបាន apply រួច (`-1318392531`) ហើយ navigation callbacks មាននៅ V59។ កុំប្រើ Flyway `repair`, កុំបិទ validation និងកុំ reset database ដើម្បីរំលងបញ្ហានេះ។

Mini App API requests លើ ngrok Free ប្រើ `ngrok-skip-browser-warning` តាមឯកសារ ngrok ដើម្បីទទួល JSON ជំនួស interstitial។ Session exchange នៅតែមិនផ្ញើ website cookies។ Configuration helper រក្សា flags និង URLs ជាទម្រង់ដែល Spring properties និង Python dotenv អានបានដូចគ្នា។

ឯកសាររត់ពីរនៅ root របស់ repository អាច double-click បាន។ ទាំងពីរអាន root `.env` ដោយមិនបង្ហាញ credentials ហើយរក្សា logs ក្នុង `.cache/launchers/` ដែល Git មិនតាមដាន។ MySQL ត្រូវមានទិន្នន័យ និង credentials ត្រឹមត្រូវស្រាប់; scripts មិនលុប database ឬ volumes ទេ។

## 1. Backend និង frontend ទាំងពីរ

Double-click **`Run-Project.cmd`** ឬរត់៖

```powershell
.\Run-Project.cmd
```

វាពិនិត្យ MySQL, ដំឡើង dependencies បើខ្វះ, compile backend ក្នុងថតដាច់ពី IDE រួចចាប់ផ្ដើម backend និង frontend ទាំងពីរ។ វាប្រើ local database ក្នុង root `.env` និង Flyway migrations ដែលមានស្រាប់។

- Backend: `http://localhost:8080`
- User: `http://localhost:5173`
- Admin: `http://localhost:5174`

## 2. Telegram stack ទាំងមូល

Double-click **`Run-Telegram.cmd`** ឬរត់៖

```powershell
.\Run-Telegram.cmd
```

វាចាប់ផ្ដើម/reuse project services, build Mini Apps ទាំងពីរ, រត់ Admin worker នៅ loopback `8000`, restricted gateway នៅ `8010` និង ngrok HTTPS។ User Bot ស្ថិតក្នុង Spring Boot; មិនមាន Python User Bot process ទីពីរទេ។

មុនកំណត់ webhook និង menu បណ្ដោះអាសន្ន វារក្សាការកំណត់ដើមក្នុង `.cache/launchers/telegram-original.json`។ វាផ្ទៀងផ្ទាត់ bot ទាំងពីរ, secrets ខុសគ្នា និងតេស្ត deny routes មុនប្ដូរ webhooks។ Pending updates មិនត្រូវបាន drop។ ការទូទាត់ស្វ័យប្រវត្តិត្រូវបានបិទក្នុង process environment ទាំងពីរ។

Console បង្ហាញ HTTPS URLs ដែល ngrok បានផ្ដល់ពិតៗ៖

- User Mini App: `<HTTPS_ORIGIN>/telegram`
- Admin Mini App: `<HTTPS_ORIGIN>/telegram/admin`
- User webhook: `<HTTPS_ORIGIN>/telegram/user/webhook`
- Admin webhook: `<HTTPS_ORIGIN>/telegram/admin/webhook`

Gateway បម្រើ production Mini App builds ក្នុង apps ដដែល (`dist-telegram`), fonts ចាំបាច់ និង API តូចមួយដែលនៅតែទាមទារ authentication។ វាមិន expose Vite, MySQL, Swagger, actuator ឬ Admin APIs ទូទៅទេ។

## ពិនិត្យ និងបិទ

```powershell
.\Run-Project.cmd check
.\Run-Telegram.cmd check
.\Run-Telegram.cmd stop
.\Run-Project.cmd stop
```

`check` មិនចាប់ផ្ដើមសេវា ឬប្ដូរ Telegram settings ទេ។ `Run-Telegram.cmd stop` ស្ដារ webhook/command/menu ដើម មុនបិទ ngrok, gateway និង worker ដែល runner បានបង្កើត។ Project services នៅបន្តរត់រហូតដល់ `Run-Project.cmd stop`។ បើ runner មិនមែនជាអ្នកចាប់ផ្ដើម process វានឹងមិនសម្លាប់ process នោះទេ។ ការបិទ console ដោយខ្លួនវាមិនបិទ services ទេ។

កុំកែ credentials ខណៈ test session កំពុងរត់; ការស្ដារត្រូវការតម្លៃដើមដែលមាននៅ local configuration។ បើការស្ដារបរាជ័យ runner ទុក services ឱ្យនៅរត់ និងរាយការណ៍ failure។

## Configuration ដែលត្រូវមាន

Root `.env` ត្រូវមាន `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` និង JWT configuration របស់ project។ Telegram ត្រូវមាន `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_ADMIN_BOT_TOKEN`, `TELEGRAM_USER_WEBHOOK_SECRET`, `TELEGRAM_ADMIN_WEBHOOK_SECRET`, `ADMIN_PAYMENT_SECRET`, `TELEGRAM_ALLOWED_ADMIN_IDS`, `TELEGRAM_ALLOWED_GROUP_IDS` និង `TELEGRAM_ALLOWED_PAYMENT_BOT_IDS`។ កុំដាក់ tokens ក្នុង `.cmd`, source ឬ command arguments។

ត្រូវមាន Java 25, Node/npm និង Python នៅក្នុង PATH។ ngrok ត្រូវបាន authenticate ស្រាប់; បើមិនទាន់ សូមប្រើការណែនាំផ្លូវការ [ngrok setup](https://ngrok.com/docs/getting-started) ដោយមិនដាក់ authtoken ក្នុង chat។ Free ngrok អាចបង្ហាញ browser warning មុនចូល Mini App; នេះជាកម្រិតរបស់ tunnel មិនមែនជាការផ្ទៀងផ្ទាត់ Telegram ទេ។

សម្រាប់ QA ដែលមិនប៉ះ database របស់ project អាចរត់ `Run-Project.cmd start -Qa` ឬ `Run-Telegram.cmd start -Qa` បន្ទាប់ពី Phase 0 បានបង្កើត owned QA schema ក្នុង `.cache/telegram-v7.1/session.json`។ Flag នេះប្រើបានសម្រាប់ session សាកល្បងបច្ចុប្បន្នប៉ុណ្ណោះ។
