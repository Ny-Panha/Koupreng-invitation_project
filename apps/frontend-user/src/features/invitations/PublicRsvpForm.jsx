import { useCallback, useEffect, useId, useRef, useState } from "react";
import { QRCode } from "react-qr-code";
import { rsvpService } from "@/features/rsvp/api/rsvpApi";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { normalizeInvitationLanguage } from "@/shared/i18n/invitationLanguage";
import WishesScrollViewport from "../templates/shared/v10/WishesScrollViewport";

const initialForm = {
    guestName: "",
    phone: "",
    responseStatus: "ATTENDING",
    attendeeCount: 1,
    mealPreference: "",
    message: "",
    wishPublicConsent: false,
};

const englishLabels = {
    receivedTitle: "RSVP received",
    receivedText: "Your response has been saved.",
    kicker: "RSVP",
    title: "Will you attend?",
    guestName: "Guest name",
    phone: "Phone",
    response: "Response",
    attending: "Attending",
    notAttending: "Not attending",
    maybe: "Maybe",
    attendeeCount: "Attendee count",
    fewerGuests: "Fewer guests",
    moreGuests: "More guests",
    message: "Message",
    submitting: "Submitting...",
    submit: "Submit RSVP",
    wishes: "Wishes",
    mealPreference: "Meal / dietary note (optional)",
    mealPreferencePlaceholder: "E.g. No beef, Vegetarian...",
    blessings: "Blessings from guests",
    guest: "Guest",
    qrPassTitle: "🎫 Check-in QR Pass",
    qrPassHint: "Show this QR code upon arrival at the wedding for check-in",
    editResponse: "Edit response",
    cancelEdit: "Back to QR Pass",
    table: "Table",
    seat: "Seat",
    copied: "Link copied!",
    copyLink: "Copy Pass Link",
    reminder: "Get a Telegram RSVP reminder",
    reminderOpen: "Open Telegram and press Start",
    reminderError: "Telegram reminders are unavailable. Try again later.",
    personalScope: "Verified personal invitation",
    generalScope: "Guest RSVP form",
    deadlinePrefix: "Please reply by",
    deadlineClosedTitle: "RSVP deadline has passed",
    deadlineClosedText: "New RSVP responses are closed for this event. Please contact the hosts directly if your plans changed.",
    maxGuestsHint: "Up to {max} guests",
    maxGuestsError: "Please enter at most {max} guests per invitation.",
    decliningCountHint: "0 seats reserved when unable to attend.",
    wishConsent: "Allow hosts to display my wish on the public blessing wall",
};

const khmerLabels = {
    receivedTitle: "បានទទួល RSVP",
    receivedText: "ការឆ្លើយតបរបស់អ្នកត្រូវបានរក្សាទុកហើយ។",
    kicker: "ការឆ្លើយតប",
    title: "តើលោកអ្នកនឹងចូលរួមដែរឬទេ?",
    guestName: "ឈ្មោះភ្ញៀវ",
    phone: "លេខទូរស័ព្ទ",
    response: "ការចូលរួម",
    attending: "ចូលរួម",
    notAttending: "មិនអាចចូលរួម",
    maybe: "ប្រហែលជាចូលរួម",
    attendeeCount: "ចំនួនភ្ញៀវ",
    fewerGuests: "បន្ថយចំនួនភ្ញៀវ",
    moreGuests: "បន្ថែមចំនួនភ្ញៀវ",
    message: "សារជូនពរ",
    submitting: "កំពុងផ្ញើ...",
    submit: "ផ្ញើ RSVP",
    wishes: "ពាក្យជូនពរ",
    mealPreference: "ចំណង់ចំណូលចិត្តម្ហូបអាហារ (ជាជម្រើស)",
    mealPreferencePlaceholder: "ឧ. មិនទទួលទានសាច់គោ ឬម្ហូបបួស...",
    blessings: "ពរជ័យពីភ្ញៀវ",
    guest: "ភ្ញៀវ",
    qrPassTitle: "🎫 ប័ណ្ណស្កេនចូលរួម (QR Pass)",
    qrPassHint: "បង្ហាញ QR នេះពេលមកដល់មាត់រោងការដើម្បី Check-in",
    editResponse: "កែប្រែការឆ្លើយតប",
    cancelEdit: "ត្រឡប់ទៅប័ណ្ណ QR វិញ",
    table: "តុ",
    seat: "កៅអី",
    copied: "បានចម្លងតំណភ្ជាប់!",
    copyLink: "ចម្លងតំណភ្ជាប់ QR Pass",
    reminder: "ទទួលការរំលឹក RSVP តាម Telegram",
    reminderOpen: "បើក Telegram ហើយចុច Start",
    reminderError: "ការរំលឹកតាម Telegram មិនអាចប្រើបានទេ។ សូមព្យាយាមពេលក្រោយ។",
    personalScope: "ការអញ្ជើញផ្ទាល់ខ្លួនដែលបានផ្ទៀងផ្ទាត់",
    generalScope: "ទម្រង់ឆ្លើយតប RSVP សម្រាប់ភ្ញៀវ",
    deadlinePrefix: "សូមឆ្លើយតបត្រឹមថ្ងៃ",
    deadlineClosedTitle: "ការទទួល RSVP ត្រូវបានបិទ",
    deadlineClosedText: "ថ្ងៃកំណត់ឆ្លើយតបបានផុតកំណត់ហើយ។ សូមទាក់ទងម្ចាស់កម្មវិធីដោយផ្ទាល់ ប្រសិនបើមានការផ្លាស់ប្តូរ។",
    maxGuestsHint: "អតិបរមា {max} នាក់",
    maxGuestsError: "សូមបញ្ចូលចំនួនភ្ញៀវមិនឱ្យលើសពី {max} នាក់។",
    decliningCountHint: "រក្សាកៅអី 0 នៅពេលមិនអាចចូលរួម។",
    wishConsent: "អនុញ្ញាតឱ្យម្ចាស់ផ្ទះបង្ហាញសារជូនពររបស់ខ្ញុំជាសាធារណៈ",
};

function parseDeadlineDate(value) {
    if (!value) return null;
    const raw = String(value).trim();
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T23:59:59`) : new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatRsvpSubmitError(err, language) {
    const status = err?.status ?? err?.response?.status;
    const kh = language === "kh";
    if (status === 409) {
        return kh
            ? "ការឆ្លើយតប RSVP នេះមានរួចហើយ ឬមានការកែប្រែព្រមគ្នា។ សូមផ្ទុកទំព័រឡើងវិញដើម្បីពិនិត្យប័ណ្ណ QR។"
            : "This RSVP already has a conflicting update. Reload the page to inspect your current confirmation.";
    }
    if (status === 410 || status === 404 || status === 403) {
        return kh
            ? "តំណអញ្ជើញនេះមិនត្រឹមត្រូវ ឬផុតកំណត់ហើយ។ សូមស្នើសុំតំណថ្មីពីម្ចាស់កម្មវិធី។"
            : "This invitation link is invalid, expired, or closed. Please ask the host for an updated link.";
    }
    if (status === 429) {
        return kh
            ? "មានការស្នើសុំច្រើនពេក។ សូមរង់ចាំមួយភ្លែត រួចព្យាយាមម្ដងទៀត។"
            : "Too many attempts right now. Please wait a moment and try again.";
    }
    return err?.message || (kh ? "មិនអាចផ្ញើ RSVP បានទេ។ សូមព្យាយាមម្ដងទៀត។" : "Could not submit RSVP");
}

export default function PublicRsvpForm(props) {
    // Each guest authority owns an independent state lifetime, including async writes.
    return <GuestRsvpSession key={JSON.stringify([props.slug, props.inviteToken, props.accessToken, props.demo])} {...props} />;
}

function GuestRsvpSession({
    slug,
    inviteToken,
    accessToken,
    languageMode,
    showPublicWishes = true,
    khmerLabels: useKhmerLabels = false,
    appearance,
    rsvpDeadline,
    maxGuests,
    mealOptions = [],
    allowMealPreference = false,
    demo = false,
    onRsvpSuccess,
}) {
    const language = languageMode ? normalizeInvitationLanguage(languageMode) : useKhmerLabels ? "kh" : "en";
    const palace = appearance === "palace";
    const labels = language === "kh" ? khmerLabels : language === "both"
        ? Object.fromEntries(Object.entries(englishLabels).map(([key, text]) => [key, `${khmerLabels[key]} / ${text}`]))
        : englishLabels;
    const deadlineDate = parseDeadlineDate(rsvpDeadline);
    const deadlineClosed = Boolean(deadlineDate && Date.now() > deadlineDate.getTime());
    const formattedDeadline = deadlineDate
        ? new Intl.DateTimeFormat(language === "kh" ? "km-KH" : "en-GB", { dateStyle: "medium" }).format(deadlineDate)
        : "";
    const parsedMaxGuests = Number.isFinite(Number(maxGuests)) && Number(maxGuests) > 0 ? Number(maxGuests) : null;

    const [form, setForm] = useState(initialForm);
    const countId = useId();
    const nameInput = useRef(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [copied, setCopied] = useState(false);
    const [wishes, setWishes] = useState([]);
    const [guestVerified, setGuestVerified] = useState(false);
    const [reminder, setReminder] = useState({ busy: false, error: false, url: "" });
    const sessionActive = useRef(true);
    useEffect(() => {
        sessionActive.current = true;
        return () => { sessionActive.current = false; };
    }, []);

    const loadWishes = useCallback(() => {
        if (demo || !slug || !showPublicWishes) return;
        rsvpService.publicWishes(slug, { token: inviteToken, accessToken })
            .then((items) => setWishes(Array.isArray(items) ? items : []))
            .catch(() => setWishes([]));
    }, [slug, inviteToken, accessToken, showPublicWishes, demo]);

    useEffect(() => {
        loadWishes();
    }, [loadWishes]);

    // Restore or fetch existing RSVP status so guest does not need to fill again
    useEffect(() => {
        if (demo) return;
        let active = true;
        const storageKey = slug ? `koupreng_guest_rsvp_${slug}` : "";

        // 1. If an inviteToken is available, fetch personalized guest view to see if already answered
        if (inviteToken) {
            invitationService.publicGuestView(slug, { token: inviteToken })
                .then((data) => {
                    if (!active || !data) return;
                    setGuestVerified(true);
                    if (data.rsvpStatus && data.rsvpStatus !== "PENDING") {
                        const existingData = {
                            guestName: data.guestName || "",
                            responseStatus: data.rsvpStatus,
                            attendeeCount: data.seatCount || 1,
                            inviteToken: inviteToken,
                            tableName: data.tableName,
                            seatNumber: data.seatNumber,
                        };
                        setSubmitted(existingData);
                    } else if (data.guestName) {
                        setForm((prev) => ({
                            ...prev,
                            guestName: data.guestName || prev.guestName,
                            attendeeCount: data.seatCount || prev.attendeeCount,
                        }));
                    }
                })
                .catch(() => {
                    // A cached receipt is never authority after a failed guest lookup.
                    if (active) setError(language === 'kh'
                        ? 'មិនអាចផ្ទៀងផ្ទាត់សំបុត្រអញ្ជើញបានទេ។ សូមផ្ទុកទំព័រឡើងវិញ ឬទាក់ទងម្ចាស់កម្មវិធី។'
                        : 'Could not verify this invitation. Reload or ask the host for a new link.');
                });
        } else if (storageKey) {
            // 2. If no token in URL, check device localStorage if guest already submitted for this slug
            try {
                const cached = JSON.parse(localStorage.getItem(storageKey) || "null");
                if (cached && (cached.responseStatus || cached.inviteToken)) {
                    setSubmitted(cached);
                }
            } catch {
                // ignore storage error
            }
        }

        return () => {
            active = false;
        };
    }, [slug, inviteToken, language, demo]);

    const update = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
    };

    const beginReminder = async () => {
        setReminder({ busy: true, error: false, url: "" });
        try {
            const link = await rsvpService.beginGuestTelegramReminders(slug, inviteToken);
            if (!sessionActive.current) return;
            const url = new URL(link.url);
            if (url.origin !== "https://t.me") throw new Error("Invalid Telegram URL");
            setReminder({ busy: false, error: false, url: url.href });
        } catch {
            if (sessionActive.current) setReminder({ busy: false, error: true, url: "" });
        }
    };

    const submit = async (event) => {
        event.preventDefault();
        if (loading || deadlineClosed) return;
        if ((!inviteToken || isEditing) && !String(form.guestName || "").trim()) {
            setError(language === "kh" ? "សូមបញ្ចូលឈ្មោះរបស់អ្នក។" : "Please enter your name before submitting.");
            if (palace) nameInput.current?.focus();
            return;
        }
        const countNum = Number(form.attendeeCount);
        if (palace && form.responseStatus !== "NOT_ATTENDING" && (!Number.isInteger(countNum) || countNum < 1)) {
            setError(language === "kh" ? "សូមជ្រើសរើសយ៉ាងតិចម្នាក់។" : "Choose at least one guest.");
            return;
        }
        if (parsedMaxGuests && form.responseStatus !== "NOT_ATTENDING" && countNum > parsedMaxGuests) {
            setError(labels.maxGuestsError.replace("{max}", String(parsedMaxGuests)));
            return;
        }
        if (demo) {
            setError("");
            setSubmitted({ guestName: form.guestName, responseStatus: form.responseStatus, attendeeCount: countNum });
            setIsEditing(false);
            return;
        }
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
            setError(language === "kh"
                ? "គ្មានការតភ្ជាប់អ៊ីនធឺណិត។ សូមភ្ជាប់ឡើងវិញ រួចផ្ញើ RSVP ម្ដងទៀត។"
                : "You are offline. Reconnect and try submitting your RSVP again.");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const payload = {
                ...form,
                attendeeCount: form.responseStatus === "NOT_ATTENDING" ? 0 : countNum,
                mealPreference: form.mealPreference?.trim() ? form.mealPreference.trim().slice(0, 255) : undefined,
                wishPublicConsent: Boolean(form.wishPublicConsent && String(form.message || "").trim()),
            };
            const response = inviteToken
                ? await rsvpService.submitPublicWithToken(slug, inviteToken, payload)
                : await rsvpService.submitPublic(slug, payload, { accessToken });

            if (!sessionActive.current) return;

            const finalToken = response?.inviteToken || inviteToken;
            const submittedData = {
                ...response,
                guestName: response?.guestName || form.guestName,
                responseStatus: response?.responseStatus || form.responseStatus,
                attendeeCount: response?.attendeeCount || Number(form.attendeeCount),
                inviteToken: finalToken,
            };

            setSubmitted(submittedData);
            setIsEditing(false);

            if (slug && !inviteToken) {
                const storageKey = `koupreng_guest_rsvp_${slug}`;
                try {
                    localStorage.setItem(storageKey, JSON.stringify(submittedData));
                } catch {
                    // ignore storage error
                }
            }

            if (finalToken && typeof window !== "undefined") {
                try {
                    const currentUrl = new URL(window.location.href);
                    if (currentUrl.searchParams.get("token") !== finalToken) {
                        currentUrl.searchParams.set("token", finalToken);
                        window.history.replaceState(null, "", currentUrl.toString());
                    }
                } catch {
                    // ignore storage error
                }
            }

            if (response?.message) {
                setWishes((current) => [response, ...current.filter((item) => item.id !== response.id)]);
            } else {
                loadWishes();
            }
            onRsvpSuccess?.(submittedData);
        } catch (err) {
            if (sessionActive.current) setError(formatRsvpSubmitError(err, language));
        } finally {
            if (sessionActive.current) setLoading(false);
        }
    };

    const effectiveToken = submitted?.inviteToken || inviteToken;
    const qrPassUrl = effectiveToken
        ? `${typeof window !== "undefined" ? window.location.origin : ""}/i/${slug}?token=${encodeURIComponent(effectiveToken)}`
        : (typeof window !== "undefined" ? window.location.href : "");

    const handleCopy = () => {
        if (typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(qrPassUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const showQrPass = submitted && !isEditing;

    return (
        <section className="pub-rsvp-live" data-appearance={palace ? "palace" : undefined}>
            {showQrPass ? (
                <div className="pub-rsvp-done" style={{ textAlign: "center", padding: "1.25rem 1rem" }}>
                    <div role="status">
                    <h2>{labels.receivedTitle}</h2>
                    <p style={{ margin: "0.5rem 0 1rem", opacity: 0.85 }}>
                        {demo ? (language === "kh" ? "នេះជាគំរូ។ ចម្លើយរបស់អ្នកមិនត្រូវបានផ្ញើទេ។" : "Your demo response stayed on this page.") : <>{submitted.guestName ? `${submitted.guestName}, ` : ""}{labels.receivedText}</>}
                    </p>
                    </div>

                    {demo ? null : (submitted.responseStatus === "ATTENDING" || submitted.responseStatus === "attending" || !submitted.responseStatus) ? (
                        <div style={{
                            background: "#fafaf9",
                            color: "#1c1917",
                            border: "1.5px dashed #b0926a",
                            borderRadius: "16px",
                            padding: "1.25rem",
                            maxWidth: "320px",
                            margin: "1rem auto 0",
                            boxShadow: "0 4px 14px rgba(176, 146, 106, 0.12)"
                        }}>
                            <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#78350f", marginBottom: "4px" }}>
                                {labels.qrPassTitle}
                            </div>
                            <p style={{ fontSize: "0.75rem", color: "#57534e", margin: "0 0 12px 0" }}>
                                {labels.qrPassHint}
                            </p>
                            <div style={{
                                background: "#ffffff",
                                padding: "10px",
                                borderRadius: "12px",
                                display: "inline-block",
                                border: "1px solid #e7e5e4",
                                boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
                            }}>
                                <QRCode
                                    id="rsvp-checkin-qr"
                                    value={qrPassUrl}
                                    size={145}
                                />
                            </div>
                            <div style={{ marginTop: "10px", fontSize: "0.95rem", fontWeight: 700, color: "#1c1917" }}>
                                {submitted.guestName || form.guestName}
                            </div>
                            <div style={{
                                display: "inline-block",
                                marginTop: "6px",
                                padding: "3px 12px",
                                borderRadius: "999px",
                                background: "#ecfdf5",
                                color: "#065f46",
                                fontSize: "0.75rem",
                                fontWeight: 600
                            }}>
                                ✓ {labels.attending} ({submitted.attendeeCount || 1})
                            </div>
                            {(submitted.tableName || submitted.seatNumber) && (
                                <div style={{
                                    display: "flex",
                                    justifyContent: "center",
                                    gap: "12px",
                                    marginTop: "10px",
                                    fontSize: "0.8rem",
                                    color: "#57534e"
                                }}>
                                    {submitted.tableName && <span><strong>{labels.table}:</strong> {submitted.tableName}</span>}
                                    {submitted.seatNumber && <span><strong>{labels.seat}:</strong> {submitted.seatNumber}</span>}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{
                            background: "#f8fafc",
                            color: "#1e293b",
                            border: "1px solid #cbd5e1",
                            borderRadius: "12px",
                            padding: "1rem",
                            maxWidth: "320px",
                            margin: "1rem auto 0"
                        }}>
                            <span style={{ fontSize: "1.2rem" }} aria-hidden="true">💌</span>
                            <p style={{ margin: "6px 0 0", fontSize: "0.85rem", color: "#334155" }}>
                                {submitted.responseStatus === "NOT_ATTENDING" ? labels.notAttending : labels.maybe}
                            </p>
                        </div>
                    )}

                    <div style={{ marginTop: "1.25rem", display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap" }}>
                        {effectiveToken && (
                            <button
                                type="button"
                                className="inv-secondary-btn"
                                style={{ fontSize: "0.8rem", padding: "8px 14px", minHeight: "44px" }}
                                onClick={handleCopy}
                            >
                                {copied ? `✓ ${labels.copied}` : labels.copyLink}
                            </button>
                        )}
                        <button
                            type="button"
                            className="inv-secondary-btn"
                            style={{ fontSize: "0.8rem", padding: "8px 14px", minHeight: "44px" }}
                            onClick={() => {
                                setForm((prev) => ({
                                    ...prev,
                                    guestName: submitted.guestName || prev.guestName,
                                    responseStatus: submitted.responseStatus || prev.responseStatus,
                                    attendeeCount: submitted.attendeeCount || prev.attendeeCount,
                                }));
                                setIsEditing(true);
                            }}
                        >
                            {labels.editResponse}
                        </button>
                    </div>
                </div>
            ) : deadlineClosed && !isEditing ? (
                <div className="pub-rsvp-closed" role="status" style={{ padding: "1.25rem", borderRadius: "14px", border: "1px solid #d6c5ab", background: "#faf6ee", color: "#2a1f10", textAlign: "center" }}>
                    <p className="pub-kicker">{labels.kicker}</p>
                    <h2 style={{ margin: "0 0 6px" }}>{labels.deadlineClosedTitle}</h2>
                    <p style={{ margin: 0, fontSize: "0.9rem", color: "#57534e" }}>{labels.deadlineClosedText}</p>
                </div>
            ) : (
                <form className="pub-rsvp-form" noValidate onSubmit={submit}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "8px" }}>
                        <div>
                            <p className="pub-kicker">{labels.kicker}</p>
                            <h2>{labels.title}</h2>
                            <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--pub-rsvp-context-color, #57534e)" }}>
                                {demo ? (language === "kh" ? "សាកល្បងបញ្ជាក់វត្តមាននៅក្នុងគំរូនេះ។" : "Try replying in this demo invitation.") : guestVerified ? labels.personalScope : labels.generalScope}
                                {formattedDeadline ? ` · ${labels.deadlinePrefix} ${formattedDeadline}` : ""}
                                {parsedMaxGuests ? ` · ${labels.maxGuestsHint.replace("{max}", String(parsedMaxGuests))}` : ""}
                            </p>
                        </div>
                        {isEditing && (
                            <button
                                type="button"
                                className="inv-secondary-btn"
                                style={{ fontSize: "0.8rem", padding: "8px 14px", minHeight: "44px" }}
                                onClick={() => setIsEditing(false)}
                            >
                                {labels.cancelEdit}
                            </button>
                        )}
                    </div>
                    {(!inviteToken || isEditing) && (
                        <div className="inv-form-grid">
                            <label>
                                {labels.guestName}
                                <input
                                    ref={nameInput}
                                    autoComplete="name"
                                    value={form.guestName}
                                    onChange={(event) => update("guestName", event.target.value)}
                                    required
                                />
                            </label>
                            <label>
                                {labels.phone}
                                <input
                                    type="tel"
                                    autoComplete="tel"
                                    value={form.phone}
                                    onChange={(event) => update("phone", event.target.value)}
                                />
                            </label>
                        </div>
                    )}
                    <div className="inv-form-grid">
                        {palace ? <fieldset className="pp-rsvp-response">
                            <legend>{labels.response}</legend>
                            <div className="pp-rsvp-options">{[['ATTENDING', labels.attending], ['NOT_ATTENDING', labels.notAttending], ['MAYBE', labels.maybe]].map(([value, label]) => (
                                <label key={value}>
                                    <input type="radio" name={`${countId}-response`} value={value} checked={form.responseStatus === value} onChange={() => update('responseStatus', value)} />
                                    <span>{label}</span>
                                </label>
                            ))}</div>
                        </fieldset> : ['floral', 'royal'].includes(appearance) ? <fieldset className={appearance === 'royal' ? 'rg-response-field' : 'kfg-response-field'}><legend>{labels.response}</legend><div className={appearance === 'royal' ? 'rg-attendance' : 'kfg-attendance'}>{[['ATTENDING', labels.attending], ['NOT_ATTENDING', labels.notAttending], ...(appearance === 'royal' ? [['MAYBE', labels.maybe]] : [])].map(([value, label]) => <label key={value}><input type="radio" name="responseStatus" value={value} checked={form.responseStatus === value} onChange={() => update('responseStatus', value)} /><span>{label}</span></label>)}</div></fieldset> : <label>
                            {labels.response}
                            <select
                                value={form.responseStatus}
                                onChange={(event) => update("responseStatus", event.target.value)}
                            >
                                <option value="ATTENDING">{labels.attending}</option>
                                <option value="NOT_ATTENDING">{labels.notAttending}</option>
                                <option value="MAYBE">{labels.maybe}</option>
                            </select>
                        </label>}
                        {palace || appearance === 'royal' ? <div className={palace ? "pp-rsvp-count" : "rg-guest-count"}><label htmlFor={countId}>{labels.attendeeCount}</label><div>
                            <button type="button" aria-label={labels.fewerGuests} disabled={Number(form.attendeeCount) <= Number(palace) || form.responseStatus === "NOT_ATTENDING"} onClick={() => update('attendeeCount', Math.max(Number(palace), Number(form.attendeeCount) - 1))}>−</button>
                            <input id={countId} type="number" min={Number(palace)} inputMode="numeric" max={parsedMaxGuests || undefined} disabled={form.responseStatus === "NOT_ATTENDING"} value={form.responseStatus === "NOT_ATTENDING" ? 0 : form.attendeeCount} onChange={event => update('attendeeCount', event.target.value)} />
                            <button type="button" aria-label={labels.moreGuests} disabled={form.responseStatus === "NOT_ATTENDING" || (parsedMaxGuests != null && Number(form.attendeeCount) >= parsedMaxGuests)} onClick={() => update('attendeeCount', Number(form.attendeeCount) + 1)}>+</button>
                        </div></div> : <label>
                            {labels.attendeeCount}
                            <input
                                type="number"
                                min="0"
                                max={parsedMaxGuests || undefined}
                                disabled={form.responseStatus === "NOT_ATTENDING"}
                                value={form.responseStatus === "NOT_ATTENDING" ? 0 : form.attendeeCount}
                                onChange={(event) => update("attendeeCount", event.target.value)}
                            />
                            {form.responseStatus === "NOT_ATTENDING" && (
                                <small style={{ display: "block", marginTop: "4px", fontSize: "0.75rem", color: "#57534e" }}>
                                    {labels.decliningCountHint}
                                </small>
                            )}
                        </label>}
                    </div>
                    {(allowMealPreference || (Array.isArray(mealOptions) && mealOptions.length > 0)) && form.responseStatus !== "NOT_ATTENDING" && (
                        <label>
                            {labels.mealPreference}
                            <input
                                type="text"
                                maxLength={255}
                                list={mealOptions.length ? `${countId}-meals` : undefined}
                                value={form.mealPreference || ""}
                                onChange={(event) => update("mealPreference", event.target.value)}
                                placeholder={labels.mealPreferencePlaceholder}
                            />
                            {mealOptions.length > 0 && (
                                <datalist id={`${countId}-meals`}>
                                    {mealOptions.map((opt, idx) => (
                                        <option key={`${opt}-${idx}`} value={opt} />
                                    ))}
                                </datalist>
                            )}
                        </label>
                    )}
                    <label>
                        {labels.message}
                        <textarea
                            value={form.message}
                            onChange={(event) => update("message", event.target.value)}
                            rows="3"
                        />
                    </label>
                    {String(form.message || "").trim() && (
                        <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "0.85rem", cursor: "pointer" }}>
                            <input
                                type="checkbox"
                                checked={Boolean(form.wishPublicConsent)}
                                onChange={(event) => update("wishPublicConsent", event.target.checked)}
                                style={{ marginTop: "4px" }}
                            />
                            <span>{labels.wishConsent}</span>
                        </label>
                    )}
                    {error && <div className="inv-error" role="alert" aria-live="assertive">{error}</div>}
                    <button className="inv-primary-btn" type="submit" disabled={loading} style={{ minHeight: "48px" }}>
                        {loading ? labels.submitting : labels.submit}
                    </button>
                    {guestVerified && !submitted && (
                        <div>
                            {reminder.url ? (
                                <a className="inv-secondary-btn" style={{ minHeight: "44px" }} href={reminder.url} target="_blank" rel="noreferrer">
                                    {labels.reminderOpen}
                                </a>
                            ) : (
                                <button className="inv-secondary-btn" style={{ minHeight: "44px" }} type="button" disabled={reminder.busy}
                                    onClick={beginReminder}>
                                    {labels.reminder}
                                </button>
                            )}
                            {reminder.error && <p role="status">{labels.reminderError}</p>}
                        </div>
                    )}
                </form>
            )}

            {showPublicWishes && wishes.length > 0 && (
                <div className="pub-wishes-wall">
                    <p className="pub-kicker">{labels.wishes}</p>
                    <h2>{labels.blessings}</h2>
                    <WishesScrollViewport
                        items={wishes}
                        visibleLimit={4}
                        as="div"
                        listClassName="pub-wishes-list"
                        ariaLabel={labels.blessings}
                        english={language === "en"}
                        renderItem={(wish, idx) => (
                            <article className="pub-wish-card" key={wish.id || `${wish.guestName}-${wish.respondedAt || idx}`}>
                                <p>{wish.message}</p>
                                <span>{wish.guestName || labels.guest}</span>
                            </article>
                        )}
                    />
                </div>
            )}
        </section>
    );
}
