import { LOCAL_MESSAGES } from "@/shared/i18n/messagesDictionary";
import { guestOptionLabel } from "../model/guestLabels";
import { Armchair, Lock, Phone, Plus, SearchX, Upload, Users } from "lucide-react";
import { ResponsiveTable, StatusBadge } from "@/shared/ui";
import { buildShareMessage, guestInviteUrl, initials } from "../model/guestMappers";
import { SEND_STATUS } from "../model/guestConstants";
import GuestRowActions from "./GuestRowActions";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { OPERATIONS_MESSAGES } from "@/shared/i18n/operationsMessages";

export default function GuestTable({
  guests = [], groups = [], saving = false, emptyMessage,
  currentDraft, publicInvitation, onEdit, onDelete, onShowQr, onShowTicket, onInspectGuest, deliveryPath, onCopyLink,
  onMarkAsSent, onOpenAddGuest, onOpenImport, onClearFilters, isFiltered = false, t,
  selectedIds = [], onSelectionChange,
}) {
  const lang = useLanguageStore(state => state.lang);
  const selectable = guests.filter(guest => !guest.pending && /^\d+$/.test(String(guest.backendId || guest.id)));
  const allSelected = selectable.length > 0 && selectable.every(guest => selectedIds.includes(String(guest.backendId || guest.id)));
  const selectedCount = selectable.filter(guest => selectedIds.includes(String(guest.backendId || guest.id))).length;
  const rsvpLabels = OPERATIONS_MESSAGES.rsvp[lang];
  const text = (key, fallback) => t ? t(key) : LOCAL_MESSAGES.guests[lang][key] || fallback;
  const labels = {
    name: text("batchFieldName", "ឈ្មោះ"), companionName: text("batchFieldCompanion", "ឈ្មោះអ្នកភ្ជាប់"),
    phone: text("batchFieldPhone", "លេខទូរស័ព្ទ"), count: text("batchFieldSeats", "ចំនួនកៅអី"),
    group: text("batchFieldSide", "ក្រុម"), status: text("thStatus", "Status"), note: text("batchFieldNotes", "កំណត់ចំណាំ"),
  };

  return (
    <ResponsiveTable ariaLabel={text("tableLabel")} className="guest-table" containerClassName="guest-table-container">
      <colgroup><col className="guest-col-person" /><col className="guest-col-group" /><col className="guest-col-category" /><col className="guest-col-seats" /><col className="guest-col-status" /><col className="guest-col-actions" /></colgroup>
      <thead><tr>
        <th scope="col">{onSelectionChange && <label className="guest-select-control"><input type="checkbox" aria-label={lang === 'en' ? 'Select all guests on this page' : 'ជ្រើសរើសភ្ញៀវទាំងអស់លើទំព័រនេះ'} disabled={saving || !selectable.length} checked={allSelected} ref={node => { if (node) node.indeterminate = selectedCount > 0 && !allSelected; }} onChange={() => onSelectionChange(allSelected ? [] : selectable.map(guest => String(guest.backendId || guest.id)))} /></label>}{text("thGuest", "ឈ្មោះភ្ញៀវ")}</th>
        <th scope="col">{text("thGroup", "ក្រុម")}</th>
        <th scope="col">{text("thCategory", "ប្រភេទ")}</th>
        <th scope="col">{text("thSeats", "ចំនួនកៅអី")}</th>
        <th scope="col">{labels.status}</th>
        <th scope="col" className="guest-actions-heading">{text("thActions", "Actions")}</th>
      </tr></thead>
      <tbody>
        {guests.map((guest) => {
          const actions = <GuestRowActions guest={guest} saving={saving} onShowQr={onShowQr} onShowTicket={onShowTicket} onInspectGuest={onInspectGuest} deliveryPath={deliveryPath} inviteUrl={guestInviteUrl(currentDraft, guest, publicInvitation)} onCopyLink={onCopyLink} onMarkAsSent={onMarkAsSent} onEdit={onEdit} onDelete={onDelete} shareMessage={buildShareMessage(guest, currentDraft, publicInvitation, lang) || guestInviteUrl(currentDraft, guest, publicInvitation)} t={t} />;
          return <tr key={guest.id} className="guest-record-row" onDoubleClick={() => !saving && onEdit?.(guest)}>
            <>
              <td className="guest-person-cell" data-label={text("thGuest", "ឈ្មោះភ្ញៀវ")}>
                {onSelectionChange && <label className="guest-select-control"><input type="checkbox" aria-label={lang === 'en' ? `Select guest: ${guest.name}` : `ជ្រើសរើសភ្ញៀវ៖ ${guest.name}`} disabled={saving || guest.pending} checked={selectedIds.includes(String(guest.backendId || guest.id))} onDoubleClick={event => event.stopPropagation()} onChange={() => { const id = String(guest.backendId || guest.id); onSelectionChange(selectedIds.includes(id) ? selectedIds.filter(value => value !== id) : [...selectedIds, id]); }} /></label>}
                <div className="guest-person"><span className={`guest-avatar ${guest.group === groups[1]?.name ? "guest-avatar-bride" : ""}`} aria-hidden="true">{initials(guest.name)}</span>
                  <div className="guest-person-info"><strong>{guest.name}</strong>
                    {guest.companionName && <span className="guest-companion">{guest.companionName}</span>}
                    <span className="guest-contact">
                      <Phone size={12} aria-hidden="true" />
                      {guest.phone ? (
                        <a href={`tel:${guest.phone}`} className="guest-phone-link" title={lang === "en" ? `Call ${guest.name}` : `ហៅទៅកាន់ ${guest.name}`}>
                          {guest.phone}
                        </a>
                      ) : (
                        text("contactMissing", "មិនមានលេខទូរស័ព្ទ")
                      )}
                    </span>
                    {guest.note && <details className="guest-note"><summary><Lock size={12} aria-hidden="true" /> {text("fieldNote", "ចំណាំ")} · <span className="guest-note-private">{lang === "en" ? "Owner only" : "ឯកជន"}</span></summary><p>{guest.note}</p></details>}
                  </div>
                </div>
              </td>
              <td className="guest-group-cell" data-label={text("fieldGroup", "ក្រុម")}><span className="guest-group-tag">{guestOptionLabel(guest.group || "—", lang)}</span></td>
              <td className="guest-category-cell" data-label={text("fieldCategory", "ប្រភេទ")}><span className="guest-category">{guestOptionLabel(guest.category || "—", lang)}</span></td>
              <td className="guest-seat-cell" data-label={text("thSeats", "ចំនួនកៅអី")}><span className="guest-seat-count"><Armchair size={15} aria-hidden="true" />{guest.count || 1}</span><span className="guest-table-number">{guest.seat || text("noTable", "មិនទាន់កំណត់តុ")}</span></td>
              <td className="guest-status-cell" data-label={labels.status}><div className="pe-guest-statuses">
                {guest.checkedIn && <StatusBadge status="CHECKED_IN" label={text("checkedIn", "Checked in")} variant="success" />}
                {guest.rsvpStatus && <StatusBadge status={guest.rsvpStatus} label={`RSVP: ${rsvpLabels[({ ATTENDING: "attending", NOT_ATTENDING: "declined", DECLINED: "declined", MAYBE: "maybe", PENDING: "pending" })[guest.rsvpStatus]] || guest.rsvpStatus}`} />}
                {!guest.checkedIn && !guest.rsvpStatus && <StatusBadge status={guest.sendStatus} />}
                {(guest.checkedIn || guest.rsvpStatus) && guest.sendStatus && ![SEND_STATUS.pending, "PENDING", SEND_STATUS.responded, "RESPONDED"].includes(guest.sendStatus) && <StatusBadge status={guest.sendStatus} />}
              </div></td>
              <td className="guest-action-cell">{actions}</td>
            </>
          </tr>;
        })}
        {guests.length === 0 && <tr className="guest-empty-row"><td colSpan="6">
          <div className="guest-empty-state"><span className="guest-empty-icon">{isFiltered ? <SearchX size={28} aria-hidden="true" /> : <Users size={28} aria-hidden="true" />}</span>
            <h3>{isFiltered ? text("emptySearchTitle", "មិនមានលទ្ធផលស្វែងរកទេ") : text("emptyTitle", "មិនទាន់មានភ្ញៀវនៅឡើយទេ")}</h3>
            <p>{emptyMessage ?? text(isFiltered ? "emptySearchTitle" : "emptyListHint")}</p>
            <div className="guest-empty-actions">{isFiltered ? onClearFilters && <button type="button" className="guest-button guest-button-secondary" onClick={onClearFilters}>{text("clearFilters", "សម្អាតតម្រង")}</button> : <>
              {onOpenAddGuest && <button type="button" className="guest-button guest-button-primary" onClick={onOpenAddGuest}><Plus size={17} aria-hidden="true" />{text("addGuestAction", "បន្ថែមភ្ញៀវ")}</button>}
              {onOpenImport && <button type="button" className="guest-button guest-button-secondary" onClick={onOpenImport}><Upload size={17} aria-hidden="true" />{text("importBtn", "នាំចូល")}</button>}
            </>}</div>
          </div>
        </td></tr>}
      </tbody>
    </ResponsiveTable>
  );
}
