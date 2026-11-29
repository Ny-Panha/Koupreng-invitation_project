import { useSyncExternalStore } from 'react';
import {
    IoCalendarClearOutline,
    IoCardOutline,
    IoCashOutline,
    IoCreateOutline,
    IoPhonePortraitOutline,
    IoTrashOutline,
} from "react-icons/io5";
import { getGuestLabel } from "./guestLabels";
import GiftRecordForm from './GiftRecordForm';
import './GiftLedger.css';
import { formatLocalDate } from "@/shared/utils/localDate";

const METHOD_STYLES = {
    "Bakong QR": { bg: "var(--ui-theme-info-soft, #e0f2fe)", color: "var(--ui-theme-info, #0369a1)", Icon: IoPhonePortraitOutline },
    ABA: { bg: "var(--ui-theme-warning-soft, #fef3c7)", color: "var(--ui-theme-warning, #b45309)", Icon: IoCardOutline },
    Cash: { bg: "var(--ui-theme-success-soft, #dcfce7)", color: "var(--ui-theme-success, #15803d)", Icon: IoCashOutline },
    "សាច់ប្រាក់": { bg: "var(--ui-theme-success-soft, #dcfce7)", color: "var(--ui-theme-success, #15803d)", Icon: IoCashOutline },
};

const phoneQuery = '(max-width: 768px)';
const isPhone = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(phoneQuery).matches;
const subscribePhone = listener => {
    if (typeof window.matchMedia !== 'function') return () => {};
    const media = window.matchMedia(phoneQuery);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
};
const serverPhone = () => false;

export function GiftTable({
    gifts = [],
    guestOptions = [],
    form,
    editingId,
    updateForm,
    submitGift,
    resetForm,
    isDuplicateGift,
    editGift,
    deleteGift,
    saving,
    t,
    lang = "en",
}) {
    const phone = useSyncExternalStore(subscribePhone, isPhone, serverPhone);
    const labels = {
        name: t ? t("colName") : "Contributor Name",
        amount: t ? t("colAmount") : "Amount",
        method: t ? t("colMethod") : "Payment Method",
        date: t ? t("colDate") : "Date",
        note: t ? t("colNote") : "Wishes / Notes",
        actions: t ? t("colActions") : "Actions",
    };

    return (
        <>
        <GiftRecordForm {...{ gifts, guestOptions, form, editingId, updateForm, submitGift, resetForm, isDuplicateGift, saving, t, lang }} />
        {!phone && <div className="wg-table-wrap">
            <table className="wg-table wg-table-fixed w-full">
                <colgroup>
                    <col className="w-[21%]" />
                    <col className="w-[20%]" />
                    <col className="w-[13%]" />
                    <col className="w-[15%]" />
                    <col className="w-[18%]" />
                    <col className="w-[13%]" />
                </colgroup>
                <thead>
                    <tr>
                        <th>{labels.name} <em aria-hidden="true">*</em></th>
                        <th>{labels.amount}</th>
                        <th>{labels.method}</th>
                        <th>{labels.date}</th>
                        <th>{labels.note}</th>
                        <th className="wg-th-actions">{labels.actions}</th>
                    </tr>
                </thead>
                <tbody>
                    {gifts.map((gift) => {
                        const methodStyle = METHOD_STYLES[gift.method] || METHOD_STYLES["Bakong QR"];
                        const MethodIcon = methodStyle.Icon;
                        const linkedGuest = guestOptions.find((guest) => String(guest.id) === String(gift.guestId));
                        return (
                            <tr key={gift.id}>
                                <td data-label={labels.name}><span className="wg-name-text">{linkedGuest ? getGuestLabel(linkedGuest) : gift.name}</span><small className="gift-source-label">{lang === "en" ? "Manual record" : "កំណត់ត្រាដោយដៃ"}</small></td>
                                <td data-label={labels.amount}><span className="wg-amount">{gift.currency === "KHR" ? `${gift.amount.toLocaleString()} ៛` : `$${gift.amount.toLocaleString()}`}</span></td>
                                <td data-label={labels.method}>
                                    <span className="wg-method-badge" style={{ background: methodStyle.bg, color: methodStyle.color }}>
                                        <MethodIcon aria-hidden="true" />{gift.method === "Cash" ? (lang === "en" ? "Cash" : "សាច់ប្រាក់") : gift.method || "?"}
                                    </span>
                                </td>
                                <td data-label={labels.date} className="wg-muted"><IoCalendarClearOutline aria-hidden="true" />{formatLocalDate(gift.date, lang)}</td>
                                <td data-label={labels.note} className="wg-muted wg-note-cell">{gift.note || <span className="wg-dash">—</span>}</td>
                                <td data-label={labels.actions}>
                                    <div className="wg-row-actions">
                                        <button type="button" className="wg-action-btn" onClick={() => editGift(gift)} disabled={saving}>
                                            <IoCreateOutline aria-hidden="true" />{t ? t("editBtn") : "Edit"}
                                        </button>
                                        <button type="button" className="wg-action-btn wg-danger-btn" disabled={saving} onClick={() => deleteGift(gift.id)}>
                                            <IoTrashOutline aria-hidden="true" />{t ? t("deleteBtn") : "Delete"}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                    {!gifts.length && <tr><td className="wg-inline-empty" colSpan={6}>{t ? t("emptyText") : "No gift records yet. Use Add Gift to record one."}</td></tr>}
                </tbody>
            </table>
        </div>}
        {phone && <section className="gift-mobile-ledger" aria-label={lang === 'en' ? 'Gift records' : 'កំណត់ត្រាចំណងដៃ'}>
            {gifts.map(gift => {
                const linkedGuest = guestOptions.find(guest => String(guest.id) === String(gift.guestId));
                const style = METHOD_STYLES[gift.method] || METHOD_STYLES['Bakong QR'];
                const Icon = style.Icon;
                return <article className="gift-mobile-record" key={gift.id}>
                    <div className="gift-mobile-record-heading"><div><h2>{linkedGuest ? getGuestLabel(linkedGuest) : gift.name}</h2><span>{lang === 'en' ? 'Manual record' : 'កំណត់ត្រាដោយដៃ'}</span></div><div className="gift-mobile-record-amount"><span>{gift.currency}</span><strong>{Number(gift.amount).toLocaleString(undefined, { maximumFractionDigits: gift.currency === 'KHR' ? 0 : 2 })}</strong></div></div>
                    <dl><div><dt>{labels.method}</dt><dd><Icon aria-hidden="true" />{gift.method === 'Cash' ? (lang === 'en' ? 'Cash' : 'សាច់ប្រាក់') : gift.method || '—'}</dd></div><div><dt>{labels.date}</dt><dd>{formatLocalDate(gift.date, lang)}</dd></div>{gift.note && <div><dt>{labels.note}</dt><dd>{gift.note}</dd></div>}</dl>
                    <div className="wg-row-actions"><button type="button" className="wg-action-btn" onClick={() => editGift(gift)} disabled={saving}><IoCreateOutline aria-hidden="true" />{t ? t('editBtn') : 'Edit'}</button><button type="button" className="wg-action-btn wg-danger-btn" onClick={() => deleteGift(gift.id)} disabled={saving}><IoTrashOutline aria-hidden="true" />{t ? t('deleteBtn') : 'Delete'}</button></div>
                </article>;
            })}
            {!gifts.length && <p className="gift-mobile-empty">{t ? t('emptyText') : 'No gift records yet.'}</p>}
        </section>}
        </>
    );
}

export default GiftTable;
