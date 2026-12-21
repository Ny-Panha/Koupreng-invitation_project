import { PageSkeleton } from '@/shared/ui/LoadingState';
import AccessFailureState from "@/shared/access/AccessFailureState";
import { useEventWorkspace } from "../events/workspace/EventContext";
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useEffect, useId, useMemo, useState } from "react";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Users,
    CheckCircle2,
    Clock,
    Search,
    QrCode,
    RefreshCw,
    X,
    RotateCcw,
    Sparkles,
    TrendingUp,
    UserPlus,
    Gift,
    AlertTriangle,
    AlertCircle,
    WifiOff,
    Lock,
    Check,
} from "lucide-react";
import { useCheckInDesk } from "./hooks/useCheckInDesk";
import Modal from "@/shared/ui/Modal";
import { Pagination, SearchInput } from '@/shared/ui';
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import QrCameraScanner from "./components/QrCameraScanner";
import RecordSummary from '@/shared/ui/RecordSummary';
import "./InvitationPages.css";

function playBeep() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.16);
    } catch {
        // audio muted or blocked
    }
}

function playWarningBeep() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(320, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.28);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.28);
    } catch {
        // audio muted or blocked
    }
}

function SummaryCard({ label, value, subtitle, icon: Icon, theme = "gold" }) {
    const themeStyles = {
        gold: { bg: "var(--ui-theme-gold-soft, rgba(176, 146, 106, 0.14))", color: "var(--ui-theme-gold, #B0926A)" },
        green: { bg: "var(--ui-theme-success-soft, rgba(16, 185, 129, 0.12))", color: "var(--ui-theme-success, #059669)" },
        amber: { bg: "var(--ui-theme-warning-soft, rgba(245, 158, 11, 0.12))", color: "var(--ui-theme-warning, #d97706)" },
        emerald: { bg: "var(--ui-theme-gold-soft, rgba(176, 146, 106, 0.18))", color: "var(--app-gold)" },
    }[theme] || { bg: "var(--ui-theme-gold-soft, rgba(176, 146, 106, 0.14))", color: "var(--ui-theme-gold, #B0926A)" };

    return (
        <article className="checkin-kpi-card guest-stat">
            <div className="checkin-kpi-icon-wrap" style={{ background: themeStyles.bg, color: themeStyles.color }}>
                {Icon ? <Icon size={24} /> : null}
            </div>
            <div className="checkin-kpi-info">
                <span className="checkin-kpi-label">{label}</span>
                <strong className="checkin-kpi-value">{value}</strong>
                {subtitle && <span className="checkin-kpi-sub">{subtitle}</span>}
            </div>
        </article>
    );
}

export default function InvitationCheckInPage() {
    const [showDistribution,setShowDistribution]=useState(false);
  const uiCopy = useUiCopy();
    const fieldId = useId();
    const en = useLanguageStore(state => state.lang) === "en";
    const copy = (kh, english) => en ? english : kh;
    const { eventId, invitationId: rawInvitationId = eventId } = useParams();
    const navigate = useNavigate();
    const workspace = useEventWorkspace();
    const canRecordGifts = workspace?.isOwner !== false;
    const canManageGuests = workspace ? Boolean(workspace.can?.("MANAGE_GUESTS")) : true;
    const canCheckIn = workspace ? Boolean(workspace.can?.("MANAGE_CHECKIN")) : true;
    const limitedRoster = workspace?.isOwner === false && !canManageGuests;

    const {
        invitationId, persistenceMode, guests, summary, checkIns,
        token, setToken, note, setNote, tokenGiftAmount, setTokenGiftAmount,
        tokenGiftCurrency, setTokenGiftCurrency, search, setSearch,
        statusFilter, setStatusFilter, rosterPage, setRosterPage, rosterMeta, loading, saving, error, failure,
        scanOutcome, setScanOutcome, performScan,
        celebrationData, celebrationGiftAmount, setCelebrationGiftAmount,
        celebrationGiftCurrency, setCelebrationGiftCurrency, celebrationGiftError, dismissCelebration, duplicateWarning, setDuplicateWarning,
        walkInModalOpen, setWalkInModalOpen, walkInForm, setWalkInForm, pendingWalkIn,
        load, scan, handleCameraScan, manual, handleSaveCelebrationAndClose,
        handleCreateWalkInGuest, undoCheckIn,
    } = useCheckInDesk(rawInvitationId, { onCheckIn: playBeep, onDuplicate: playWarningBeep, limitedRoster, canRecordGifts, canManageGuests });

    const [lastSyncedAt, setLastSyncedAt] = useState(null);
    useEffect(() => {
        if (!loading && !error) {
            setLastSyncedAt(new Date());
        }
    }, [loading, error, guests, checkIns, summary]);

    const checkedGuestIds = useMemo(() => new Set(checkIns.map((item) => String(item.guestId))), [checkIns]);

    const filteredGuests = useMemo(() => {
        return guests.filter((guest) => {
            const isChecked = checkedGuestIds.has(String(guest.id));
            if (statusFilter === "pending" && isChecked) return false;
            if (statusFilter === "checked" && !isChecked) return false;

            const keyword = search.trim().toLowerCase();
            if (!keyword) return true;
            return (
                (guest.guestName || "").toLowerCase().includes(keyword) ||
                (guest.phone || "").toLowerCase().includes(keyword) ||
                (guest.email || "").toLowerCase().includes(keyword) ||
                (guest.tableNumber && String(guest.tableNumber).toLowerCase().includes(keyword)) ||
                (guest.groupName && guest.groupName.toLowerCase().includes(keyword))
            );
        });
    }, [guests, checkedGuestIds, statusFilter, search]);

    const collection = useCollectionPage(filteredGuests, `${search}:${statusFilter}`);
    const displayedGuests = limitedRoster ? filteredGuests : collection.visible;
    const turnoutPercentage = useMemo(() => {
        const total = summary?.totalGuests;
        const attended = summary?.checkedIn;
        if (!Number.isSafeInteger(total) || total <= 0 || !Number.isSafeInteger(attended) || attended < 0 || attended > total) return null;
        return Math.round((attended / total) * 100);
    }, [summary]);
    const completeSummary = [summary?.totalGuests,summary?.checkedIn,summary?.remaining].every(value => Number.isSafeInteger(value) && value >= 0)
        && summary.checkedIn + summary.remaining === summary.totalGuests;
    const scanTitle = scanOutcome && {
        OFFLINE: copy("ការតភ្ជាប់មិនដំណើរការ។ ត្រូវការផ្ទៀងផ្ទាត់ជាមួយម៉ាស៊ីនមេ។", "Connection unavailable. Live server verification required."),
        INVALID: copy("រកមិនឃើញសំបុត្រ QR នេះទេ។", "QR ticket not recognized."),
        WRONG_EVENT: copy("សំបុត្រ QR នេះសម្រាប់កម្មវិធីផ្សេង។", "This QR ticket belongs to a different event."),
        UNCONFIRMED: copy("មិនមានការបញ្ជាក់ពីការកត់ត្រាវត្តមានទេ។", "Check-in was not confirmed."),
        SUCCESS: copy(`បានកត់ត្រាវត្តមាន៖ ${scanOutcome.guestName}`, `Verified & checked in: ${scanOutcome.guestName}`),
    }[scanOutcome.status];

    if (loading) return <main className="inv-page"><PageSkeleton layout="table" label={copy("កំពុងផ្ទុកវត្តមាន…", "Loading check-in data…")} /></main>;

    return (
        <main className="inv-page">
            {/* Back Button Bar */}
            <div style={{ marginBottom: "20px" }}>
                <button
                    type="button"
                    className="checkin-back-nav-btn"
                    onClick={() => {
                        if (window.history.length > 1) {
                            navigate(-1);
                        } else {
                            navigate(`/dashboard/invitations/${invitationId}/guests`);
                        }
                    }}
                >
                    <ArrowLeft size={16} /> {copy("ត្រឡប់ក្រោយ", "Back")}
                </button>
            </div>

            {/* Duplicate Scan Warning Banner */}
            {duplicateWarning && (
                <div className="checkin-duplicate-banner" role="alert">
                    <AlertTriangle size={24} className="checkin-banner-icon" aria-hidden="true" />
                    <div className="checkin-banner-body">
                        <div className="checkin-banner-title">
                            {copy("ភ្ញៀវនេះបានកត់ត្រាវត្តមានរួចហើយ។", "This guest is already checked in.")}
                        </div>
                        <div className="checkin-banner-sub">
                            {uiCopy("ឈ្មោះ៖", "Name:")} <strong>{duplicateWarning.guestName}</strong> {uiCopy("• បានចូលនៅម៉ោង៖", "• Checked in at:")} {duplicateWarning.checkedInAt} ({duplicateWarning.source})
                        </div>
                    </div>
                    <button
                        type="button"
                        className="checkin-banner-close"
                        aria-label={copy("បិទការព្រមាន", "Dismiss warning")}
                        onClick={() => setDuplicateWarning(null)}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
            )}

            {scanOutcome && scanOutcome.status !== "DUPLICATE" && (
                <div
                    className={`checkin-scan-outcome checkin-scan-outcome--${scanOutcome.status.toLowerCase()}`}
                    role={scanOutcome.status === "SUCCESS" ? "status" : "alert"}
                >
                    {scanOutcome.status === "OFFLINE" ? (
                        <WifiOff size={22} className="checkin-banner-icon" aria-hidden="true" />
                    ) : scanOutcome.status === "SUCCESS" ? (
                        <CheckCircle2 size={22} className="checkin-banner-icon" aria-hidden="true" />
                    ) : (
                        <AlertCircle size={22} className="checkin-banner-icon" aria-hidden="true" />
                    )}
                    <div className="checkin-banner-body">
                        <div className="checkin-banner-title">{scanTitle}</div>
                        <div className="checkin-banner-sub">
                            {scanOutcome.status === "SUCCESS"
                                ? `${scanOutcome.tableNumber ? copy(`តុលេខ ${scanOutcome.tableNumber}`, `Table ${scanOutcome.tableNumber}`) : copy("រក្សាទុកក្នុងបញ្ជីវត្តមានរួចរាល់", "Saved to attendance log")}`
                                : scanOutcome.status === "INVALID" || scanOutcome.status === "WRONG_EVENT"
                                ? copy("ស្កេនសំបុត្រសម្រាប់កម្មវិធីនេះ ឬស្វែងរកឈ្មោះភ្ញៀវ។", "Scan a ticket for this event or find the guest by name.")
                                : scanOutcome.message}
                        </div>
                    </div>
                    <div className="checkin-banner-actions">
                        {scanOutcome.retryToken && (
                            <button
                                type="button"
                                className="checkin-banner-retry"
                                disabled={saving || !canCheckIn}
                                onClick={() => performScan(scanOutcome.retryToken, scanOutcome.retryWithGift)}
                            >
                                <RefreshCw size={14} aria-hidden="true" /> {copy("ព្យាយាមម្ដងទៀត", "Retry")}
                            </button>
                        )}
                        <button
                            type="button"
                            className="checkin-banner-close"
                            aria-label={copy("បិទលទ្ធផល", "Dismiss result")}
                            onClick={() => setScanOutcome(null)}
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}

            {/* Header Banner */}
            <div className="checkin-hero-banner inv-page-header">
                <div>
                    <h1 className="checkin-hero-title">{copy("កត់ត្រាវត្តមាន", "Check-in")}</h1>
                    {persistenceMode === "LOCAL_DRAFT" && <p role="status">{copy("សេចក្ដីព្រាងក្នុងឧបករណ៍ — ទិន្នន័យនៅតែក្នុងឧបករណ៍នេះ។", "Local draft. Records stay on this device.")}</p>}
                    {lastSyncedAt && (
                        <p style={{ margin: "6px 0 0", fontSize: "12.5px", color: "var(--ui-theme-muted)" }}>
                            {copy("ធ្វើបច្ចុប្បន្នភាពចុងក្រោយ៖", "Last synced:")}{" "}
                            {new Intl.DateTimeFormat(copy("km-KH", "en-US"), { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(lastSyncedAt)}
                            {turnoutPercentage !== null ? ` · ${turnoutPercentage}% ${copy("បានចូលរួម", "checked in")}` : ""}
                        </p>
                    )}
                </div>
                <div className="checkin-hero-actions">
                    <button
                        className="checkin-btn-primary"
                        type="button"
                        hidden={!canManageGuests} onClick={() => setWalkInModalOpen(true)}
                    >
                        <UserPlus size={16} /> {copy("បន្ថែមភ្ញៀវបន្ទាន់", "Add walk-in guest")}
                    </button>
                    <button
                        className="checkin-btn-secondary"
                        type="button"
                        hidden={!canManageGuests} onClick={() => navigate(`/dashboard/invitations/${invitationId}/guests`)}
                    >
                        <Users size={16} /> {uiCopy("បញ្ជីភ្ញៀវ", "Guests")}
                    </button>
                    <button
                        className="checkin-btn-secondary"
                        type="button"
                        onClick={() => load()}
                        title={uiCopy("ផ្ទុកឡើងវិញ", "Refresh")}
                    >
                        <RefreshCw size={15} /> {copy("ផ្ទុកឡើងវិញ", "Refresh")}
                    </button>
                </div>
            </div>

            {/* Mobile-first Quick Action Navigation Bar */}
            <nav className="checkin-mobile-nav" aria-label={copy("ផ្លូវកាត់កត់ត្រាវត្តមាន", "Check-in shortcuts")}>
                <a
                    href={`#${fieldId}-token`}
                    className="checkin-quick-anchor"
                    onClick={(e) => {
                        e.preventDefault();
                        const el = document.getElementById(`${fieldId}-token`);
                        if (el) {
                            el.focus();
                            el.scrollIntoView({ block: "center" });
                        }
                    }}
                >
                    <QrCode size={18} />
                    <span>{copy("ស្កេនកូដ", "Scan token")}</span>
                </a>
                <a
                    href="#checkin-guest-search"
                    className="checkin-quick-anchor"
                    onClick={(e) => {
                        e.preventDefault();
                        const el = document.getElementById("checkin-guest-search");
                        if (el) {
                            el.focus();
                            el.scrollIntoView({ block: "center" });
                        }
                    }}
                >
                    <Search size={18} />
                    <span>{copy("ស្វែងរកភ្ញៀវ", "Find guest")}</span>
                </a>
                {canManageGuests && (
                    <button
                        type="button"
                        className="checkin-quick-anchor checkin-quick-anchor--action"
                        onClick={() => setWalkInModalOpen(true)}
                    >
                        <UserPlus size={18} />
                        <span>{copy("ភ្ញៀវបន្ទាន់", "Walk-in guest")}</span>
                    </button>
                )}
            </nav>

            <section className="checkin-layout checkin-workspace-layout">
                {/* Left Column: Manual / Gun Scanner Token Form */}
                <form className="guest-form checkin-panel-card" onSubmit={scan}>
                    <div className="checkin-panel-header">
                        <h2 className="checkin-panel-title">
                            <QrCode size={20} color="#B0926A" /> {uiCopy("ស្កេនលេខកូដ", "Scan token")}
                        </h2>
                        <span style={{ fontSize: "0.78rem", color: "var(--app-gold)", fontWeight: 700, background: "rgba(176, 146, 106, 0.12)", padding: "3px 10px", borderRadius: "999px" }}>
                            {uiCopy("ឧបករណ៍ស្កេន ឬតំណ", "Scanner / Link")}
                        </span>
                    </div>

                    <div className="checkin-input-group">
                        <label htmlFor={`${fieldId}-token`}>
                            <span>{copy("តំណ QR ឬលេខសម្គាល់", "QR link or token")}</span>
                            {token && (
                                <button
                                    type="button"
                                    onClick={() => setToken("")}
                                    style={{
                                        border: "none",
                                        background: "none",
                                        color: "#94a3b8",
                                        cursor: "pointer",
                                        fontSize: "0.75rem",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "2px",
                                    }}
                                >
                                    <X size={12} /> {uiCopy("សម្អាត", "Clear")}
                                </button>
                            )}
                        </label>
                        <textarea
                            id={`${fieldId}-token`}
                            className="checkin-textarea"
                            value={token}
                            rows="2"
                            onChange={(event) => setToken(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter" && !event.shiftKey) {
                                    event.preventDefault();
                                    if (canCheckIn && !saving && token.trim()) {
                                        event.currentTarget.form?.requestSubmit();
                                    }
                                }
                            }}
                            placeholder={uiCopy("បិទភ្ជាប់តំណសំបុត្រអញ្ជើញ ឬលេខកូដ", "Paste /i/slug?token=... or token")}
                            required
                        />
                    </div>

                    {/* Quick Gift input during manual entry */}
                    <div className="checkin-input-group" hidden={!canRecordGifts}>
                        <label htmlFor={`${fieldId}-gift`}>
                            <span><Gift size={13} style={{ display: "inline", marginRight: "3px" }} /> {copy("ចងដៃ (មិនបាច់បំពេញ)", "Gift amount (optional)")}</span>
                        </label>
                        <div className="checkin-gift-row">
                            <input
                                id={`${fieldId}-gift`}
                                type="number"
                                className="checkin-gift-input"
                                value={tokenGiftAmount}
                                onChange={(e) => setTokenGiftAmount(e.target.value)}
                                placeholder={uiCopy("ចំនួនទឹកប្រាក់...", "Amount...")}
                            />
                            <div className="checkin-gift-currency-toggle">
                                <button
                                    type="button"
                                    className={`checkin-currency-btn ${tokenGiftCurrency === "USD" ? "active" : ""}`} aria-label="USD" aria-pressed={tokenGiftCurrency === "USD"}
                                    onClick={() => setTokenGiftCurrency("USD")}
                                >
                                    $
                                </button>
                                <button
                                    type="button"
                                    className={`checkin-currency-btn ${tokenGiftCurrency === "KHR" ? "active" : ""}`} aria-label="KHR" aria-pressed={tokenGiftCurrency === "KHR"}
                                    onClick={() => setTokenGiftCurrency("KHR")}
                                >
                                    ៛
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="checkin-input-group">
                        <label htmlFor={`${fieldId}-note`}>
                            <span>{copy("ចំណាំ", "Note")}</span>
                        </label>
                        <input
                            id={`${fieldId}-note`}
                            className="checkin-input"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder={uiCopy("ចំណាំ (ឧ. មកជាមួយគូស្នេហ៍...)", "Notes (e.g. bringing a partner...)")}
                        />
                    </div>

                    <button
                        className="checkin-submit-btn inv-primary-btn"
                        type="submit"
                        disabled={!canCheckIn || saving || !token.trim()}
                        aria-label={uiCopy("កត់ត្រាវត្តមាន", "Check in")}
                    >
                        {saving ? copy("កំពុងផ្ទៀងផ្ទាត់…", "Checking…") : uiCopy("កត់ត្រាវត្តមាន", "Check in")}
                    </button>

                    <div className="checkin-tip-box">
                        <strong>{copy("គន្លឹះ៖", "Tip:")}</strong> {copy("ប្រើឧបករណ៍ស្កេន QR ឬបិទភ្ជាប់តំណអញ្ជើញផ្ទាល់ខ្លួនរបស់ភ្ញៀវ។", "Use a USB QR scanner or paste the guest’s personal invitation link.")}
                    </div>
                </form>

                {/* Right Column: Guest List & Quick Check-In */}
                <section className="guest-table-panel checkin-panel-card">
                    <div className="checkin-panel-header">
                        <h2 className="checkin-panel-title">
                            <Users size={20} color="var(--ui-action)" /> {copy("បញ្ជីភ្ញៀវ និងការចូលរួម", "Guest list and attendance")}
                        </h2>
                        <span style={{ fontSize: "0.82rem", color: "var(--ui-theme-gold, var(--app-gold))", fontWeight: 700, background: "var(--ui-theme-gold-soft, rgba(176, 146, 106, 0.12))", padding: "3px 12px", borderRadius: "999px" }}>
                            {limitedRoster ? rosterMeta.totalElements : filteredGuests.length} {uiCopy("នាក់", "people")}
                        </span>
                    </div>

                    <Pagination {...(limitedRoster ? {page:rosterPage,size:50,total:rosterMeta.totalElements,onPageChange:setRosterPage} : collection.pagination)} loading={loading || saving} />
                    <div className="checkin-search-wrap">
                        <SearchInput id="checkin-guest-search" ariaLabel={copy('ស្វែងរកភ្ញៀវ', 'Search guest')} placeholder={copy('ស្វែងរកភ្ញៀវ', 'Search guest')} value={search} onChange={event => setSearch(event.target.value)} resultCount={limitedRoster ? rosterMeta.totalElements : filteredGuests.length} />
                        <div className="checkin-filter-tabs">
                            <button
                                type="button"
                                className={`checkin-tab-btn ${statusFilter === "all" ? "active" : ""}`}
                                onClick={() => setStatusFilter("all")}
                            >
                                {copy("ទាំងអស់", "All")} ({guests.length})
                            </button>
                            <button
                                type="button"
                                className={`checkin-tab-btn ${statusFilter === "pending" ? "active" : ""}`}
                                onClick={() => setStatusFilter("pending")}
                            >
                                {copy("រង់ចាំ", "Pending")} ({Math.max(0, guests.length - checkIns.length)})
                            </button>
                            <button
                                type="button"
                                className={`checkin-tab-btn ${statusFilter === "checked" ? "active" : ""}`}
                                onClick={() => setStatusFilter("checked")}
                            >
                                {copy("បានចូល", "Checked in")} ({checkIns.length})
                            </button>
                        </div>
                    </div>

                    <div className="guest-table-wrap" tabIndex={0} role="region" aria-label={copy("បញ្ជីភ្ញៀវកត់ត្រាវត្តមាន", "Guest roster")}>
                        <table className="checkin-guest-table guest-table checkin-roster-table" aria-label={copy("បញ្ជីភ្ញៀវកត់ត្រាវត្តមាន", "Guest roster")} data-testid="guest-roster-table">
                            <thead>
                                <tr>
                                    <th>{uiCopy("ភ្ញៀវ", "Guest")}</th>
                                    <th>{uiCopy("ទំនាក់ទំនង", "Contact")}</th>
                                    <th>{uiCopy("ស្ថានភាព", "Status")}</th>
                                    <th style={{ textAlign: "right" }}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayedGuests.map((guest) => {
                                    const checked = checkedGuestIds.has(String(guest.id));
                                    const initial = (guest.guestName || "G").charAt(0).toUpperCase();
                                    return (
                                        <tr key={guest.id}>
                                            <td data-label={uiCopy("ភ្ញៀវ", "Guest")}>
                                                <div className="checkin-guest-cell">
                                                    <div className="checkin-avatar">{initial}</div>
                                                    <div>
                                                        <div className="checkin-guest-name">
                                                            {guest.guestName}
                                                            {guest.groupName && (
                                                                <span className={`checkin-tag-pill ${guest.groupName.includes("VIP") ? "vip" : ""}`}>
                                                                    {guest.groupName}
                                                                </span>
                                                            )}
                                                            {guest.side && (
                                                                <span className="checkin-tag-pill">
                                                                    {guest.side}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {guest.tableNumber && (
                                                            <div style={{ marginTop: "4px" }}>
                                                                <span className="checkin-tag-pill table">
                                                                    {uiCopy("តុលេខ", "Table")} {guest.tableNumber}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td data-label={uiCopy("ទំនាក់ទំនង", "Contact")}>
                                                <div>
                                                    <span style={{ fontWeight: 600, color: "var(--app-ink, #1f2421)" }}>{guest.phone || copy("មិនមានលេខទូរស័ព្ទ", "No phone")}</span>
                                                    {guest.email ? <small style={{ color: "var(--app-muted, #5c4f3d)", display: "block" }}>{guest.email}</small> : null}
                                                </div>
                                            </td>
                                            <td data-label={uiCopy("ស្ថានភាព", "Status")}>
                                                {checked ? (
                                                    <span className="checkin-status-badge checked">
                                                        <CheckCircle2 size={13} /> {uiCopy("បានកត់ត្រាវត្តមាន", "Checked in")}
                                                    </span>
                                                ) : (
                                                    <span className="checkin-status-badge waiting">
                                                        <Clock size={13} /> {uiCopy("កំពុងរង់ចាំ", "Waiting")}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="checkin-action-cell" style={{ textAlign: "right" }}>
                                                <button
                                                    className={`checkin-row-btn inv-secondary-btn ${checked ? "is-checked" : "action-checkin"}`}
                                                    type="button"
                                                    disabled={!canCheckIn || saving || checked}
                                                    onClick={() => manual(guest)}
                                                    aria-label={checked ? "✓ Checked in" : uiCopy("កត់ត្រាវត្តមាន", "Check in")}
                                                >
                                                    {checked ? "✓ Checked in" : uiCopy("កត់ត្រាវត្តមាន", "Check in")}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {!filteredGuests.length && (
                                    <tr>
                                        <td colSpan="4" style={{ textAlign: "center", padding: "36px 16px", color: "var(--app-muted, #5c4f3d)" }}>
                                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                                                <Search size={28} color="var(--app-muted, #cbbeaa)" />
                                                <span>{uiCopy("រកមិនឃើញភ្ញៀវទេ។", "No guests found.")}</span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

            {/* KPI Statistics */}
            {summary && (
                <div className="checkin-stats-grid guest-stats checkin-stats">
                    <SummaryCard
                        label={copy("ភ្ញៀវសរុប", "Total guests")}
                        value={summary.totalGuests}
                        subtitle={copy("ភ្ញៀវសរុបក្នុងបញ្ជី", "Guests on your list")}
                        icon={Users}
                        theme="gold"
                    />
                    <SummaryCard
                        label={copy("បានចូលរួម", "Checked in")}
                        value={summary.checkedIn}
                        subtitle={copy("បានកត់ត្រាចូលរួមពិធី", "Recorded as present")}
                        icon={CheckCircle2}
                        theme="green"
                    />
                    <SummaryCard
                        label={copy("នៅសល់", "Remaining")}
                        value={summary.remaining}
                        subtitle={copy("ភ្ញៀវកំពុងរង់ចាំ", "Guests still expected")}
                        icon={Clock}
                        theme="amber"
                    />
                    <SummaryCard
                        label={copy("អត្រាវត្តមាន", "Attendance rate")}
                        value={turnoutPercentage == null ? '—' : `${turnoutPercentage}%`}
                        subtitle={`${summary.checkedIn} / ${summary.totalGuests} ${copy("នាក់", "guests")}`}
                        icon={TrendingUp}
                        theme="emerald"
                    />
                </div>
            )}

            {completeSummary && !error && <details className="checkin-distribution" onToggle={event => setShowDistribution(event.currentTarget.open)}><summary>{copy('មើលសមាមាត្រវត្តមាន', 'View attendance distribution')}</summary>{showDistribution && <RecordSummary kind="donut"
                title={copy('ស្ថានភាពវត្តមានភ្ញៀវ', 'Guest check-in status')}
                description={copy('សរុបបច្ចុប្បន្ន។ រាប់កំណត់ត្រាភ្ញៀវ មិនមែនចំនួនមនុស្ស ឬកៅអី។', 'Current summary counts guest records, rather than people or seats.')}
                centerLabel={copy('កំណត់ត្រាភ្ញៀវ', 'Guest records')}
                rows={[{key:'checked',label:copy('បានចូល', 'Checked in'),value:summary.checkedIn},{key:'pending',label:copy('មិនទាន់ចូល', 'Not checked in'),value:summary.remaining}]}
                selectedKey={statusFilter === 'all' ? undefined : statusFilter} onSelect={key => {setStatusFilter(statusFilter === key ? 'all' : key);setSearch('');}} />}</details>}

            {!canCheckIn && (
                <div className="checkin-readonly-banner" role="status">
                    <Lock size={18} aria-hidden="true" />
                    <span>{copy("មើលតែប៉ុណ្ណោះ — ត្រូវការសិទ្ធិ MANAGE_CHECKIN ដើម្បីស្កេន ឬកត់ត្រាវត្តមាន។", "Read-only attendance view — MANAGE_CHECKIN permission is required to record or undo attendance.")}</span>
                </div>
            )}

            {error && <AccessFailureState error={failure || error} feature="QR_CHECK_IN" permission="MANAGE_CHECKIN" />}

            {/* Live Camera Scanner */}
            <QrCameraScanner onScan={handleCameraScan} disabled={saving || !canCheckIn} />

            {/* Main Workstation 2-Columns */}
            </section>

            {/* Checked-In History Feed */}
            <section className="guest-table-panel checkin-list checkin-panel-card" style={{ marginTop: "24px" }}>
                <div className="checkin-panel-header">
                    <h2 className="checkin-panel-title">
                        <CheckCircle2 size={20} color="var(--ui-theme-success, #059669)" /> {uiCopy("ភ្ញៀវដែលបានកត់ត្រាវត្តមាន", "Checked-in guests")}
                    </h2>
                    <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--ui-theme-success, #059669)", background: "var(--ui-theme-success-soft, rgba(16, 185, 129, 0.12))", padding: "3px 12px", borderRadius: "999px" }}>
                        {uiCopy("សរុប", "Total")} {checkIns.length} {uiCopy("នាក់", "people")}
                    </span>
                </div>

                <div className="guest-table-wrap" tabIndex={0} role="region" aria-label={copy("បញ្ជីចូលរួមចុងក្រោយ", "Recent check-ins")}>
                    <table className="checkin-guest-table guest-table" aria-label={copy("បញ្ជីចូលរួមចុងក្រោយ", "Recent check-ins")} data-testid="recent-checkins-table">
                        <thead>
                            <tr>
                                <th>{uiCopy("ភ្ញៀវ", "Guest")}</th>
                                <th>{uiCopy("ប្រភព", "Source")}</th>
                                <th>{uiCopy("បានកត់ត្រាវត្តមាន", "Checked in")}</th>
                                <th style={{ textAlign: "right" }}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {checkIns.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <div style={{ fontWeight: 700, color: "var(--app-ink, #1f2421)" }}>
                                            {item.guestName || uiCopy("ភ្ញៀវ", "Guest")}
                                            {item.tableNumber && (
                                                <span className="checkin-tag-pill table" style={{ marginLeft: "8px" }}>
                                                    {uiCopy("តុ", "Table")} {item.tableNumber}
                                                </span>
                                            )}
                                        </div>
                                        {item.giftAmount && (
                                            <div style={{ fontSize: "0.8rem", color: "var(--ui-theme-success, #0f766e)", fontWeight: 700, marginTop: "2px" }}>
                                                {uiCopy("🎁 ចងដៃ៖", "🎁 Gift:")} {item.giftAmount} {item.giftCurrency || "USD"}
                                            </div>
                                        )}
                                        {item.note && (
                                            <div style={{ fontSize: "0.78rem", color: "var(--app-muted, #5c4f3d)", marginTop: "2px" }}>
                                                📝 {item.note}
                                            </div>
                                        )}
                                    </td>
                                    <td>
                                        <span
                                            style={{
                                                display: "inline-flex",
                                                padding: "3px 8px",
                                                borderRadius: "6px",
                                                fontSize: "0.74rem",
                                                fontWeight: 600,
                                                background: item.source?.includes("Camera") ? "var(--ui-theme-success-soft, #ecfdf5)" : "var(--app-subtle, #f7f1e6)",
                                                color: item.source?.includes("Camera") ? "var(--ui-theme-success, #0f766e)" : "var(--app-muted, #78664f)",
                                                border: "1px solid var(--app-border)",
                                            }}
                                        >
                                            {item.source || "Manual"}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ fontSize: "0.82rem", color: "var(--app-ink, #1f2421)", fontWeight: 600 }}>
                                            {item.checkedInAt
                                                ? new Intl.DateTimeFormat(en ? "en" : "km", {
                                                      dateStyle: "medium",
                                                      timeStyle: "short",
                                                  }).format(new Date(item.checkedInAt))
                                                : "—"}
                                        </div>
                                    </td>
                                    <td style={{ textAlign: "right" }}>
                                        {canCheckIn && (
                                            <button
                                                type="button"
                                                className="checkin-undo-btn"
                                                disabled={saving}
                                                onClick={() => undoCheckIn(item)}
                                                title={uiCopy("ដកការកត់ត្រាវត្តមានវិញ", "Undo check-in")}
                                            >
                                                <RotateCcw size={12} aria-hidden="true" /> {uiCopy("ដកចេញ", "Remove")}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {!checkIns.length && (
                                <tr>
                                    <td colSpan="4" style={{ textAlign: "center", padding: "36px 16px", color: "var(--app-muted, #64748b)" }}>
                                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                                            <Clock size={28} color="var(--app-muted, #cbd5e1)" />
                                            <span>{uiCopy("មិនទាន់មានការកត់ត្រាវត្តមានទេ។", "No check-ins yet.")}</span>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Instant Celebration & Seating Pop-up Modal */}
            {celebrationData && (
                <Modal isOpen onClose={dismissCelebration} showHeader={false} ariaLabel={copy("កត់ត្រាវត្តមាន", "Check-in details")} closeOnBackdropClick={false} closeDisabled={saving} className="checkin-accessible-modal">
                    <div className="checkin-modal" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            className="checkin-modal-x"
                            onClick={dismissCelebration}
                            disabled={saving}
                            aria-label={copy("បិទ", "Close")}
                        >
                            <X size={18} />
                        </button>

                        <div className="checkin-modal-inner">
                            <h3 className="checkin-modal-title">
                                <Sparkles size={22} /> {copy("កត់ត្រាវត្តមានបានជោគជ័យ", "Checked in")}
                            </h3>

                            <div style={{ textAlign: "center", margin: "14px 0 16px" }}>
                                <div className="checkin-celebration-guest">
                                    {celebrationData.guestName}
                                </div>
                            </div>

                            <div className="checkin-table-display-card">
                                <div className="checkin-table-label">{copy("កន្លែងអង្គុយ", "Seating table")}</div>
                                <div className={celebrationData.tableNumber ? "checkin-table-number-huge" : "checkin-table-unassigned"}>
                                    {celebrationData.tableNumber ? copy(`តុលេខ ${celebrationData.tableNumber}`, `Table ${celebrationData.tableNumber}`) : copy("មិនមានតុដែលបានកំណត់", "No table assigned")}
                                </div>
                                <div className="checkin-meta-tags">
                                    {celebrationData.groupName && (
                                        <span className="checkin-tag-pill vip">{uiCopy("ក្រុម៖", "Group:")} {celebrationData.groupName}</span>
                                    )}
                                    {celebrationData.side && (
                                        <span className="checkin-tag-pill">{uiCopy("ផ្នែក៖", "Side:")} {celebrationData.side}</span>
                                    )}
                                </div>
                            </div>

                            {/* Quick Gift Section inside celebration */}
                            <div className="checkin-gift-section" hidden={!canRecordGifts}>
                                <div className="checkin-gift-title">
                                    <Gift size={16} /> {copy("កត់ត្រាចងដៃ", "Record a gift")}
                                </div>
                                {celebrationGiftError && <p className="checkin-gift-error" role="alert">
                                    {copy("វត្តមានត្រូវបានកត់ត្រារួចហើយ។ សូមពិនិត្យបញ្ជីចំណងដៃមុនព្យាយាមម្ដងទៀត។", "Attendance is recorded. Check the gift ledger before retrying.")}
                                    {" "}{celebrationGiftError}
                                </p>}
                                <div className="checkin-gift-row">
                                    <input aria-label={copy("ចំនួនចងដៃ", "Gift amount")}
                                        type="number"
                                        className="checkin-gift-input"
                                        placeholder={uiCopy("ចំនួនទឹកប្រាក់ចងដៃ...", "Gift amount...")}
                                        value={celebrationGiftAmount}
                                        onChange={(e) => setCelebrationGiftAmount(e.target.value)}
                                        autoFocus
                                    />
                                    <div className="checkin-gift-currency-toggle">
                                        <button
                                            type="button"
                                            className={`checkin-currency-btn ${celebrationGiftCurrency === "USD" ? "active" : ""}`} aria-label="USD" aria-pressed={celebrationGiftCurrency === "USD"}
                                            onClick={() => setCelebrationGiftCurrency("USD")}
                                        >
                                            $
                                        </button>
                                        <button
                                            type="button"
                                            className={`checkin-currency-btn ${celebrationGiftCurrency === "KHR" ? "active" : ""}`} aria-label="KHR" aria-pressed={celebrationGiftCurrency === "KHR"}
                                            onClick={() => setCelebrationGiftCurrency("KHR")}
                                        >
                                            ៛
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="checkin-form-actions">
                                <button
                                    type="button"
                                    className="checkin-btn-submit"
                                    disabled={saving}
                                    onClick={handleSaveCelebrationAndClose}
                                >
                                    <Check size={18} /> {celebrationGiftAmount ? uiCopy("កត់ត្រាចងដៃ និងរួចរាល់", "Save gift & finish") : uiCopy("យល់ព្រម ទៅភ្ញៀវបន្ទាប់", "Next guest")}
                                </button>
                            </div>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Quick Add Walk-in Guest Modal */}
            {walkInModalOpen && (
                <Modal isOpen onClose={() => setWalkInModalOpen(false)} showHeader={false} ariaLabel={copy("បន្ថែមភ្ញៀវបន្ទាន់", "Walk-in guest")} closeOnBackdropClick={!saving} closeOnEscape={!saving} className="checkin-accessible-modal">
                    <div className="checkin-modal" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            className="checkin-modal-x"
                            onClick={() => setWalkInModalOpen(false)}
                            aria-label={copy("បិទ", "Close")}
                        >
                            <X size={18} />
                        </button>

                        <div className="checkin-modal-inner">
                            <form onSubmit={handleCreateWalkInGuest}>
                                {pendingWalkIn && <p role="status">{pendingWalkIn.guest.guestName} {uiCopy("ត្រូវបានកត់ត្រារួចហើយ។", "is registered.")} {pendingWalkIn.attendance ? uiCopy("បានរក្សាទុកវត្តមានរួចហើយ។ សូមកត់ត្រាចងដៃម្ដងទៀតប៉ុណ្ណោះ។", "Attendance is saved; retry the gift only.") : uiCopy("កត់ត្រាវត្តមានម្ដងទៀត ដោយមិនបង្កើតភ្ញៀវថ្មី។", "Retry attendance without creating another guest.")}</p>}
                                <h3 className="checkin-modal-title">
                                    <UserPlus size={22} /> {copy("បន្ថែមភ្ញៀវបន្ទាន់", "Walk-in guest")}
                                </h3>

                                <div className="checkin-field">
                                    <label htmlFor={`${fieldId}-walk-name`}>
                                        <span>{copy("ឈ្មោះភ្ញៀវ", "Guest name")} <em style={{ color: "#dc2626", fontStyle: "normal" }}>*</em></span>
                                    </label>
                                    <input id={`${fieldId}-walk-name`}
                                        required
                                        value={walkInForm.name}
                                        disabled={saving || Boolean(pendingWalkIn)}
                                        onChange={(e) => setWalkInForm({ ...walkInForm, name: e.target.value })}
                                        placeholder={uiCopy("ឧ. ឯកឧត្តម ជា សំណាង", "e.g. Mr. Chea Samnang")}
                                        autoFocus
                                    />
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <div className="checkin-field">
                                        <label htmlFor={`${fieldId}-walk-table`}>
                                            <span>{copy("លេខតុ", "Table number")}</span>
                                        </label>
                                        <input id={`${fieldId}-walk-table`}
                                            value={walkInForm.table}
                                            onChange={(e) => setWalkInForm({ ...walkInForm, table: e.target.value })}
                                            placeholder={uiCopy("ឧ. 05 ឬ VIP-01", "e.g. 05 or VIP-01")}
                                        />
                                    </div>
                                    <div className="checkin-field">
                                        <label htmlFor={`${fieldId}-walk-phone`}>
                                            <span>{copy("លេខទូរស័ព្ទ", "Phone")}</span>
                                        </label>
                                        <input id={`${fieldId}-walk-phone`}
                                            value={walkInForm.phone}
                                            onChange={(e) => setWalkInForm({ ...walkInForm, phone: e.target.value })}
                                            placeholder="012 345 678"
                                        />
                                    </div>
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                    <div className="checkin-field">
                                        <label htmlFor={`${fieldId}-walk-group`}>
                                            <span>{copy("ក្រុម", "Group")}</span>
                                        </label>
                                        <select id={`${fieldId}-walk-group`}
                                            value={walkInForm.group}
                                            onChange={(e) => setWalkInForm({ ...walkInForm, group: e.target.value })}
                                        >
                                            <option value="ភ្ញៀវទូទៅ">{uiCopy("ភ្ញៀវទូទៅ", "General guest")}</option>
                                            <option value="ភ្ញៀវកិត្តិយស VIP">{uiCopy("ភ្ញៀវកិត្តិយស", "VIP guest")}</option>
                                            <option value="មិត្តភក្តិ">{uiCopy("មិត្តភក្តិ", "Friend")}</option>
                                            <option value="សាច់ញាតិ">{uiCopy("សាច់ញាតិ", "Relative")}</option>
                                            <option value="មិត្តរួមការងារ">{uiCopy("មិត្តរួមការងារ", "Coworker")}</option>
                                        </select>
                                    </div>
                                    <div className="checkin-field">
                                        <label htmlFor={`${fieldId}-walk-side`}>
                                            <span>{copy("ផ្នែក", "Side")}</span>
                                        </label>
                                        <select id={`${fieldId}-walk-side`}
                                            value={walkInForm.side}
                                            onChange={(e) => setWalkInForm({ ...walkInForm, side: e.target.value })}
                                        >
                                            <option value="ខាងកូនកំលោះ">{uiCopy("ខាងកូនកំលោះ", "Groom Side")}</option>
                                            <option value="ខាងកូនក្រមុំ">{uiCopy("ខាងកូនក្រមុំ", "Bride Side")}</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="checkin-gift-section" hidden={!canRecordGifts}>
                                    <div className="checkin-gift-title">
                                        <Gift size={16} /> {copy("ចងដៃ (មិនបាច់បំពេញ)", "Gift amount (optional)")}
                                    </div>
                                    <div className="checkin-gift-row">
                                        <input aria-label={copy("ចំនួនចងដៃ", "Gift amount")}
                                            type="number"
                                            className="checkin-gift-input"
                                            placeholder={uiCopy("ទឹកប្រាក់...", "Amount...")}
                                            value={walkInForm.gift}
                                            onChange={(e) => setWalkInForm({ ...walkInForm, gift: e.target.value })}
                                        />
                                        <div className="checkin-gift-currency-toggle">
                                            <button
                                                type="button"
                                                className={`checkin-currency-btn ${walkInForm.currency === "USD" ? "active" : ""}`} aria-label="USD" aria-pressed={walkInForm.currency === "USD"}
                                                onClick={() => setWalkInForm({ ...walkInForm, currency: "USD" })}
                                            >
                                                $
                                            </button>
                                            <button
                                                type="button"
                                                className={`checkin-currency-btn ${walkInForm.currency === "KHR" ? "active" : ""}`} aria-label="KHR" aria-pressed={walkInForm.currency === "KHR"}
                                                onClick={() => setWalkInForm({ ...walkInForm, currency: "KHR" })}
                                            >
                                                ៛
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="checkin-form-actions">
                                    <button
                                        type="button"
                                        className="checkin-btn-cancel"
                                        onClick={() => setWalkInModalOpen(false)}
                                    >
                                        {uiCopy("បោះបង់", "Cancel")}
                                    </button>
                                    <button
                                        type="submit"
                                        className="checkin-btn-submit"
                                        disabled={saving}
                                    >
                                        <UserPlus size={18} /> {copy("បន្ថែម និងកត់ត្រាវត្តមាន", "Add and check in")}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </Modal>
            )}
        </main>
    );
}
