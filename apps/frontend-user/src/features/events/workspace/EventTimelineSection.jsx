import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock, MapPin } from "lucide-react";
import { groupProgram } from "@/features/templates/shared/program";
import { formatLocalDate } from "@/shared/utils/localDate";
import { eventPath } from "./eventRoutes";
import "./EventTimelineSection.css";

function parseDesignJson(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export default function EventTimelineSection({ invitation, eventId, en = true }) {
  if (!invitation) return null;

  const design = parseDesignJson(invitation.designJson);
  const rawSchedule = Array.isArray(invitation.schedule)
    ? invitation.schedule
    : Array.isArray(design.schedule)
    ? design.schedule
    : undefined;
  const rawDays = Array.isArray(invitation.programDays)
    ? invitation.programDays
    : Array.isArray(design.programDays)
    ? design.programDays
    : [];

  const days = groupProgram(rawSchedule, invitation.eventDate, rawDays)
    .map((day) => ({
      ...day,
      items: (day.items || []).filter((item) => item?.enabled !== false && (item.title || item.titleEn || item.time)),
    }))
    .filter((day) => day.enabled !== false && (day.items.length > 0 || day.title || day.date));

  const totalCeremonies = days.reduce((sum, d) => sum + d.items.length, 0);
  const locale = en ? "en-US" : "km-KH";

  return (
    <section
      className="workspace-section overview-timeline"
      aria-labelledby="overview-timeline-heading"
    >
      <div className="workspace-section-heading">
        <h2 id="overview-timeline-heading">
          {en ? "Ceremony timeline & milestones" : "តារាងពេលវេលាពិធី និងចំណុចសំខាន់ៗ"}
        </h2>
        <Link className="workspace-button" to={eventPath(eventId, "invitation")}>
          {en ? "Edit program" : "កែសម្រួលកម្មវិធី"}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="overview-timeline-milestones">
        <div className="overview-timeline-milestone">
          <span>{en ? "Main event date" : "ថ្ងៃកម្មវិធីចម្បង"}</span>
          <strong>
            {invitation.eventDate
              ? formatLocalDate(invitation.eventDate, locale)
              : en ? "Not scheduled" : "មិនទាន់កំណត់ថ្ងៃ"}
            {invitation.eventTime ? ` · ${invitation.eventTime.slice(0, 5)}` : ""}
          </strong>
        </div>
        <div className="overview-timeline-milestone">
          <span>{en ? "RSVP cutoff date" : "ថ្ងៃផុតកំណត់ឆ្លើយតប RSVP"}</span>
          <strong>
            {invitation.rsvpDeadline
              ? formatLocalDate(invitation.rsvpDeadline, locale)
              : en ? "No cutoff date set" : "មិនទាន់កំណត់ថ្ងៃផុតកំណត់"}
          </strong>
        </div>
        <div className="overview-timeline-milestone">
          <span>{en ? "Ceremonies scheduled" : "ពិធីក្នុងកម្មវិធី"}</span>
          <strong>
            {totalCeremonies.toLocaleString(locale)}{" "}
            {en ? (totalCeremonies === 1 ? "session" : "sessions") : "ពិធី"}
          </strong>
        </div>
      </div>

      {days.length === 0 ? (
        <div className="overview-timeline-empty">
          <p>
            {en
              ? "No ceremony schedule items have been added to this invitation yet. Open the Invitation Studio program editor to add or import a Khmer wedding schedule."
              : "មិនទាន់មានកាលវិភាគពិធីបន្ថែមក្នុងសំបុត្រអញ្ជើញនេះទេ។ សូមបើកកន្លែងរចនាសំបុត្រអញ្ជើញ ដើម្បីបន្ថែមកម្មវិធីពិធី។"}
          </p>
          <Link className="workspace-button primary" to={eventPath(eventId, "invitation")}>
            {en ? "Add ceremonies in Studio" : "បន្ថែមពិធីក្នុងស្ទូឌីយោ"}
          </Link>
        </div>
      ) : (
        <div className="overview-timeline-days">
          {days.map((day, idx) => (
            <div className="overview-timeline-day" key={day.id || idx}>
              <div className="overview-timeline-day-head">
                <h3>
                  {en
                    ? day.titleEn || day.title || `Day ${idx + 1}`
                    : day.title || day.titleKm || day.titleEn || `ថ្ងៃទី ${idx + 1}`}
                </h3>
                {(day.date || day.resolvedDate) && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--ui-theme-muted)" }}>
                    <CalendarDays size={14} aria-hidden="true" />
                    {formatLocalDate(day.date || day.resolvedDate, locale)}
                  </span>
                )}
              </div>

              {day.items.length > 0 && (
                <ol className="overview-timeline-list">
                  {day.items.map((item, rowIdx) => {
                    const title = en
                      ? item.titleEn || item.title
                      : item.title || item.titleEn;
                    const locationText = en
                      ? item.locationEn || item.location
                      : item.location || item.locationEn;
                    const timeLabel = item.time
                      ? item.endTime
                        ? `${item.time} – ${item.endTime}`
                        : item.time
                      : "—";

                    return (
                      <li className="overview-timeline-item" key={item.id || rowIdx}>
                        <div className="overview-timeline-item-main">
                          <span className="overview-timeline-time">
                            <Clock size={12} aria-hidden="true" style={{ verticalAlign: "-1px", marginInlineEnd: 4 }} />
                            {timeLabel}
                          </span>
                          <span className="overview-timeline-title">{title}</span>
                        </div>
                        {locationText && (
                          <span className="overview-timeline-loc">
                            <MapPin size={12} aria-hidden="true" />
                            {locationText}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
