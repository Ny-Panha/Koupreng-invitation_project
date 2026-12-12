import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Eye,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  QrCode,
  Send,
  Share2,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { LOCAL_MESSAGES } from '@/shared/i18n/messagesDictionary';
import { needsInvitation } from '../model/guestStatus';
import { feedback } from '@/shared/feedback/feedback';

export default function GuestRowActions({
  guest,
  saving,
  onShowQr,
  onShowTicket,
  onInspectGuest,
  deliveryPath,
  inviteUrl,
  onCopyLink,
  onMarkAsSent,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  isEditing,
  shareMessage,
  t,
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    maxHeight: 360,
    origin: 'top right',
    ready: false,
  });
  const en = useLanguageStore((state) => state.lang) === 'en';
  const label = (key, fallback) => t ? t(key) : LOCAL_MESSAGES.guests[en ? 'en' : 'km'][key] || fallback;

  const updateMenuPosition = useCallback(() => {
    const anchorEl = triggerRef.current;
    if (!anchorEl || typeof window === 'undefined') return;
    const anchor = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (anchor.bottom < 0 || anchor.top > vh || anchor.right < 0 || anchor.left > vw) {
      setMenuOpen(false);
      return;
    }
    const measuredWidth = Math.max(248, Math.min(menuRef.current?.offsetWidth || 260, Math.min(300, vw - 24)));
    const measuredHeight = menuRef.current?.offsetHeight || 340;
    const maxHeight = Math.min(400, Math.max(200, vh - 24));
    const effectiveHeight = Math.min(measuredHeight, maxHeight);
    const spaceBelow = vh - anchor.bottom - 12;
    const spaceAbove = anchor.top - 12;
    const openBelow = spaceBelow >= effectiveHeight || spaceBelow >= spaceAbove;
    const top = openBelow
      ? Math.min(vh - Math.min(effectiveHeight, spaceBelow) - 12, anchor.bottom + 6)
      : Math.max(12, anchor.top - Math.min(effectiveHeight, spaceAbove) - 6);
    const left = Math.max(12, Math.min(anchor.right - measuredWidth, vw - measuredWidth - 12));
    setMenuPosition({
      top: Math.round(top),
      left: Math.round(left),
      maxHeight: Math.round(openBelow ? Math.max(180, Math.min(maxHeight, spaceBelow)) : Math.max(180, Math.min(maxHeight, spaceAbove))),
      origin: openBelow ? 'top right' : 'bottom right',
      ready: true,
    });
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setMenuOpen(false);
    setMenuPosition((prev) => ({ ...prev, ready: false }));
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    }
  }, []);

  useLayoutEffect(() => {
    if (!menuOpen) return;
    updateMenuPosition();
  }, [menuOpen, updateMenuPosition]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    window.dispatchEvent(new CustomEvent('koupreng:guest-row-menu-open', { detail: menuId }));
    const onOtherMenuOpen = (event) => {
      if (event.detail !== menuId) setMenuOpen(false);
    };
    const onScrollOrResize = () => updateMenuPosition();
    const onPointerDown = (event) => {
      const target = event.target;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    window.addEventListener('koupreng:guest-row-menu-open', onOtherMenuOpen);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('koupreng:guest-row-menu-open', onOtherMenuOpen);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuId, menuOpen, updateMenuPosition, closeMenu]);

  const act = async (callback) => {
    closeMenu(true);
    try {
      await callback?.(guest);
    } catch (error) {
      feedback.error(
        error.message ||
          (en ? 'The action failed. Please try again.' : 'សកម្មភាពមិនបានសម្រេចទេ។ សូមសាកល្បងម្ដងទៀត។')
      );
    }
  };

  // Invitation CTA opens the personalized digital ticket directly for synced guests, falling back to quick QR modal if unsynced
  const primaryTicketHandler = onShowTicket && (guest.source === 'backend' || guest.backendId || /^\d+$/.test(String(guest.id)))
    ? onShowTicket
    : onShowQr || onShowTicket;

  const invitationText = en ? 'Invitation' : label('invitationAction', 'សំបុត្រអញ្ជើញ');
  const invitationTooltip = en
    ? `Open digital invitation ticket for ${guest.name}`
    : `បើកសំបុត្រអញ្ជើញឌីជីថលសម្រាប់ ${guest.name}`;

  const handleMenuKeyDown = (event) => {
    const items = Array.from(menuRef.current?.querySelectorAll('button:not(:disabled), a[href]') || []);
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  const menuContent = menuOpen ? (
    <div
      id={menuId}
      ref={menuRef}
      role="menu"
      aria-label={`${label('moreActions', 'សកម្មភាពផ្សេងទៀត')}: ${guest.name}`}
      className="guest-tools-popover guest-tools-popover--portal"
      style={{
        position: 'fixed',
        top: `${menuPosition.top}px`,
        left: `${menuPosition.left}px`,
        right: 'auto',
        bottom: 'auto',
        maxHeight: `${menuPosition.maxHeight}px`,
        overflowY: 'auto',
        transformOrigin: menuPosition.origin,
        visibility: menuPosition.ready ? 'visible' : 'hidden',
        zIndex: 'calc(var(--ui-z-dropdown, 160) + 10)',
      }}
      onKeyDown={handleMenuKeyDown}
    >
      {onInspectGuest && !isEditing && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() => act(onInspectGuest)}
        >
          <Eye size={16} aria-hidden="true" />
          <span>{en ? 'View details' : 'ព័ត៌មានលម្អិត'}</span>
        </button>
      )}

      {onShowTicket && guest.source === 'backend' && !isEditing && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() => act(onShowTicket)}
        >
          <Ticket size={16} aria-hidden="true" />
          <span>{en ? 'Digital ticket' : 'សំបុត្រឌីជីថល'}</span>
        </button>
      )}

      {onShowQr && !isEditing && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() => act(onShowQr)}
        >
          <QrCode size={16} aria-hidden="true" />
          <span>{en ? 'Quick QR & link' : 'តំណ និង QR រហ័ស'}</span>
        </button>
      )}

      {deliveryPath && guest.source === 'backend' && !isEditing && (
        <Link
          role="menuitem"
          className="guest-menu-link"
          to={`${deliveryPath}?guestId=${guest.backendId || guest.id}`}
          onClick={() => closeMenu(false)}
          aria-label={en ? `Send or share for ${guest.name} in Delivery` : `ផ្ញើ ឬចែករំលែកសម្រាប់ ${guest.name}`}
        >
          <Send size={16} aria-hidden="true" />
          <span>{en ? 'Send / delivery' : 'ផ្ញើ / ចែករំលែក'}</span>
        </Link>
      )}

      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && inviteUrl && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() =>
            act(async () => {
              try {
                await navigator.share({ title: guest.name, text: shareMessage || inviteUrl, url: inviteUrl });
                await onMarkAsSent?.(guest);
              } catch (e) {
                if (e.name !== 'AbortError') throw e;
              }
            })
          }
          aria-label={en ? `Share invitation for ${guest.name}` : `ចែករំលែកធៀបអញ្ជើញសម្រាប់ ${guest.name}`}
        >
          <Share2 size={16} aria-hidden="true" />
          <span>{en ? 'Share via apps...' : 'ចែករំលែកតាមកម្មវិធី...'}</span>
        </button>
      )}

      {inviteUrl && (
        <a
          role="menuitem"
          href={`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(shareMessage || '')}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={saving || undefined}
          onClick={(event) => {
            if (saving) {
              event.preventDefault();
            } else {
              void act(onMarkAsSent);
            }
          }}
          aria-label={en ? `Share invitation for ${guest.name} via Telegram` : `ចែករំលែកធៀបអញ្ជើញសម្រាប់ ${guest.name} តាម Telegram`}
        >
          <Send size={16} aria-hidden="true" />
          <span>{en ? 'Share via Telegram' : 'ចែករំលែកតាម Telegram'}</span>
        </a>
      )}

      {inviteUrl && (
        <a
          role="menuitem"
          href={`https://api.whatsapp.com/send?text=${encodeURIComponent((shareMessage ? `${shareMessage}\n` : '') + inviteUrl)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={saving || undefined}
          onClick={(event) => {
            if (saving) {
              event.preventDefault();
            } else {
              void act(onMarkAsSent);
            }
          }}
          aria-label={en ? `Share invitation for ${guest.name} via WhatsApp` : `ចែករំលែកធៀបអញ្ជើញសម្រាប់ ${guest.name} តាម WhatsApp`}
        >
          <MessageSquare size={16} aria-hidden="true" />
          <span>{en ? 'Share via WhatsApp' : 'ចែករំលែកតាម WhatsApp'}</span>
        </a>
      )}

      {onCopyLink && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() =>
            act(async () => {
              if (await onCopyLink(shareMessage, guest)) await onMarkAsSent?.(guest);
            })
          }
        >
          <Copy size={16} aria-hidden="true" />
          <span>{label('copyMessage', 'ចម្លងសារអញ្ជើញ')}</span>
        </button>
      )}

      {onMarkAsSent && needsInvitation(guest) && (
        <button
          type="button"
          role="menuitem"
          disabled={saving}
          onClick={() => act(onMarkAsSent)}
          title={en ? 'Mark as shared (manual record)' : 'សម្គាល់ថាបានចែករំលែក (កត់ត្រាដោយដៃ)'}
        >
          <Send size={16} aria-hidden="true" />
          <span>{label('markAsSent', 'សម្គាល់ថាបានផ្ញើ')}</span>
        </button>
      )}

      {onDelete && (
        <>
          <div role="separator" className="guest-menu-separator" />
          <button
            type="button"
            role="menuitem"
            className="guest-danger-action"
            disabled={saving}
            onClick={() => act(onDelete)}
          >
            <Trash2 size={16} aria-hidden="true" />
            <span>{label('delete', 'លុប')}</span>
          </button>
        </>
      )}
    </div>
  ) : null;

  return (
    <div className="guest-row-actions">
      {primaryTicketHandler && !isEditing && (
        <button
          type="button"
          className="guest-invite-button"
          disabled={saving}
          onClick={() => primaryTicketHandler(guest)}
          title={invitationTooltip}
          aria-label={invitationTooltip}
        >
          <QrCode size={16} aria-hidden="true" />
          <span>{invitationText}</span>
        </button>
      )}

      {(onEdit || isEditing) && (
        <button
          type="button"
          className="guest-icon-button"
          disabled={saving}
          onClick={isEditing ? onSave : () => onEdit(guest)}
          aria-label={isEditing ? label('save', 'រក្សាទុក') : label('edit', 'កែប្រែ')}
          title={isEditing ? label('save', 'រក្សាទុក') : label('edit', 'កែប្រែ')}
        >
          {isEditing ? <Check size={17} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
        </button>
      )}

      {isEditing ? (
        <button type="button" className="guest-text-button" onClick={onCancel}>
          {label('cancel', 'បោះបង់')}
        </button>
      ) : (
        <div className="guest-row-menu">
          <button
            ref={triggerRef}
            type="button"
            className={`guest-icon-button guest-more-trigger ${menuOpen ? 'is-open' : ''}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? menuId : undefined}
            aria-label={`${label('moreActions', 'សកម្មភាពផ្សេងទៀត')}: ${guest.name}`}
            title={label('moreActions', 'សកម្មភាពផ្សេងទៀត')}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MoreHorizontal size={19} aria-hidden="true" />
          </button>
          {menuContent && (typeof document !== 'undefined' ? createPortal(menuContent, document.body) : menuContent)}
        </div>
      )}
    </div>
  );
}
