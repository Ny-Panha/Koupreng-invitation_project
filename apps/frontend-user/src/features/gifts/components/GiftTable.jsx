import { useSyncExternalStore } from 'react';
import {
    Calendar,
    PencilLine,
    Trash2,
} from "lucide-react";
import { getGuestLabel } from "./guestLabels";
import { formatGiftMethod, getGiftMethodStyle } from "./giftMethodDisplay";
import './GiftLedger.css';
import { formatLocalDate } from "@/shared/utils/localDate";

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
        {!phone && <div className="wg-table-wrap">
            <table className="wg-table wg-table-fixed w-full">
                <colgroup>
                    <col className="w-[21%]" />
                    <col className="w-[18%]" />
                    <col className="w-[16%]" />
                    <col className="w-[14%]" />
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
                        const methodStyle = getGiftMethodStyle(gift.method);
                        const MethodIcon = methodStyle.Icon;
                        const methodLabel = formatGiftMethod(gift.method, lang);
                        const linkedGuest = guestOptions.find((guest) => String(guest.id) === String(gift.guestId));
                        return (
                            <tr key={gift.id}>
                                <td data-label={labels.name}><span className="wg-name-text">{linkedGuest ? getGuestLabel(linkedGuest) : gift.name}</span></td>
                                <td data-label={labels.amount}><span className="wg-amount">{gift.currency === "KHR" ? `${gift.amount.toLocaleString()} ៛` : `$${gift.amount.toLocaleString()}`}</span></td>
                                <td data-label={labels.method}>
                                    <span className="wg-method-badge" style={{ background: methodStyle.bg, color: methodStyle.color }}>
                                        <MethodIcon aria-hidden="true" />{methodLabel}
                                    </span>
                                </td>
                                <td data-label={labels.date} className="wg-muted"><Calendar size={14} strokeWidth={1.75} aria-hidden="true" />{formatLocalDate(gift.date, lang)}</td>
                                <td data-label={labels.note} className="wg-muted wg-note-cell">{gift.note || <span className="wg-dash">—</span>}</td>
                                <td data-label={labels.actions}>
                                    <div className="wg-row-actions">
                                        <button type="button" className="wg-action-btn" onClick={() => editGift(gift)} disabled={saving}>
                                            <PencilLine size={15} strokeWidth={1.75} aria-hidden="true" />{t ? t("editBtn") : "Edit"}
                                        </button>
                                        <button type="button" className="wg-action-btn wg-danger-btn" disabled={saving} onClick={() => deleteGift(gift.id)}>
                                            <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />{t ? t("deleteBtn") : "Delete"}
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
                const style = getGiftMethodStyle(gift.method);
                const Icon = style.Icon;
                return <article className="gift-mobile-record" key={gift.id}>
                    <div className="gift-mobile-record-heading"><div><h2>{linkedGuest ? getGuestLabel(linkedGuest) : gift.name}</h2></div><div className="gift-mobile-record-amount"><span>{gift.currency}</span><strong>{Number(gift.amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></div></div>
                    <dl><div><dt>{labels.method}</dt><dd><Icon aria-hidden="true" />{formatGiftMethod(gift.method, lang)}</dd></div><div><dt>{labels.date}</dt><dd>{formatLocalDate(gift.date, lang)}</dd></div>{gift.note && <div><dt>{labels.note}</dt><dd>{gift.note}</dd></div>}</dl>
                    <div className="wg-row-actions"><button type="button" className="wg-action-btn" onClick={() => editGift(gift)} disabled={saving}><PencilLine size={15} strokeWidth={1.75} aria-hidden="true" />{t ? t('editBtn') : 'Edit'}</button><button type="button" className="wg-action-btn wg-danger-btn" onClick={() => deleteGift(gift.id)} disabled={saving}><Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />{t ? t('deleteBtn') : 'Delete'}</button></div>
                </article>;
            })}
            {!gifts.length && <p className="gift-mobile-empty">{t ? t('emptyText') : 'No gift records yet.'}</p>}
        </section>}
        </>
    );
}

export default GiftTable;
