import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { getTemplateById } from "../../templates/data/templatesData";
import EventIdentityArtwork from './EventIdentityArtwork';
import { EVENT_TYPES } from "../onboarding/eventFields";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { formatLocalDate } from "@/shared/utils/localDate";
import { eventProvenance } from '../model/eventListModel';
import {
  Calendar,
  Clock,
  MapPin,
  Palette,
  LayoutDashboard,
  Edit3,
  Eye,
  Trash2,
  MoreVertical,
  Heart,
  AlertCircle,
} from "lucide-react";

export function EventCard({
  draft,
  onManage,
  onEdit,
  onDelete,
  onPreview,
  onReviewAccess,
  t,
  featured = false,
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const en = useLanguageStore((s) => s.lang) === "en";

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMenu();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const items = dropdownRef.current?.querySelectorAll("button");
        if (!items || items.length === 0) return;
        const itemsArr = Array.from(items);
        const idx = itemsArr.indexOf(document.activeElement);
        if (event.key === "ArrowDown") {
          const next = idx < itemsArr.length - 1 ? idx + 1 : 0;
          itemsArr[next]?.focus();
        } else {
          const prev = idx > 0 ? idx - 1 : itemsArr.length - 1;
          itemsArr[prev]?.focus();
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    // Auto-focus first item when opened
    const firstButton = dropdownRef.current?.querySelector("button");
    firstButton?.focus();

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen, closeMenu]);

  let designTemplateId = "";
  try {
    if (draft?.designJson) {
      const parsed =
        typeof draft.designJson === "string"
          ? JSON.parse(draft.designJson)
          : draft.designJson;
      designTemplateId = parsed?.templateId || parsed?.presetId || "";
    }
  } catch {
    designTemplateId = "";
  }

  const template = getTemplateById(
    draft?.templateCode || draft?.templateId || designTemplateId || draft?.presetId
  );

  // Clearly separate event title from template style/name
  const title =
    draft?.title ||
    draft?.event?.title ||
    (draft?.groomName && draft?.brideName
      ? `${draft.groomName} & ${draft.brideName}`
      : "") ||
    (en ? "Wedding Celebration" : "សិរីមង្គលអាពាហ៍ពិពាហ៍");

  const coupleText =
    draft.couple?.groom && draft.couple?.bride
      ? `${draft.couple.groom} & ${draft.couple.bride}`
      : draft.groomName && draft.brideName
      ? `${draft.groomName} & ${draft.brideName}`
      : "";

  const dateText =
    draft.event?.date ||
    draft.eventDate ||
    (t ? t("noDate") : null) ||
    (en ? "Date to be announced" : "មិនទាន់កំណត់កាលបរិច្ឆេទ");
  const timeText = draft.event?.receptionTime || draft.eventTime || "";

  const isLocalDraft = Boolean(
    draft.syncStatus === "LOCAL_ONLY" ||
    draft.isLocal === true ||
    String(draft.id || "").startsWith("draft-") ||
    (String(draft.id || "").startsWith("wed-") && !draft.backendInvitationId)
  );
  const provenance = eventProvenance(draft);
  const isServerEvent = Boolean(provenance.serverId) && !provenance.resume;

  const isPublished = draft.status
    ? draft.status === "PUBLISHED"
    : Boolean(draft.publishedAt);
  const statusLabel =
    draft.syncStatus === "SYNC_FAILED"
      ? (en ? "Sync failed" : "Sync បរាជ័យ")
      : isLocalDraft
      ? (en ? "Local draft" : "ព្រាងលើឧបករណ៍នេះ")
      : draft.status === "UNPUBLISHED"
      ? en
        ? "Unpublished"
        : "ផ្អាកផ្សាយ"
      : draft.status === "ARCHIVED"
      ? en
        ? "Archived"
        : "ទុកក្នុងបណ្ណសារ"
      : isPublished
      ? (t && t("badgePublished")) || (en ? "Published" : "បានផ្សាយ")
      : (t && t("badgeDraft")) || (en ? "Draft" : "ព្រាង");

  const badgeToneClass =
    draft.syncStatus === "SYNC_FAILED"
      ? "event-card-badge--sync-failed"
      : isLocalDraft
      ? "event-card-badge--local"
      : isPublished
      ? "event-card-badge--published"
      : draft.status === "UNPUBLISHED"
      ? "event-card-badge--unpublished"
      : "event-card-badge--draft";

  const eventTypeName =
    EVENT_TYPES.find((type) => type[0] === draft.eventType)?.[en ? 2 : 1] ||
    draft.eventType ||
    (en ? "Wedding" : "អាពាហ៍ពិពាហ៍");

  const templateName =
    draft.templateName || template?.name || template?.style || "";

  const venueText = draft.venueName || draft.event?.venueName || "";
  const premiumAccessRequired = draft.syncFailure?.status === 403 && draft.syncFailure?.code === "PACKAGE_FEATURE_REQUIRED";

  const countdown = useMemo(() => {
    const rawDate = draft.event?.date || draft.eventDate;
    if (!rawDate || !/^(\d{4})-(\d{2})-(\d{2})/.test(rawDate)) return null;
    const [y, m, d] = rawDate.slice(0, 10).split("-").map(Number);
    const target = new Date(y, m - 1, d, 12, 0, 0);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return { label: en ? "Today" : "ថ្ងៃនេះ", isPast: false };
    if (diffDays === 1) return { label: en ? "Tomorrow" : "ថ្ងៃស្អែក", isPast: false };
    if (diffDays > 1) return { label: en ? `In ${diffDays} days` : `ក្នុងរយៈពេល ${diffDays} ថ្ងៃ`, isPast: false };
    return { label: en ? "Past event" : "បានកន្លងផុត", isPast: true };
  }, [draft.event?.date, draft.eventDate, en]);

  return (
    <article
      className={`event-card ${featured ? "event-card--featured" : ""}`}
      aria-label={title}
    >
      <div className="event-card-img-wrap">
        <EventIdentityArtwork
          event={draft}
          alt={title}
          loading="lazy"
          className="event-card-img"
        />
        <span
          className={`event-card-badge ${badgeToneClass}`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="event-card-body">
        {/* Eyebrow: Event type & Template */}
        <div className="event-card-eyebrow">
          <span className="event-card-type-tag">{eventTypeName}</span>
          {templateName && (
            <span className="event-card-template-tag">
              <Palette size={12} aria-hidden="true" />
              <span>{templateName}</span>
            </span>
          )}
          {countdown && (
            <span className={`event-card-countdown-tag ${countdown.isPast ? "is-past" : ""}`}>
              <Clock size={11} aria-hidden="true" />
              <span>{countdown.label}</span>
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="event-card-title" title={title}>
          {title}
        </h2>
        {draft.shared && (
          <p className="event-card-owner">
            {en ? "Shared by" : "ចែករំលែកដោយ"} {draft.ownerName || (en ? "event owner" : "ម្ចាស់កម្មវិធី")}
          </p>
        )}

        {/* Couple Names */}
        {coupleText && coupleText !== title && (
          <div className="event-card-couple">
            <Heart size={13} className="event-card-couple-icon" aria-hidden="true" />
            <span>{coupleText}</span>
          </div>
        )}

        {/* Date & Time */}
        <div className="event-card-date">
          <Calendar size={14} aria-hidden="true" />
          <span>
            {/^(\d{4})-\d{2}-\d{2}/.test(dateText) ? formatLocalDate(dateText, en ? "en-US" : "km-KH") : dateText}
            {timeText ? ` · ${timeText.slice(0, 5)}` : ""}
          </span>
        </div>

        {/* Venue */}
        {venueText && (
          <div className="event-card-venue">
            <MapPin size={14} aria-hidden="true" />
            <span className="truncate" title={venueText}>{venueText}</span>
          </div>
        )}

        {/* Sync or Validation status */}
        {draft.syncError && (
          <div className="event-card-sync-error" role="status">
            <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
            <p style={{ margin: 0, flex: 1 }}>
              {premiumAccessRequired
                ? (en ? "Premium access required to save this template." : "ត្រូវការកញ្ចប់ ឬសិទ្ធិប្រណីត ដើម្បីរក្សាទុកគំរូនេះ។")
                : (en ? "Changes are stored on this device. Open the invitation to review and save them online." : "ការកែប្រែត្រូវបានរក្សាទុកលើឧបករណ៍នេះ។ សូមបើកធៀបអញ្ជើញ ដើម្បីពិនិត្យ និងរក្សាទុកលើប្រព័ន្ធ។")}
            </p>
            {onReviewAccess && (
              <button
                type="button"
                className="event-card-btn event-card-btn--secondary"
                onClick={() => onReviewAccess(draft)}
              >
                {en ? "Review access" : "ពិនិត្យសិទ្ធិ"}
              </button>
            )}
          </div>
        )}

        {/* Unified, single action bar */}
        <div className="event-card-footer">
          <div className="event-card-actions-left">
            <button
              type="button"
              className="event-card-btn event-card-btn--primary"
              onClick={(event) => {
                event.stopPropagation();
                if (isServerEvent && onManage) onManage(draft);
                else if (onEdit) onEdit(draft);
                else if (onManage) onManage(draft);
              }}
            >
              <LayoutDashboard size={15} aria-hidden="true" />
              <span>
                {isServerEvent
                  ? (en ? "Manage event" : "គ្រប់គ្រងកម្មវិធី")
                  : (en ? "Resume draft" : "បន្តការព្រាង")}
              </span>
            </button>

            {onPreview && (
              <button
                type="button"
                className="event-card-btn event-card-btn--secondary"
                onClick={(event) => {
                  event.stopPropagation();
                  onPreview(draft);
                }}
              >
                <Eye size={15} aria-hidden="true" />
                <span>{(t && t("previewBtn")) || (en ? "Preview" : "មើលជាមុន")}</span>
              </button>
            )}
          </div>

          {/* 3-dots overflow menu */}
          {!draft.shared && (
            <div className="event-card-menu-wrap" ref={menuRef}>
              <button
                type="button"
                ref={triggerRef}
                className={`event-card-dots-btn ${isMenuOpen ? "is-active" : ""}`}
                aria-label={en ? "More options" : "ជម្រើសបន្ថែម"}
                aria-expanded={isMenuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setIsMenuOpen((prev) => !prev);
                }}
              >
                <MoreVertical size={16} aria-hidden="true" />
              </button>

              {isMenuOpen && (
                <div
                  ref={dropdownRef}
                  className="event-card-dropdown"
                  aria-label={en ? 'Event actions' : 'សកម្មភាពកម្មវិធី'}
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    className="event-card-dropdown-item"
                    onClick={(event) => {
                      event.stopPropagation();
                      setIsMenuOpen(false);
                      if (onEdit) onEdit(draft);
                    }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    <span>{(t && t("editBtn")) || (en ? "Edit" : "កែសម្រួល")}</span>
                  </button>
                  <div className="event-card-dropdown-divider" />
                  <button
                    type="button"
                    className="event-card-dropdown-item event-card-dropdown-item--danger"
                    onClick={(event) => {
                      event.stopPropagation();
                      setIsMenuOpen(false);
                      if (onDelete) onDelete(draft);
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{(t && t("deleteBtn")) || (en ? "Delete" : "លុប")}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default EventCard;
