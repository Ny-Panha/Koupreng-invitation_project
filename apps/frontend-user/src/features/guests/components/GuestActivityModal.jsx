import { CheckCircle2, Clock3, Copy, Eye, Send, UserCheck, Users } from "lucide-react";
import { Modal } from "@/shared/ui";
import { buildFollowUpMessage } from "../model/guestIntelligence";
import { guestInviteUrl } from "../model/guestMappers";

function formatTimestamp(value, lang) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "km-KH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Phnom_Penh",
  }).format(date);
}

export default function GuestActivityModal({
  guest,
  currentDraft,
  publicInvitation,
  lang = "km",
  onCopyReminder,
  onClose,
}) {
  if (!guest) return null;
  const en = lang === "en";
  const url = guestInviteUrl(currentDraft, guest, publicInvitation);
  const reminder = buildFollowUpMessage(guest, currentDraft, publicInvitation, lang);
  const needsRsvp = !guest.rsvpStatus || ["PENDING", "AWAITING", "UNKNOWN"].includes(String(guest.rsvpStatus).toUpperCase());

  const timeline = [
    {
      key: "created",
      icon: Users,
      label: en ? "Added to guest list" : "បានបន្ថែមក្នុងបញ្ជីភ្ញៀវ",
      time: formatTimestamp(guest.createdAt, lang) || (en ? "Recorded" : "បានកត់ត្រា"),
      active: true,
    },
    {
      key: "sent",
      icon: Send,
      label: en ? `Delivery status: ${guest.sendStatus || "Pending"}` : `ស្ថានភាពផ្ញើ៖ ${guest.sendStatus || "រង់ចាំផ្ញើ"}`,
      time: formatTimestamp(guest.lastSentAt, lang) || (en ? "Not sent via provider yet" : "មិនទាន់មានកំណត់ត្រាផ្ញើតាមប្រព័ន្ធ"),
      active: Boolean(guest.lastSentAt) || String(guest.sendStatus || "").toUpperCase() === "SENT",
    },
    {
      key: "opened",
      icon: Eye,
      label: en ? "Invitation viewed" : "បានបើកមើលធៀបអញ្ជើញ",
      time: formatTimestamp(guest.invitationViewedAt, lang) || (en ? "No open timestamp recorded yet" : "មិនទាន់មានកំណត់ត្រាបើកមើល"),
      active: Boolean(guest.invitationViewedAt),
    },
    {
      key: "rsvp",
      icon: Clock3,
      label: en ? `RSVP: ${guest.rsvpStatus || "Awaiting response"}` : `RSVP៖ ${guest.rsvpStatus || "រង់ចាំការឆ្លើយតប"}`,
      time: formatTimestamp(guest.rsvpRespondedAt, lang) || (en ? "No response recorded yet" : "មិនទាន់ឆ្លើយតប"),
      active: Boolean(guest.rsvpRespondedAt) || !needsRsvp,
    },
    {
      key: "checkin",
      icon: guest.checkedIn ? CheckCircle2 : UserCheck,
      label: guest.checkedIn
        ? (en ? "Checked in at venue" : "បានចុះវត្តមាននៅកម្មវិធី")
        : (en ? "Not checked in yet" : "មិនទាន់ចុះវត្តមាន"),
      time: formatTimestamp(guest.checkedInAt, lang) || (guest.seat ? `${en ? "Assigned table" : "តុលេខ"}: ${guest.seat}` : (en ? "Pending arrival" : "រង់ចាំថ្ងៃកម្មវិធី")),
      active: Boolean(guest.checkedIn),
    },
  ];

  return (
    <Modal
      isOpen={Boolean(guest)}
      onClose={onClose}
      title={en ? `Guest activity · ${guest.name}` : `ប្រវត្តិសកម្មភាពភ្ញៀវ · ${guest.name}`}
      size="md"
      className="workspace-dialog"
      footer={
        <div className="guest-activity-footer">
          {url && (
            <button
              type="button"
              className="workspace-button"
              onClick={() => onCopyReminder?.(reminder, guest)}
            >
              <Copy size={16} aria-hidden="true" />
              <span>{en ? "Copy polite reminder" : "ចម្លងសាររំលឹកដោយគួរសម"}</span>
            </button>
          )}
          <button type="button" className="workspace-button primary" onClick={onClose}>
            {en ? "Close" : "បិទ"}
          </button>
        </div>
      }
    >
      <div className="guest-activity-body">
        <div className="guest-activity-meta">
          {guest.phone && <span>{en ? "Phone" : "ទូរស័ព្ទ"}: {guest.phone}</span>}
          <span>{en ? "Seats" : "កៅអី"}: {guest.count || 1}</span>
          {guest.seat && <span>{en ? "Table" : "តុ"}: {guest.seat}</span>}
        </div>
        <ol className="guest-activity-timeline">
          {timeline.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.key} className={step.active ? "is-active" : ""}>
                <Icon size={17} aria-hidden="true" />
                <div>
                  <strong>{step.label}</strong>
                  <p>{step.time}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {needsRsvp && url && (
          <div className="guest-reminder-preview">
            <strong>{en ? "RSVP follow-up preview" : "សាររំលឹកការឆ្លើយតប RSVP"}</strong>
            <p>{reminder}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
