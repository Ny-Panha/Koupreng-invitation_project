# Telegram V7.1 localization

`contracts/telegram/v71.json` is the canonical KM/EN terminology, status, command and Unicode icon contract. `contracts/telegram/ui/` owns the shared Mini App presentation. Generated copies exist in both React apps, Spring resources and the Python worker. Edit canonical files, then run:

```powershell
python scripts/telegram/sync-contract.py
python scripts/telegram/sync-contract.py --check
```

The current catalog contains 244 keys per locale. Khmer month names and digits are explicit for Mini App dates and times: some Telegram Desktop WebViews silently fall back to English when their ICU data lacks Khmer. Date-only event values retain their calendar date across timezones. Bank references and user-entered names remain unchanged.

The validator rejects mismatched keys/placeholders, blank translations, missing Khmer Unicode, invalid command mappings and broken icon values. The Unicode check was added after Windows PowerShell's legacy stdin encoding replaced a small set of newly generated strings/icons with question marks; those values were corrected using UTF-8 file edits. Existing bank identifiers and user-entered names remain exact.

Linked account preferences are stored in `telegram_account_preferences`; both native bot contexts and Mini Apps read this locale. A pre-link choice is stored by bot context and Telegram numeric identity and merged when a genuine link challenge is consumed. Locale changes save on the server before the Mini App reports success and also update the existing website language store. Unlinked browser language is only a display preference and grants no identity.

Queued messages carry a template key and interpolation arguments and render using the current preference at dispatch. Consent-only guest reminders use the guest's bot identity preference. Merchant group messages use the independent `TELEGRAM_GROUP_LOCALE`; one person's private locale does not change the group's locale. Existing historic evidence/messages are retained.

Native menus use one familiar Unicode icon followed by a translated text label. Callback payloads use short opaque ASCII tokens, independent of label byte length. Telegram controls chat fonts, spacing, emoji appearance and button colors; the application does not claim control over these client-owned properties. Mini Apps use locally shipped Kantumruy Pro and DM Sans with light/dark semantic tokens, text labels and reduced-motion support.

Native first-run and `/language` offer KM and EN. Native `/settings timezone Asia/Phnom_Penh`, `/settings quiet 22:00 07:00` and `/settings quiet off` update the same preferences as Mini App settings. Daily delivery remains the existing configured report time (default 08:00); no unsupported frequency is presented as editable.
