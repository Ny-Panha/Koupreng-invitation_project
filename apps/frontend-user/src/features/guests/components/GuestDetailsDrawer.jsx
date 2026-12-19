import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Armchair,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { StatusBadge } from '@/shared/ui';
import { OPERATIONS_MESSAGES } from '@/shared/i18n/operationsMessages';
import { guestOptionLabel } from '../model/guestLabels';
import { buildFollowUpMessage } from '../model/guestIntelligence';
import { guestInviteUrl, initials } from '../model/guestMappers';

function formatTimestamp(value, lang) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'km-KH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Phnom_Penh',
  }).format(date);
}

export default function GuestDetailsDrawer({
  guest,
  currentDraft,
  publicInvitation,
  lang = 'km',
  canManageGuests = true,
  canViewPrivateNotes = true,
  loading = false,
  error = '',
  onRetry,
  onOpenTicket,
  onEdit,
  onCopyLink,
  onCopyReminder,
  onClose,
}) {
  const drawerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setCopiedUrl(false);
  }, [guest?.id]);

  useEffect(() => {
    if (!guest) return undefined;
    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
        return;
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function' && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [guest, onClose]);

  if (!guest) return null;

  const en = lang === 'en';
  const rsvpLabels = OPERATIONS_MESSAGES.rsvp?.[en ? 'en' : 'km'] || {};
  const inviteUrl = guestInviteUrl(currentDraft, guest, publicInvitation);
  const reminder = buildFollowUpMessage(guest, currentDraft, publicInvitation, lang);
  const needsRsvp =
    !guest.rsvpStatus || ['PENDING', 'AWAITING', 'UNKNOWN'].includes(String(guest.rsvpStatus).toUpperCase());
  const emptyVal = en ? 'Not provided' : 'មិនទាន់មាន';
  const rsvpText = guest.rsvpStatus
    ? rsvpLabels[
        ({
          ATTENDING: 'attending',
          NOT_ATTENDING: 'declined',
          DECLINED: 'declined',
          MAYBE: 'maybe',
          PENDING: 'pending',
        })[guest.rsvpStatus]
      ] || guest.rsvpStatus
    : null;

  const timeline = [
    {
      key: 'created',
      icon: Users,
      label: en ? 'Added to guest list' : 'បានបន្ថែមក្នុងបញ្ជីភ្ញៀវ',
      time: formatTimestamp(guest.createdAt, lang) || (en ? 'Recorded' : 'បានកត់ត្រា'),
      active: true,
    },
    {
      key: 'sent',
      icon: Send,
      label: en
        ? `Invitation status: ${guest.sendStatus || 'Pending'}`
        : `ស្ថានភាពអញ្ជើញ៖ ${guest.sendStatus || 'រង់ចាំផ្ញើ'}`,
      time:
        formatTimestamp(guest.lastSentAt, lang) ||
        (en ? 'No send timestamp recorded' : 'មិនទាន់មានកំណត់ត្រាផ្ញើ'),
      active: Boolean(guest.lastSentAt) || ['SENT', 'OPENED', 'RESPONDED'].includes(String(guest.sendStatus || '').toUpperCase()),
    },
    {
      key: 'opened',
      icon: Eye,
      label: en ? 'Invitation viewed' : 'បានបើកមើលធៀបអញ្ជើញ',
      time:
        formatTimestamp(guest.invitationViewedAt, lang) ||
        (en ? 'Not opened yet' : 'មិនទាន់បើកមើលទេ'),
      active: Boolean(guest.invitationViewedAt),
    },
    {
      key: 'rsvp',
      icon: Clock3,
      label: rsvpText ? (en ? `RSVP: ${rsvpText}` : `RSVP៖ ${rsvpText}`) : en ? 'RSVP pending' : 'RSVP៖ រង់ចាំការឆ្លើយតប',
      time:
        formatTimestamp(guest.rsvpRespondedAt, lang) ||
        (en ? 'No response recorded yet' : 'មិនទាន់មានការឆ្លើយតប'),
      active: Boolean(guest.rsvpRespondedAt) || !needsRsvp,
    },
    ...(guest.seat
      ? [
          {
            key: 'table',
            icon: Armchair,
            label: en ? `Assigned to table ${guest.seat}` : `បានរៀបចំតុ ${guest.seat}`,
            time: en ? `${guest.count || 1} reserved seat(s)` : `កក់ ${guest.count || 1} កៅអី`,
            active: true,
          },
        ]
      : []),
    {
      key: 'checkin',
      icon: guest.checkedIn ? CheckCircle2 : UserCheck,
      label: guest.checkedIn
        ? en
          ? 'Checked in at venue'
          : 'បានចុះវត្តមាននៅកម្មវិធី'
        : en
          ? 'Not checked in yet'
          : 'មិនទាន់ចុះវត្តមាន',
      time:
        formatTimestamp(guest.checkedInAt, lang) ||
        (en ? 'Pending event arrival' : 'រង់ចាំថ្ងៃកម្មវិធី'),
      active: Boolean(guest.checkedIn),
    },
  ];

  const handleCopyInviteUrl = async () => {
    if (!inviteUrl) return;
    if (onCopyLink) {
      const ok = await onCopyLink(inviteUrl, guest);
      if (ok) {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2200);
      }
    }
  };

  const drawerNode = (
    <div
      className="guest-details-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-details-drawer-title"
        className="guest-details-drawer"
      >
        {/* Drawer Header & Guest Profile */}
        <header className="guest-drawer-header">
          <div className="guest-drawer-profile">
            <span className="guest-drawer-avatar" aria-hidden="true">
              {initials(guest.name)}
            </span>
            <div className="guest-drawer-profile-meta">
              <p className="guest-drawer-eyebrow">
                {en ? 'Guest Details' : 'ព័ត៌មានលម្អិតភ្ញៀវ'}
              </p>
              <h2 id="guest-details-drawer-title">{guest.name}</h2>
              {guest.companionName && (
                <p className="guest-drawer-companion">{guest.companionName}</p>
              )}
              <div className="guest-drawer-badges">
                {guest.group && (
                  <span className="guest-group-tag">{guestOptionLabel(guest.group, lang)}</span>
                )}
                {guest.category && (
                  <span className="guest-group-tag">{guestOptionLabel(guest.category, lang)}</span>
                )}
                {guest.checkedIn && (
                  <StatusBadge
                    status="CHECKED_IN"
                    label={en ? 'Checked in' : 'បានចុះវត្តមាន'}
                    variant="success"
                  />
                )}
                {rsvpText && <StatusBadge status={guest.rsvpStatus} label={`RSVP: ${rsvpText}`} />}
                {guest.sendStatus && <StatusBadge status={guest.sendStatus} />}
              </div>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="guest-drawer-close"
            onClick={onClose}
            aria-label={en ? 'Close guest details' : 'បិទព័ត៌មានលម្អិត'}
            title={en ? 'Close' : 'បិទ'}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="guest-drawer-body">
          {loading ? (
            <div className="guest-drawer-skeleton" role="status">
              <div className="guest-skeleton-line guest-skeleton-line--lg" />
              <div className="guest-skeleton-line" />
              <div className="guest-skeleton-line" />
            </div>
          ) : error ? (
            <div className="guest-drawer-error" role="alert">
              <p>{error}</p>
              {onRetry && (
                <button type="button" className="guest-button guest-button-secondary" onClick={onRetry}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{en ? 'Retry' : 'ព្យាយាមម្ដងទៀត'}</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Quick Actions */}
              <div className="guest-drawer-quick-actions">
                {onOpenTicket && guest.source === 'backend' && (
                  <button
                    type="button"
                    className="guest-button guest-button-primary"
                    onClick={() => {
                      onClose?.();
                      onOpenTicket(guest);
                    }}
                  >
                    <Ticket size={16} aria-hidden="true" />
                    <span>{en ? 'View Digital Ticket' : 'បើកសំបុត្រឌីជីថល'}</span>
                  </button>
                )}

                {canManageGuests && onEdit && (
                  <button
                    type="button"
                    className="guest-button guest-button-secondary"
                    onClick={() => {
                      onClose?.();
                      onEdit(guest);
                    }}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    <span>{en ? 'Edit Guest' : 'កែប្រែ'}</span>
                  </button>
                )}

                {inviteUrl && onCopyLink && (
                  <button
                    type="button"
                    className="guest-button guest-button-secondary"
                    onClick={handleCopyInviteUrl}
                  >
                    {copiedUrl ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    <span>{copiedUrl ? (en ? 'Copied' : 'បានចម្លង') : en ? 'Copy Link' : 'ចម្លងតំណ'}</span>
                  </button>
                )}
              </div>

              {/* Guest Information Grid */}
              <section className="guest-drawer-section">
                <h3>{en ? 'Guest Information' : 'ព័ត៌មានទូទៅ'}</h3>
                <dl className="guest-drawer-info-grid">
                  <div>
                    <dt>{en ? 'Phone' : 'លេខទូរស័ព្ទ'}</dt>
                    <dd>
                      {guest.phone ? (
                        <a href={`tel:${guest.phone}`} className="guest-phone-link">
                          <Phone size={13} aria-hidden="true" />
                          <span>{guest.phone}</span>
                        </a>
                      ) : (
                        <span className="guest-muted-value">{emptyVal}</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{en ? 'Group' : 'ក្រុមភ្ញៀវ'}</dt>
                    <dd>{guest.group ? guestOptionLabel(guest.group, lang) : <span className="guest-muted-value">{emptyVal}</span>}</dd>
                  </div>
                  <div>
                    <dt>{en ? 'Category / Side' : 'ប្រភេទ / ភាគី'}</dt>
                    <dd>{guest.category ? guestOptionLabel(guest.category, lang) : <span className="guest-muted-value">{emptyVal}</span>}</dd>
                  </div>
                  <div>
                    <dt>{en ? 'Reserved seats' : 'កៅអីដែលបានកក់'}</dt>
                    <dd>{en ? `${guest.count || 1} guest(s)` : `${guest.count || 1} នាក់`}</dd>
                  </div>
                </dl>
              </section>

              {/* Seating & Attendance */}
              <section className="guest-drawer-section">
                <h3>{en ? 'Seating & Attendance' : 'តុអង្គុយ និងវត្តមាន'}</h3>
                <div className="guest-drawer-seating-card">
                  <div className="guest-drawer-seat-row">
                    <Armchair size={18} aria-hidden="true" />
                    <div>
                      <strong>
                        {guest.seat
                          ? guest.seat
                          : en
                            ? 'No table assigned yet'
                            : 'មិនទាន់កំណត់តុនៅឡើយទេ'}
                      </strong>
                      <span>
                        {guest.seat
                          ? en
                            ? `Reserved for ${guest.count || 1} attendee(s)`
                            : `កក់សម្រាប់ ${guest.count || 1} នាក់`
                          : en
                            ? 'Assign a table in the Seating module.'
                            : 'សូមកំណត់តុនៅក្នុងផ្នែករៀបចំតុ។'}
                      </span>
                    </div>
                  </div>
                  {guest.checkedInAt && (
                    <p className="guest-drawer-checkin-time">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>
                        {en ? 'Checked in:' : 'ម៉ោងចុះវត្តមាន៖'} {formatTimestamp(guest.checkedInAt, lang)}
                      </span>
                    </p>
                  )}
                </div>
              </section>

              {/* Invitation & RSVP Link */}
              <section className="guest-drawer-section">
                <h3>{en ? 'Invitation & RSVP' : 'ធៀបអញ្ជើញ និង RSVP'}</h3>
                {inviteUrl ? (
                  <div className="guest-drawer-link-box">
                    <a
                      href={inviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="guest-drawer-invite-url"
                    >
                      <span>{inviteUrl}</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <p className="guest-muted-value">
                    {en ? 'Personalized invitation link not yet issued.' : 'មិនទាន់មានតំណអញ្ជើញផ្ទាល់ខ្លួនទេ។'}
                  </p>
                )}
              </section>

              {/* Owner-only Private Notes */}
              {canViewPrivateNotes && guest.note && (
                <section className="guest-drawer-section">
                  <h3 className="guest-drawer-note-title">
                    <Lock size={14} aria-hidden="true" />
                    <span>{en ? 'Private Organizer Note' : 'កំណត់ចំណាំឯកជន'}</span>
                  </h3>
                  <p className="guest-drawer-note-body">{guest.note}</p>
                </section>
              )}

              {/* Genuine Activity Timeline */}
              <section className="guest-drawer-section">
                <h3>{en ? 'Activity Timeline' : 'ប្រវត្តិសកម្មភាព'}</h3>
                <ol className="guest-activity-timeline">
                  {timeline.map((step) => {
                    const Icon = step.icon;
                    return (
                      <li key={step.key} className={step.active ? 'is-active' : ''}>
                        <Icon size={17} aria-hidden="true" />
                        <div>
                          <strong>{step.label}</strong>
                          <p>{step.time}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {needsRsvp && inviteUrl && onCopyReminder && (
                <div className="guest-reminder-preview">
                  <strong>{en ? 'RSVP follow-up preview' : 'សាររំលឹកការឆ្លើយតប RSVP'}</strong>
                  <p>{reminder}</p>
                  <button
                    type="button"
                    className="guest-button guest-button-secondary"
                    style={{ marginTop: 10, minHeight: 38, paddingInline: 14 }}
                    onClick={() => onCopyReminder(reminder, guest)}
                  >
                    <Copy size={14} aria-hidden="true" />
                    <span>{en ? 'Copy polite reminder' : 'ចម្លងសាររំលឹកដោយគួរសម'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <footer className="guest-drawer-footer">
          <button type="button" className="guest-button guest-button-secondary" onClick={onClose}>
            {en ? 'Close' : 'បិទ'}
          </button>
        </footer>
      </aside>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(drawerNode, document.body) : drawerNode;
}
