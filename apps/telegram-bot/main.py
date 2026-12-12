import json
import logging
import os
import re
import secrets
from collections import OrderedDict
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Annotated, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

BOT_DIR = Path(__file__).resolve().parent
load_dotenv(BOT_DIR / ".env")

USER_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
ADMIN_BOT_TOKEN = os.getenv("TELEGRAM_ADMIN_BOT_TOKEN", "").strip()
ADMIN_BOT_ENABLED = bool(ADMIN_BOT_TOKEN)
TELEGRAM_BOT_TOKEN = ADMIN_BOT_TOKEN or USER_BOT_TOKEN
SPRING_API_BASE_URL = os.getenv("SPRING_API_BASE_URL", "http://localhost:8080").rstrip("/")
FRONTEND_BASE_URL = os.getenv("FRONTEND_BASE_URL", "http://localhost:5173").rstrip("/")
ADMIN_PAYMENT_SECRET = os.getenv("ADMIN_PAYMENT_SECRET", "")
USER_WEBHOOK_SECRET = os.getenv("TELEGRAM_USER_WEBHOOK_SECRET", "").strip()
TELEGRAM_EXPERIENCE_ENABLED = os.getenv("TELEGRAM_EXPERIENCE_ENABLED", "false").lower() == "true"
TELEGRAM_CONFIGURE_COMMANDS = os.getenv("TELEGRAM_CONFIGURE_COMMANDS", "false").lower() == "true"
TELEGRAM_GROUP_LOCALE = "km" if os.getenv("TELEGRAM_GROUP_LOCALE", "en") == "km" else "en"
V71_CATALOG = json.loads((BOT_DIR / "v71/catalog.generated.json").read_text(encoding="utf-8"))
TELEGRAM_WEBHOOK_SECRET = (
    os.getenv("TELEGRAM_ADMIN_WEBHOOK_SECRET", "") if ADMIN_BOT_ENABLED
    else os.getenv("TELEGRAM_WEBHOOK_SECRET", "")
)
WELCOME_PHOTO_FILE_ID = os.getenv("WELCOME_PHOTO_FILE_ID", "")
TELEGRAM_ALLOWED_GROUP_IDS = {
    value
    for value in (item.strip() for item in os.getenv("TELEGRAM_ALLOWED_GROUP_IDS", "").split(","))
    if value
}
TELEGRAM_ALLOWED_ADMIN_IDS = {
    value
    for value in (item.strip() for item in os.getenv("TELEGRAM_ALLOWED_ADMIN_IDS", "").split(","))
    if value
}
TELEGRAM_ALLOWED_PAYMENT_BOT_IDS = {
    value
    for value in (item.strip() for item in os.getenv("TELEGRAM_ALLOWED_PAYMENT_BOT_IDS", "").split(","))
    if value
}
TELEGRAM_ALLOWED_PAYMENT_BOT_USERNAMES = {
    value.lower().lstrip("@")
    for value in (
        item.strip()
        for item in os.getenv("TELEGRAM_ALLOWED_PAYMENT_BOT_USERNAMES", "PayWayByABA_bot").split(",")
    )
    if value
}

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger("koupreng.telegram_bot")

MAX_PROCESSED_UPDATES = 4096
MAX_PAYMENT_ALERT_LENGTH = 4096
PROCESSED_UPDATE_IDS: OrderedDict[str, None] = OrderedDict()
PROCESSING_UPDATE_IDS: set[str] = set()
DELIVERED_NOTIFICATION_IDS: OrderedDict[str, None] = OrderedDict()
PROCESSING_NOTIFICATION_IDS: set[str] = set()

ORDER_CODE_RE = re.compile(r"\b(?:EVT[0-9]{9,10}|SUB[0-9]{10})\b", re.IGNORECASE)
HOSTED_REFERENCE_RE = re.compile(r"KPR-(EVT[0-9]{9,10}|SUB[0-9]{10})-[A-F0-9]{32}")
PAYWAY_TRX_RE = re.compile(
    r"\b(?:Transaction|Txn|Trx)\.?[\t ]{0,16}(?:ID|No\.?|Number)[\t ]{0,16}[:#=][\t ]{0,16}"
    r"([A-Za-z0-9_-]{1,100})\b(?![A-Za-z0-9_-])",
    re.IGNORECASE,
)
PAYWAY_APV_RE = re.compile(
    r"\b(?:APV|Approval(?:[\t ]{0,16}(?:Code|No\.?|Number))?)\b"
    r"(?:[\t ]{0,16}[:#=][\t ]{0,16}|[\t ]{1,16})([A-Za-z0-9_-]{1,100})\b(?![A-Za-z0-9_-])",
    re.IGNORECASE,
)
PAYER_WITH_SUFFIX_RE = re.compile(
    r"\bpaid by[\t ]{1,16}(?P<name>.{1,120}?)[\t ]{0,16}\([\t ]{0,16}\*(?P<last3>[0-9]{3})[\t ]{0,16}\)"
    r"(?=[\t ]{1,16}(?:on|via)\b|[.,]|$)",
    re.IGNORECASE,
)
PAYER_RE = re.compile(r"\bpaid by[\t ]{1,16}(.{1,120}?)(?:[\t ]{1,16}(?:via|on)\b|[.,]|$)", re.IGNORECASE)
REMARK_RE = re.compile(
    r"\bRemark\b(?:[\t ]{0,16}[:#=][\t ]{0,16}|[\t ]{1,16})([^\s,.]{1,120})(?=[\s,.]|$)",
    re.IGNORECASE,
)
TRANSACTION_DATE_RE = re.compile(
    r"\bon[\t ]{1,16}(.{1,120}?)(?=[\t ]{1,16}via\b|\.[\t ]{0,16}(?:Trx|Remark)\b|$)",
    re.IGNORECASE,
)
PAYMENT_MERCHANT_RE = re.compile(
    r"\bvia\s+ABA\s+PAY\s+at\s+([^\r\n]{1,120}?)\.\s+(?:Remark|Trx|Txn|Transaction)\b",
    re.IGNORECASE,
)
AMOUNT_PATTERNS = [
    re.compile(
        r"\b(?P<currency>USD|KHR)\s*(?P<amount>[0-9]+(?:\.[0-9]{1,2})?)(?![0-9.])\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?P<amount>[0-9]+(?:\.[0-9]{1,2})?)(?![0-9.])\s*(?P<currency>USD|KHR)\b",
        re.IGNORECASE,
    ),
    re.compile(r"(?P<currency>\$)\s*(?P<amount>[0-9]+(?:\.[0-9]{1,2})?)(?![0-9.])\b"),
    re.compile(
        r"\b(?:Amount|Paid|Total|Received)\s*[:=]?\s*(?P<currency>USD|KHR|US\$|\$)\s*"
        r"(?P<amount>[0-9]+(?:\.[0-9]{1,2})?)(?![0-9.])\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(?:Amount|Paid|Total|Received)\s*[:=]?\s*"
        r"(?P<amount>[0-9]+(?:\.[0-9]{1,2})?)(?![0-9.])\s*(?P<currency>USD|KHR)\b",
        re.IGNORECASE,
    ),
]

PRICING_PLANS = [
    {
        "id": "basic",
        "name": "កញ្ចប់មង្គល",
        "price": "ឥតគិតថ្លៃ",
        "desc": "សាកសមសម្រាប់គូស្វាមីភរិយាដែលចង់រៀបចំផែនការដំបូង",
        "features": [
            "បញ្ជីការងារ ៥ ចំណុច",
            "គ្រប់គ្រងភ្ញៀវ ៤០ នាក់",
            "សន្លឹកការឌីជីថល (Basic)",
            "Dashboard ផ្ទាល់ខ្លួន",
        ],
        "button": "ចាប់ផ្ដើមឥឡូវនេះ",
        "path": "/register",
    },
    {
        "id": "pro",
        "name": "កញ្ចប់មាស",
        "price": "$169",
        "desc": "ជម្រើសដ៏ល្អបំផុតសម្រាប់ភាពឥតខ្ចោះ និងស៊ីវិល័យ",
        "features": [
            "គ្រប់គ្រងភ្ញៀវមិនដែនកំណត់",
            "ការទូទាត់ QR បាគង (Bakong)",
            "សន្លឹកការ Premium Design",
            "Gallery រូបភាព និងវីដេអូ",
            "គាំទ្របច្ចេកទេស ២៤/៧",
        ],
        "button": "ជ្រើសរើសកញ្ចប់មាស",
        "path": "/register",
    },
    {
        "id": "enterprise",
        "name": "កញ្ចប់ពេជ្រ",
        "price": "តម្លៃពិគ្រោះ",
        "desc": "សម្រាប់សហគ្រាស និងក្រុមហ៊ុនរៀបចំអាពាហ៍ពិពាហ៍",
        "features": [
            "គ្រប់គ្រងព្រឹត្តិការណ៍ច្រើន",
            "White-label (ដាក់ Logo ខ្លួនឯង)",
            "Custom Domain ផ្ទាល់ខ្លួន",
            "របាយការណ៍លម្អិត",
            "ជំនួយការផ្ទាល់ (Manager)",
        ],
        "button": "មើលលម្អិត",
        "path": "/pricing",
    },
]
PRICING_PLAN_BY_ID = {plan["id"]: plan for plan in PRICING_PLANS}

MAIN_MENU_REPLY_KEYBOARD = {
    "keyboard": [
        [
            {"text": "🎴 មើលគំរូ"},
            {"text": "💰 មើលតម្លៃ"},
        ],
        [
            {"text": "❓ ជំនួយ"},
            {"text": "👤 គណនីខ្ញុំ"},
        ],
    ],
    "resize_keyboard": True,
    "is_persistent": False,
}

@asynccontextmanager
async def lifespan(_app: FastAPI):
    missing = missing_payment_security_configuration()
    if missing:
        raise RuntimeError("Missing required Telegram payment configuration: " + ", ".join(missing))
    if ADMIN_BOT_ENABLED and (ADMIN_BOT_TOKEN == USER_BOT_TOKEN
                              or TELEGRAM_WEBHOOK_SECRET == USER_WEBHOOK_SECRET):
        raise RuntimeError("The User Bot and Admin Bot require distinct tokens and webhook secrets")
    if TELEGRAM_CONFIGURE_COMMANDS:
        await set_bot_commands()
    yield


app = FastAPI(title="Koupreng payment Telegram webhook", lifespan=lifespan)


class PaymentNotification(BaseModel):
    notificationId: str = Field(min_length=1, max_length=100)
    chatId: str = Field(min_length=1, max_length=100)
    text: str = Field(min_length=1, max_length=4000)
    parseMode: Literal["HTML"] | None = None
    replyMarkup: dict | None = None


@app.post("/internal/payment-notifications")
async def payment_notification(
    notification: PaymentNotification,
    supplied_secret: Annotated[str, Header(alias="X-ADMIN-PAYMENT-SECRET")] = "",
):
    if not ADMIN_PAYMENT_SECRET or not secrets.compare_digest(
        supplied_secret.encode(), ADMIN_PAYMENT_SECRET.encode()
    ):
        raise HTTPException(status_code=403, detail="Invalid internal notification secret")
    if notification.chatId not in TELEGRAM_ALLOWED_GROUP_IDS:
        raise HTTPException(status_code=403, detail="Payment notification chat is not configured")
    key = notification.notificationId
    if key in DELIVERED_NOTIFICATION_IDS:
        return {"ok": True}
    if key in PROCESSING_NOTIFICATION_IDS or len(PROCESSING_NOTIFICATION_IDS) >= MAX_PROCESSED_UPDATES:
        raise HTTPException(status_code=503, detail="Notification is still processing")
    PROCESSING_NOTIFICATION_IDS.add(key)
    try:
        options = {}
        if notification.parseMode:
            options["parse_mode"] = notification.parseMode
        if notification.replyMarkup:
            options["reply_markup"] = notification.replyMarkup
        if not await send_message(notification.chatId, notification.text, **options):
            raise HTTPException(status_code=503, detail="Telegram notification delivery unavailable")
        DELIVERED_NOTIFICATION_IDS[key] = None
        if len(DELIVERED_NOTIFICATION_IDS) > MAX_PROCESSED_UPDATES:
            DELIVERED_NOTIFICATION_IDS.popitem(last=False)
        return {"ok": True}
    finally:
        PROCESSING_NOTIFICATION_IDS.discard(key)


def missing_payment_security_configuration() -> list[str]:
    return [
        name
        for name, value in (
            ("TELEGRAM_WEBHOOK_SECRET", TELEGRAM_WEBHOOK_SECRET),
            ("ADMIN_PAYMENT_SECRET", ADMIN_PAYMENT_SECRET),
        )
        if not value.strip()
    ]


async def set_bot_commands():
    """Register bot command menu entries."""
    if not TELEGRAM_BOT_TOKEN:
        return
    if TELEGRAM_EXPERIENCE_ENABLED:
        command_catalog = V71_CATALOG["adminCommands" if ADMIN_BOT_ENABLED else "userCommands"]
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/setMyCommands"
        async with httpx.AsyncClient(timeout=10) as client:
            for locale in ("km", "en"):
                labels = V71_CATALOG["locales"][locale]
                commands = [
                    {"command": command, "description": labels[action][:256]}
                    for command, action in command_catalog.items()
                ]
                try:
                    response = await client.post(url, json={"commands": commands, "language_code": locale})
                    response.raise_for_status()
                    result = response.json()
                except (httpx.HTTPError, ValueError) as exc:
                    logger.warning("Telegram command registration failed for %s: %s", locale, type(exc).__name__)
                    continue
                if not isinstance(result, dict) or result.get("ok") is not True:
                    logger.warning("Telegram command registration rejected for %s", locale)
        return
    commands = [
        {"command": "start", "description": "Start the bot / Profile"},
        {"command": "menu", "description": "Show main menu"},
        {"command": "help",  "description": "How to use & Support"},
    ]
    if ADMIN_BOT_ENABLED:
        commands = [{"command": cmd, "description": description} for cmd, description in {
            "start": "Koupreng payment operations", "help": "Admin Bot help",
            "payments": "Open payment operations", "pending": "Open pending payments",
            "review": "Open reconciliation", "detect": "Reply to an original PayWay alert",
            "stats": "Open payment reports", "status": "Open admin dashboard",
        }.items()]
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/setMyCommands"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json={"commands": commands})
            result = resp.json()
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("Failed to set bot commands: %s", type(exc).__name__)
        return

    if result.get("ok"):
        logger.info("Bot commands registered")
    else:
        logger.warning("Failed to set bot commands: %s", result.get("description") or "rejected")


@app.get("/health")
async def health():
    return {"ok": True}


@app.post("/telegram/webhook")
async def telegram_webhook(request: Request):
    if missing_payment_security_configuration():
        logger.error("Telegram payment webhook security configuration is incomplete")
        raise HTTPException(status_code=503, detail="Telegram webhook is unavailable")
    supplied_secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token", "")
    if not secrets.compare_digest(supplied_secret.encode("utf-8"), TELEGRAM_WEBHOOK_SECRET.encode("utf-8")):
        logger.warning("Rejected Telegram webhook request with an invalid secret")
        raise HTTPException(status_code=403, detail="Invalid Telegram webhook secret")

    try:
        update = await request.json()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid Telegram update JSON") from exc
    if not valid_telegram_update(update):
        logger.info("Ignoring Telegram update with an invalid payload shape")
        return {"ok": True}

    update_id = str(update["update_id"])
    if update_id in PROCESSED_UPDATE_IDS:
        logger.info("Ignoring duplicate Telegram update")
        return {"ok": True}
    if update_id in PROCESSING_UPDATE_IDS or len(PROCESSING_UPDATE_IDS) >= MAX_PROCESSED_UPDATES:
        raise HTTPException(status_code=503, detail="Telegram update is still processing", headers={"Retry-After": "1"})
    PROCESSING_UPDATE_IDS.add(update_id)
    try:
        result = await process_telegram_update(update)
        claim_update(update_id)
        return result
    finally:
        # Failed/cancelled attempts remain retryable. Only acknowledged processing
        # enters the completed cache; backend payment transactions stay idempotent.
        PROCESSING_UPDATE_IDS.discard(update_id)


def valid_telegram_update(update: object) -> bool:
    if not isinstance(update, dict) or type(update.get("update_id")) is not int or update["update_id"] < 0:
        return False
    for key in ("message", "edited_message", "channel_post", "edited_channel_post"):
        if key in update and not valid_telegram_message(update[key]):
            return False
    if "callback_query" in update:
        callback = update["callback_query"]
        if not isinstance(callback, dict):
            return False
        if not isinstance(callback.get("id"), str) or not callback["id"]:
            return False
        if not isinstance(callback.get("data"), str) or not valid_telegram_message(callback.get("message")):
            return False
        if "from" in callback and not valid_telegram_sender(callback["from"]):
            return False
    return True


def valid_telegram_id(value: object) -> bool:
    # Telegram sends integers; integral strings preserve existing fixture/helper input.
    return type(value) is int or isinstance(value, str) and bool(re.fullmatch(r"-?[0-9]+", value))


def valid_telegram_sender(sender: object) -> bool:
    if not isinstance(sender, dict):
        return False
    if "id" in sender and not valid_telegram_id(sender["id"]):
        return False
    if "is_bot" in sender and not isinstance(sender["is_bot"], bool):
        return False
    return all(key not in sender or isinstance(sender[key], str) for key in ("username", "first_name", "last_name"))


def valid_telegram_message(message: object, *, validate_reply: bool = True) -> bool:
    if not isinstance(message, dict):
        return False
    if "message_id" in message and not valid_telegram_id(message["message_id"]):
        return False
    if "chat" in message:
        chat = message["chat"]
        if not isinstance(chat, dict) or "id" in chat and not valid_telegram_id(chat["id"]):
            return False
    if "from" in message and not valid_telegram_sender(message["from"]):
        return False
    if any(
        key in message and message[key] is not None and not isinstance(message[key], str)
        for key in ("text", "caption")
    ):
        return False
    if validate_reply and "reply_to_message" in message:
        return valid_telegram_message(message["reply_to_message"], validate_reply=False)
    return True


async def process_telegram_update(update: dict):

    callback_value = update.get("callback_query")
    callback_query = callback_value if isinstance(callback_value, dict) else {}
    if callback_value is not None and (
        not callback_query.get("id")
        or not isinstance(callback_query.get("data"), str)
        or not isinstance(callback_query.get("message"), dict)
    ):
        logger.info("Ignoring invalid Telegram callback query")
        return {"ok": True}

    callback_query_id = str(callback_query.get("id") or "")
    message = (
        update.get("message")
        or update.get("edited_message")
        or update.get("channel_post")
        or update.get("edited_channel_post")
        or callback_query.get("message")
        or {}
    )
    chat = message.get("chat") or {}
    sender = callback_query.get("from") or message.get("from") or {}
    chat_id = str(chat.get("id") or "")
    sender_id = str(sender.get("id") or "")
    username = str(sender.get("username") or "").lstrip("@")
    sender_display = username or str(sender.get("first_name") or "").strip() or sender_id or "telegram"
    message_id = str(message.get("message_id") or "")
    raw_text = callback_query.get("data") or message.get("text") or message.get("caption") or ""
    text = raw_text.strip() if isinstance(raw_text, str) else ""
    trusted_payment_sender = payment_sender_allowed(sender)
    reply_value = message.get("reply_to_message")
    reply_message = reply_value if isinstance(reply_value, dict) else {}
    reply_raw_text = reply_message.get("text") or reply_message.get("caption") or ""
    reply_text = reply_raw_text.strip() if isinstance(reply_raw_text, str) else ""
    reply_sender = reply_message.get("from") if isinstance(reply_message.get("from"), dict) else {}

    if not chat_id or not text:
        logger.info("Ignoring Telegram update without a chat and text payload")
        return {"ok": True}

    if TELEGRAM_EXPERIENCE_ENABLED and ADMIN_BOT_ENABLED and (
        callback_query_id or command_name(text) not in {"/detect", "/confirm", "/paid", "/id", "/debug"}
        or chat.get("type") == "private" and command_name(text) in {"/detect", "/confirm"}
    ) and (callback_query_id or text.startswith("/")):
        # The backend resolves a previously verified account and enforces website ADMIN RBAC.
        # A Telegram allowlist alone never grants access to operational information.
        if chat.get("type") != "private" or chat_id != sender_id or sender.get("is_bot"):
            return {"ok": True}
        if message.get("forward_origin") or message.get("via_bot") or message.get("sender_chat"):
            return {"ok": True}
        try:
            async with httpx.AsyncClient(timeout=18) as client:
                result = await client.post(f"{SPRING_API_BASE_URL}/api/v1/internal/telegram/admin-update",
                                           headers={"X-ADMIN-PAYMENT-SECRET": ADMIN_PAYMENT_SECRET}, json=update)
                if result.status_code != 200:
                    raise HTTPException(503, "Admin navigation is temporarily unavailable")
                return result.json()
        except httpx.HTTPError as exc:
            raise HTTPException(503, "Admin navigation is temporarily unavailable") from exc

    admin_navigation = ADMIN_BOT_ENABLED and command_name(text) in {
        "/start", "/help", "/status", "/payments", "/pending", "/review", "/stats", "/id", "/debug",
    }
    # Authorized operators may open the admin dashboard from their private chat.
    # Merchant evidence and reconciliation commands remain restricted to configured groups.
    private_admin = (chat.get("type") == "private" and chat_id == sender_id
                     and sender_id in TELEGRAM_ALLOWED_ADMIN_IDS and not sender.get("is_bot"))
    if admin_navigation:
        if (private_admin or group_allowed(chat_id)) and sender_id in TELEGRAM_ALLOWED_ADMIN_IDS \
                and not sender.get("is_bot"):
            if command_name(text) in {"/id", "/debug"}:
                await send_message(chat_id, f"Chat ID: {chat_id}\nSender ID: {sender_id}", message_id)
            else:
                await send_message(
                    chat_id, "Open the authenticated Koupreng Admin Dashboard to review payments.", message_id
                )
        return {"ok": True}

    if not group_allowed(chat_id):
        logger.info("Ignoring Telegram update from a disallowed group")
        return {"ok": True}

    if not ADMIN_BOT_ENABLED and command_name(text) == "/start":
        import datetime as _dt
        first_name = str(sender.get("first_name") or "").strip()
        last_name  = str(sender.get("last_name")  or "").strip()
        full_name  = f"{first_name} {last_name}".strip() or sender_display
        now        = _dt.datetime.now().strftime("%m/%d/%Y, %I:%M:%S %p")

        welcome_text = (
            f"👋 សូមស្វាគមន៍ {full_name}!\n"
            f"🎊 ស្វាគមន៍មកកាន់ Koupreng Invitation\n\n"
            f"🕐 {now}\n\n"
            f"👤 ព័ត៌មានអ្នកប្រើ:\n"
            f"🆔 ID : {sender_id}\n"
            f"📛 Username : @{username or '(none)'}\n\n"
            f"━━━━━━━━━━━━━━━━━━━━━━\n"
            f"🌸 សូមជ្រើសរើសជម្រើសខាងក្រោម 👇"
        )

        # Inline URL buttons shown inside the message
        inline_keyboard = {
            "inline_keyboard": [
                [
                    {"text": "🎴 មើលគំរូ",       "url": f"{FRONTEND_BASE_URL}/templates"},
                    {"text": "💰 មើលតម្លៃ",      "callback_data": "koupreng:pricing"},
                ],
                [
                    {"text": "❓ ជំនួយ",          "callback_data": "koupreng:help"},
                    {"text": "👤 គណនីខ្ញុំ",     "callback_data": "koupreng:profile"},
                ],
            ]
        }

        # Use Telegram file_id only to avoid region-blocked external URL previews.
        photo = WELCOME_PHOTO_FILE_ID.strip()
        if photo:
            sent = await send_photo(chat_id, photo, welcome_text, inline_keyboard)
        else:
            sent = False
        if not sent:
            await send_message_with_keyboard(chat_id, welcome_text, inline_keyboard, message_id)

        # Send persistent bottom keyboard
        await send_main_menu(chat_id)
        return {"ok": True}

    if ADMIN_BOT_ENABLED and (callback_query_id or (
            text.startswith("/") and command_name(text) not in {"/detect", "/confirm", "/paid"}
    )):
        return {"ok": True}
    if callback_query_id:
        await answer_callback_query(callback_query_id)

    if text in ("/menu", "Menu", "ម៉ឺនុយ", "📋 ម៉ឺនុយ", "koupreng:menu"):
        await send_main_menu(chat_id, message_id)
        return {"ok": True}

    if text in ("🎴 មើលគំរូ", "🎴 View Templates", "View Templates"):
        await send_menu_link(
            chat_id,
            message_id,
            "🎴 គំរូសន្លឹកការ\nមើលគំរូសន្លឹកការទាំងអស់របស់ Koupreng Invitation។",
            "🎴 មើលគំរូ",
            "/templates",
        )
        return {"ok": True}

    if text in ("💰 មើលតម្លៃ", "💰 View Pricing", "View Pricing", "koupreng:pricing"):
        await send_pricing_menu(chat_id, message_id)
        return {"ok": True}

    if text.startswith("koupreng:pricing:"):
        plan_id = text.rsplit(":", 1)[-1]
        await send_pricing_plan_detail(chat_id, message_id, plan_id)
        return {"ok": True}

    if text in ("👤 គណនីខ្ញុំ", "👤 My Profile", "👤 Profile", "Profile", "koupreng:profile"):
        await send_profile_card(chat_id, message_id, sender, sender_id, username)
        return {"ok": True}

    if text in ("❓ ជំនួយ", "❓ Help", "Help", "koupreng:help") or command_name(text) == "/help":
        await send_help_message(chat_id, message_id)
        return {"ok": True}

    if text.startswith("/id") or text.startswith("/debug"):
        await send_message(
            chat_id,
            (
                f"Chat ID: {chat_id}\n"
                f"Sender ID: {sender_id}\n"
                f"Sender username: {username or '(none)'}\n"
                f"Sender is bot: {sender.get('is_bot')}\n"
                f"Allowed group: {group_allowed(chat_id)}\n"
                f"Allowed admin: {sender_id in TELEGRAM_ALLOWED_ADMIN_IDS}\n"
                f"Trusted payment bot: {trusted_payment_sender}"
            ),
            message_id,
        )
        return {"ok": True}

    if command_name(text) == "/paid":
        if chat_id in TELEGRAM_ALLOWED_GROUP_IDS:
            reply = ("Verify the official bank record in the Koupreng Admin Dashboard."
                     if sender_id in TELEGRAM_ALLOWED_ADMIN_IDS else "You are not allowed to confirm payments.")
            await send_message(chat_id, reply, message_id)
        return {"ok": True}

    if command_name(text) in {"/detect", "/confirm"}:
        if chat_id not in TELEGRAM_ALLOWED_GROUP_IDS:
            return {"ok": True}
        if sender_id not in TELEGRAM_ALLOWED_ADMIN_IDS:
            await send_message(chat_id, "You are not allowed to detect payments.", message_id)
            return {"ok": True}
        detect_text = reply_text
        if not detect_text:
            await send_message(
                chat_id,
                "Reply to an ABA PayWay notification with /detect or /confirm.",
                message_id,
            )
            return {"ok": True}
        if not original_merchant_message(reply_message):
            logger.warning("Ignoring admin detection reply to an untrusted payment sender")
            await send_message(chat_id, "The replied message is not from a trusted PayWay sender.", message_id)
            return {"ok": True}
        if not looks_like_payment_alert(detect_text):
            await send_message(chat_id, "Could not find a payment amount in that message.", message_id)
            return {"ok": True}
        payment = parse_payment_alert(detect_text)
        if not payment:
            await send_message(chat_id, "Could not find a payment amount in that message.", message_id)
            return {"ok": True}
        if not payment.get("orderCode") and not has_merchant_transaction(payment):
            logger.info("Admin subscription detection omitted because evidence was incomplete")
            await send_message(
                chat_id,
                "The alert must include a bank transaction ID, amount and currency.",
                message_id,
            )
            return {"ok": True}
        await handle_detect_message(
            chat_id,
            message_id,
            detect_text,
            str(reply_sender.get("username") or "").lstrip("@") if reply_text else username,
            str(reply_sender.get("id") or "") if reply_text else sender_id,
            detected_by=f"telegram-admin-detect:{sender_identity(username, sender_id)}",
            payment=payment,
            evidence_message_id=str(reply_message.get("message_id") or message_id),
            merchant_message=reply_message,
        )
        return {"ok": True}

    if not looks_like_payment_alert(text):
        logger.info("Telegram update did not match a payment alert")
        return {"ok": True}

    if (chat_id not in TELEGRAM_ALLOWED_GROUP_IDS or not original_merchant_message(message)
            or "edited_message" in update or "edited_channel_post" in update):
        logger.warning(
            "Ignoring payment-like Telegram update from an untrusted sender is_bot=%s",
            sender.get("is_bot"),
        )
        return {"ok": True}

    payment = parse_payment_alert(text)
    logger.info(
        "Trusted payment alert parsed=%s currency=%s",
        bool(payment),
        payment.get("currency") if payment else None,
    )
    if not payment:
        await send_message(chat_id, "Could not find a payment amount in that message.", message_id)
        return {"ok": True}
    if not payment.get("orderCode") and not has_merchant_transaction(payment):
        logger.info("Trusted payment alert omitted because the order code was missing")
        await send_message(chat_id, "Payment detected but no order code found. Please check manually.", message_id)
        return {"ok": True}

    await handle_detect_message(
        chat_id,
        message_id,
        text,
        username,
        sender_id,
        detected_by=f"telegram-payway-bot:{sender_identity(username, sender_id)}",
        payment=payment,
        merchant_message=message,
        direct_payway_alert=(
            ADMIN_BOT_ENABLED and update.get("message") is message
            and chat.get("type") in {"group", "supergroup"} and not message.get("edit_date")
        ),
    )
    return {"ok": True}


def group_allowed(chat_id: str) -> bool:
    return not TELEGRAM_ALLOWED_GROUP_IDS or chat_id in TELEGRAM_ALLOWED_GROUP_IDS


def claim_update(update_id: str) -> bool:
    """Return False for a recently processed Telegram update ID."""
    if update_id in PROCESSED_UPDATE_IDS:
        return False
    PROCESSED_UPDATE_IDS[update_id] = None
    if len(PROCESSED_UPDATE_IDS) > MAX_PROCESSED_UPDATES:
        PROCESSED_UPDATE_IDS.popitem(last=False)
    return True


def looks_like_payment_alert(text: str) -> bool:
    payment_words = re.search(r"\b(ABA|PayWay|payment|paid|received|Trx|APV|approval)\b", text, re.IGNORECASE)
    return payment_words is not None and detect_amount(text) is not None


def detect_amount(text: str) -> str | None:
    payment = parse_payment_alert(text)
    return payment["amount"] if payment else None


def parse_payment_alert(text: str) -> dict | None:
    if len(text) > MAX_PAYMENT_ALERT_LENGTH:
        return None

    order_match = ORDER_CODE_RE.search(text)
    amount_match = None
    for pattern in AMOUNT_PATTERNS:
        match = pattern.search(text)
        if match:
            amount_match = match
            break
    if not amount_match:
        return None

    amount_groups = amount_match.groupdict()
    currency = normalize_currency(amount_groups.get("currency") or "USD")
    try:
        parsed_amount = Decimal(amount_groups["amount"])
        amount = str(parsed_amount.quantize(Decimal("0.01"))) if currency == "USD" else str(parsed_amount)
    except InvalidOperation:
        return None

    trx_match = PAYWAY_TRX_RE.search(text)
    apv_match = PAYWAY_APV_RE.search(text)
    payer_with_suffix_match = PAYER_WITH_SUFFIX_RE.search(text)
    payer_match = PAYER_RE.search(text)
    remark_match = REMARK_RE.search(text)
    date_match = TRANSACTION_DATE_RE.search(text)
    merchant_match = PAYMENT_MERCHANT_RE.search(text)
    return {
        "orderCode": order_match.group(0).upper() if order_match else None,
        "amount": amount,
        "currency": currency,
        "paywayTransactionId": trx_match.group(1) if trx_match else None,
        "paywayApprovalCode": apv_match.group(1) if apv_match else None,
        "payerName": (
            payer_with_suffix_match.group("name").strip()
            if payer_with_suffix_match
            else payer_match.group(1).strip() if payer_match else None
        ),
        "payerAccountLast3": payer_with_suffix_match.group("last3") if payer_with_suffix_match else None,
        "remark": remark_match.group(1) if remark_match else None,
        "transactionDateText": date_match.group(1).strip().rstrip(".") if date_match else None,
        "merchantName": merchant_match.group(1).strip() if merchant_match else None,
    }


def payment_sender_allowed(sender: dict) -> bool:
    sender_id = str(sender.get("id") or "")
    username = str(sender.get("username") or "").lower().lstrip("@")
    is_bot = bool(sender.get("is_bot"))
    if TELEGRAM_ALLOWED_PAYMENT_BOT_IDS:
        return is_bot and sender_id in TELEGRAM_ALLOWED_PAYMENT_BOT_IDS
    if TELEGRAM_ALLOWED_PAYMENT_BOT_USERNAMES and username in TELEGRAM_ALLOWED_PAYMENT_BOT_USERNAMES:
        return is_bot
    return False


def original_merchant_message(message: dict) -> bool:
    sender = message.get("from") or {}
    return bool(
        TELEGRAM_ALLOWED_PAYMENT_BOT_IDS
        and str(sender.get("id") or "") in TELEGRAM_ALLOWED_PAYMENT_BOT_IDS
        and sender.get("is_bot") is True
        and message.get("message_id")
        and not any(message.get(key) for key in (
            "forward_origin", "forward_from", "forward_from_chat", "forward_date", "is_automatic_forward",
            "sender_chat", "via_bot", "via_business_bot", "edit_date"
        ))
    )


def payment_sender_identity_available(sender: dict) -> bool:
    return bool(sender.get("id") or sender.get("username"))


def has_merchant_transaction(payment: dict) -> bool:
    return bool(
        payment.get("amount")
        and payment.get("currency")
        and payment.get("paywayTransactionId")
    )


def normalize_currency(value: str) -> str:
    marker = (value or "USD").upper()
    return "USD" if marker in {"$", "US$"} else marker


def sender_identity(username: str, sender_id: str) -> str:
    return username or sender_id or "telegram"


def command_payload(text: str, command: str) -> str:
    first, *rest = text.split(maxsplit=1)
    current_command = first.split("@", 1)[0]
    if current_command != command:
        return ""
    return rest[0].strip() if rest else ""


def command_name(text: str) -> str:
    if not text:
        return ""
    return text.split(maxsplit=1)[0].split("@", 1)[0]


async def handle_detect_message(
    chat_id: str,
    message_id: str,
    text: str,
    username: str,
    sender_id: str,
    detected_by: str = "telegram-bot",
    payment: dict | None = None,
    evidence_message_id: str | None = None,
    merchant_message: dict | None = None,
    direct_payway_alert: bool = False,
):
    payment = payment or parse_payment_alert(text)
    if not payment:
        await send_message(chat_id, "Could not find a payment amount in that message.", message_id)
        return

    payload = {
        "rawMessage": text,
        "detectedBy": detected_by,
        "telegramChatId": chat_id,
        "telegramMessageId": evidence_message_id or message_id,
        "telegramSenderUsername": username,
        "telegramSenderId": sender_id,
        "detectedOrderCode": payment.get("orderCode"),
        "detectedAmount": payment["amount"],
        "detectedCurrency": payment["currency"],
        "payerName": payment.get("payerName"),
        "payerAccountLast3": payment.get("payerAccountLast3"),
        "paywayTransactionId": payment["paywayTransactionId"],
        "paywayApprovalCode": payment["paywayApprovalCode"],
        "remark": payment.get("remark"),
        "transactionDateText": payment.get("transactionDateText"),
        "detectedMerchant": payment.get("merchantName"),
        "trustedMerchantAlert": original_merchant_message(merchant_message or {}),
        "merchantMessageAt": (
            datetime.fromtimestamp(merchant_message["date"], UTC).isoformat()
            if merchant_message and type(merchant_message.get("date")) is int else None
        ),
    }
    subscription_payment = not payment.get("orderCode") or payment["orderCode"].startswith("SUB")
    hosted_reference = HOSTED_REFERENCE_RE.fullmatch(payment.get("remark") or "")
    if subscription_payment or (hosted_reference and direct_payway_alert):
        operation = "payway-alert" if direct_payway_alert else "telegram-detect"
        endpoint = f"/api/v1/internal/subscription-payments/{operation}"
    else:
        endpoint = "/api/v1/internal/template-payments/telegram-detect"
    result = await post_to_backend(endpoint, payload)
    require_backend_delivery(result)
    data = result.get("data") or {}
    order_code = data.get("orderCode") or payment.get("orderCode")
    logger.info(
        "Backend telegram-detect response ok=%s status=%s currency=%s",
        result.get("ok"),
        data.get("status"),
        payment.get("currency"),
    )

    if subscription_payment:
        await reply_for_subscription_detection(chat_id, message_id, result, payment)
        return
    if result.get("ok") and data.get("status") == "PAID":
        await send_message(chat_id, payment_confirmed_reply(order_code, payment), message_id)
        return
    if result.get("ok") and data.get("status") == "PAID_PENDING_REVIEW":
        await send_message(chat_id, payment_pending_review_reply(order_code, payment), message_id)
        return
    reason = result.get("message") or data.get("message") or "Unknown backend response"
    await send_message(
        chat_id,
        f"❌ Payment verification failed\nReason: {reason}",
        message_id,
    )


async def reply_for_subscription_detection(chat_id: str, message_id: str, result: dict, payment: dict):
    data = result.get("data") or {}
    status = data.get("status")
    if TELEGRAM_EXPERIENCE_ENABLED:
        notice = localized_payment_notice(data.get("orderCode"), status if result.get("ok") else "FAILED", payment)
        await send_message(chat_id, notice, message_id)
        return
    if result.get("ok") and status == "PAID":
        lines = [
            "✅ Subscription payment confirmed",
            f"Order: {data.get('orderCode') or '—'}",
            f"Plan: {data.get('packageCode') or '—'}",
            f"Amount: {payment['currency']} {payment['amount']}",
            f"Payer: *{payment.get('payerAccountLast3') or '—'}",
        ]
        append_payment_metadata(lines, payment)
        lines.extend(["", "Subscription activated successfully."])
        await send_message(chat_id, "\n".join(lines), message_id)
        return
    if result.get("ok") and status == "ALREADY_PROCESSED":
        await send_message(
            chat_id,
            f"ℹ️ Payment already processed\nTrx ID: {payment.get('paywayTransactionId') or '—'}",
            message_id,
        )
        return
    if result.get("ok") and status == "UNMATCHED":
        await send_message(
            chat_id,
            "❌ No matching pending subscription\n"
            f"Amount: {payment['currency']} {payment['amount']}\n"
            f"Payer: *{payment.get('payerAccountLast3') or '—'}\n"
            f"Trx ID: {payment.get('paywayTransactionId') or '—'}",
            message_id,
        )
        return
    if result.get("ok") and status == "REVIEW_REQUIRED":
        await send_message(
            chat_id,
            "⚠️ Subscription payment requires manual review\n"
            f"Amount: {payment['currency']} {payment['amount']}\n"
            f"Payer: *{payment.get('payerAccountLast3') or '—'}\n"
            f"Trx ID: {payment.get('paywayTransactionId') or '—'}",
            message_id,
        )
        return
    reason = result.get("message") or data.get("message") or "Unknown backend response"
    await send_message(chat_id, f"❌ Payment verification failed\nReason: {reason}", message_id)


def payment_confirmed_reply(order_code: str, payment: dict) -> str:
    if TELEGRAM_EXPERIENCE_ENABLED:
        return localized_payment_notice(order_code, "PAID", payment)
    lines = [
        "✅ Payment confirmed automatically",
        f"Order: {order_code}",
        f"Amount: {payment['currency']} {payment['amount']}",
        "Template unlocked.",
    ]
    append_payment_metadata(lines, payment)
    return "\n".join(lines)


def payment_pending_review_reply(order_code: str, payment: dict) -> str:
    if TELEGRAM_EXPERIENCE_ENABLED:
        return localized_payment_notice(order_code, "PAID_PENDING_REVIEW", payment)
    lines = [
        "⚠️ Payment detected but pending review",
        f"Order: {order_code}",
        f"Amount: {payment['currency']} {payment['amount']}",
    ]
    append_payment_metadata(lines, payment)
    return "\n".join(lines)


def append_payment_metadata(lines: list[str], payment: dict):
    if payment.get("paywayTransactionId"):
        lines.append(f"Trx ID: {payment['paywayTransactionId']}")
    if payment.get("paywayApprovalCode"):
        lines.append(f"APV: {payment['paywayApprovalCode']}")


def localized_payment_notice(order_code: str | None, status: str | None, payment: dict) -> str:
    labels = V71_CATALOG["locales"][TELEGRAM_GROUP_LOCALE]
    state = V71_CATALOG["statusMap"].get(status, "unknown")
    icons = V71_CATALOG["icons"]
    lines = [labels["notification.payment.title"], "",
             f"{icons['field.reference']} {labels['field.reference']}: {order_code or '—'}",
             f"{icons.get('status.' + state, '')} {labels['field.status']}: {labels['status.' + state]}",
             f"{icons['field.amount']} {labels['field.amount']}: "
             f"{payment.get('currency', '—')} {payment.get('amount', '—')}"]
    for key, field in [("paywayTransactionId", "field.transaction"), ("paywayApprovalCode", "field.apv")]:
        if payment.get(key):
            lines.append(f"{icons[field]} {labels[field]}: {payment[key]}")
    if payment.get("payerAccountLast3"):
        lines.append(f"{icons['field.payer']} {labels['field.payer']}: ***{payment['payerAccountLast3']}")
    next_step = "payment.confirmedNext" if status in {"ACTIVE", "PAID", "VERIFIED"} else "payment.bankReview"
    lines.extend(["", "🏦 " + labels[next_step]])
    return "\n".join(lines)


async def post_to_backend(path: str, payload: dict):
    headers = {"X-ADMIN-PAYMENT-SECRET": ADMIN_PAYMENT_SECRET}
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            response = await client.post(f"{SPRING_API_BASE_URL}{path}", json=payload, headers=headers)
            body = response.json()
        except httpx.HTTPError as exc:
            return {"ok": False, "retryable": True, "message": f"Backend request failed ({type(exc).__name__})"}
        except ValueError:
            return {"ok": False, "retryable": True, "message": "Backend returned a non-JSON response"}

    if not isinstance(body, dict):
        return {"ok": False, "retryable": True, "message": "Backend returned an invalid response"}
    if response.status_code == 429 or response.status_code >= 500:
        return {"ok": False, "retryable": True, "message": "Backend is temporarily unavailable"}
    if response.status_code >= 400:
        return {"ok": False, "message": body.get("message") or response.reason_phrase}
    return {"ok": True, "data": body.get("data") or body}


def require_backend_delivery(result: dict):
    if result.get("retryable"):
        raise HTTPException(status_code=503, detail="Payment reconciliation is temporarily unavailable",
                            headers={"Retry-After": "1"})


async def reply_from_backend(chat_id: str, message_id: str, result: dict, success_prefix: str):
    if result.get("ok"):
        data = result.get("data") or {}
        message = data.get("message") or success_prefix
        await send_message(chat_id, f"{success_prefix}\n{message}", message_id)
    else:
        await send_message(chat_id, f"Failed: {result.get('message')}", message_id)


async def send_message(
    chat_id: str,
    text: str,
    reply_to_message_id: str | None = None,
    *,
    parse_mode: str | None = None,
    reply_markup: dict | None = None,
):
    if not TELEGRAM_BOT_TOKEN:
        logger.warning("sendMessage skipped: TELEGRAM_BOT_TOKEN is empty")
        return False
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {"chat_id": chat_id, "text": text}
    if parse_mode:
        payload["parse_mode"] = parse_mode
    if reply_markup:
        payload["reply_markup"] = reply_markup
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id
        payload["allow_sending_without_reply"] = True
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json=payload)
            result = resp.json()
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("sendMessage failed: %s", type(exc).__name__)
        return False
    if not result.get("ok"):
        logger.warning("sendMessage rejected for chat_id=%s: %s", chat_id, result.get("description"))
        return False
    logger.info("sendMessage delivered")
    return True


async def send_menu_link(chat_id: str, message_id: str, text: str, button_text: str, path: str):
    reply_markup = {
        "inline_keyboard": [
            [{"text": button_text, "url": f"{FRONTEND_BASE_URL}{path}"}],
        ]
    }
    await send_message_with_keyboard(chat_id, text, reply_markup, message_id)


async def send_main_menu(chat_id: str, message_id: str | None = None):
    await send_message_with_keyboard(chat_id, "📋 ម៉ឺនុយ:", MAIN_MENU_REPLY_KEYBOARD, message_id)


async def send_profile_card(
    chat_id: str,
    message_id: str | None,
    sender: dict,
    sender_id: str,
    username: str,
):
    first_name = str(sender.get("first_name") or "").strip()
    last_name = str(sender.get("last_name") or "").strip()
    full_name = " ".join(f"{first_name} {last_name}".split()) or "Telegram User"
    username_text = f"@{username}" if username else "មិនទាន់មាន"
    user_type = "Bot" if sender.get("is_bot") else "Telegram User"
    language = str(sender.get("language_code") or "").strip() or "មិនទាន់មាន"

    profile_text = (
        "👤 KOUPRENG PROFILE\n\n"
        "┌────────────────────\n"
        f"│ Name: {full_name}\n"
        f"│ Telegram ID: {sender_id or 'មិនទាន់មាន'}\n"
        f"│ Username: {username_text}\n"
        f"│ Type: {user_type}\n"
        f"│ Language: {language}\n"
        "└────────────────────\n\n"
        "Manage your Koupreng account below."
    )
    reply_markup = {
        "inline_keyboard": [
            [
                {"text": "👤 បើក Profile", "url": f"{FRONTEND_BASE_URL}/profile"},
                {"text": "📊 Dashboard", "url": f"{FRONTEND_BASE_URL}/dashboard"},
            ],
            [
                {"text": "💰 មើលតម្លៃ", "callback_data": "koupreng:pricing"},
                {"text": "📋 ម៉ឺនុយ", "callback_data": "koupreng:menu"},
            ],
        ]
    }
    await send_message_with_keyboard(chat_id, profile_text, reply_markup, message_id)


async def send_pricing_menu(chat_id: str, message_id: str | None = None):
    pricing_text = (
        "💰 មើលតម្លៃ Koupreng Invitation\n\n"
        "🛒 PRICE FORM\n"
        "┌────────────────────\n"
        "│ Product: សន្លឹកការឌីជីថល\n"
        "│ Packages: 3 កញ្ចប់\n"
        "│ Recommended: កញ្ចប់មាស ($169)\n"
        "└────────────────────\n\n"
        "Select package:\n"
        "• កញ្ចប់មង្គល - ឥតគិតថ្លៃ\n"
        "• កញ្ចប់មាស - $169\n"
        "• កញ្ចប់ពេជ្រ - តម្លៃពិគ្រោះ"
    )
    reply_markup = {
        "inline_keyboard": [
            [{"text": "កញ្ចប់មង្គល - ឥតគិតថ្លៃ", "callback_data": "koupreng:pricing:basic"}],
            [{"text": "⭐ កញ្ចប់មាស - $169", "callback_data": "koupreng:pricing:pro"}],
            [{"text": "កញ្ចប់ពេជ្រ - តម្លៃពិគ្រោះ", "callback_data": "koupreng:pricing:enterprise"}],
            [{"text": "🌐 មើលទំព័រតម្លៃ", "url": f"{FRONTEND_BASE_URL}/pricing"}],
        ]
    }
    await send_message_with_keyboard(chat_id, pricing_text, reply_markup, message_id)


async def send_pricing_plan_detail(chat_id: str, message_id: str | None, plan_id: str):
    plan = PRICING_PLAN_BY_ID.get(plan_id)
    if not plan:
        await send_pricing_menu(chat_id, message_id)
        return

    features = "\n".join(f"• {feature}" for feature in plan["features"])
    detail_text = (
        "🧾 PACKAGE DETAIL\n"
        "┌────────────────────\n"
        f"│ Plan: {plan['name']}\n"
        f"│ Price: {plan['price']}\n"
        "└────────────────────\n\n"
        f"{plan['desc']}\n\n"
        f"{features}"
    )
    reply_markup = {
        "inline_keyboard": [
            [{"text": plan["button"], "url": f"{FRONTEND_BASE_URL}{plan['path']}"}],
            [{"text": "« ត្រឡប់ទៅតម្លៃ", "callback_data": "koupreng:pricing"}],
        ]
    }
    await send_message_with_keyboard(chat_id, detail_text, reply_markup, message_id)


async def send_help_message(chat_id: str, message_id: str | None = None):
    reply_markup = {
        "inline_keyboard": [
            [
                {"text": "🎴 មើលគំរូ", "url": f"{FRONTEND_BASE_URL}/templates"},
                {"text": "💰 មើលតម្លៃ", "callback_data": "koupreng:pricing"},
            ],
            [
                {"text": "👤 គណនីខ្ញុំ", "callback_data": "koupreng:profile"},
                {"text": "📋 ម៉ឺនុយ", "callback_data": "koupreng:menu"},
            ],
            [
                {"text": "📩 Contact @ny_panha", "url": "https://t.me/ny_panha"},
            ],
        ]
    }
    await send_message_with_keyboard(
        chat_id,
        (
            "❓ KOUPRENG HELP & SUPPORT\n\n"
            "For assistance, contact admin: @ny_panha\n\n"
            "Steps:\n"
            "1. Click 🎴 មើលគំរូ to browse invitation templates\n"
            "2. Click 💰 មើលតម្លៃ to view packages\n"
            "3. Click 👤 គណនីខ្ញុំ to open your profile\n"
            "4. Login or register on the website\n"
            "5. Customize and share your invitation\n\n"
            f"🌐 Website: {FRONTEND_BASE_URL}"
        ),
        reply_markup,
        message_id,
    )


async def answer_callback_query(callback_query_id: str):
    if not TELEGRAM_BOT_TOKEN or not callback_query_id:
        return
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/answerCallbackQuery"
    payload = {"callback_query_id": callback_query_id}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            await client.post(url, json=payload)
    except httpx.HTTPError as exc:
        logger.warning("answerCallbackQuery failed: %s", type(exc).__name__)


async def send_photo(chat_id: str, photo: str, caption: str, reply_markup: dict | None = None) -> bool:
    """Send a photo with optional caption and inline keyboard. Returns True on success."""
    if not TELEGRAM_BOT_TOKEN:
        return False
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendPhoto"
    payload: dict = {"chat_id": chat_id, "photo": photo, "caption": caption}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json=payload)
            result = resp.json()
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("sendPhoto failed (%s); falling back to text", type(exc).__name__)
        return False
    if not result.get("ok"):
        logger.warning("sendPhoto failed: %s; falling back to text", result.get("description"))
        return False
    return True


async def send_message_with_keyboard(
    chat_id: str,
    text: str,
    reply_markup: dict | None = None,
    reply_to_message_id: str | None = None,
):
    if not TELEGRAM_BOT_TOKEN:
        logger.warning("sendMessage skipped: TELEGRAM_BOT_TOKEN is empty")
        return False
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    payload: dict = {"chat_id": chat_id, "text": text}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    if reply_to_message_id:
        payload["reply_to_message_id"] = reply_to_message_id
        payload["allow_sending_without_reply"] = True
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json=payload)
            result = resp.json()
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("sendMessage with keyboard failed (%s)", type(exc).__name__)
        return await send_message(chat_id, text, reply_to_message_id)
    if not result.get("ok"):
        logger.warning("sendMessage with keyboard rejected for chat_id=%s: %s", chat_id, result.get("description"))
        return await send_message(chat_id, text, reply_to_message_id)
    logger.info("sendMessage with keyboard delivered")
    return True
