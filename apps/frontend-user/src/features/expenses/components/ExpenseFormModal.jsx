import { useUiCopy } from '@/shared/i18n/useUiCopy';
import {
    Plus,
    Trash2,
} from "lucide-react";
import { CrudDialog, toast } from "@/shared/ui";
import { addMoney } from '@/shared/utils/money';
import { EXPENSE_CATEGORIES, expenseCategoryLabel } from "../expenseCategories";
import { DatePicker } from "../../../shared/ui/DatePicker";


export function ExpenseFormModal({
    show,
    editingId,
    form,
    updateForm,
    submitExpense,
    resetForm,
    addPaymentRow,
    updatePaymentRow,
    removePaymentRow,
    saving,
    error,
    t,
}) {
    const copy = useUiCopy();
    if (!show) return null;

    const sumPayments = (form.payments || []).reduce((total, payment) => {
        const amount = Number(payment.amount);
        return Number.isFinite(amount) && amount >= 0 ? addMoney(total, amount) : total;
    }, 0);
    const budget = Number(form.budget) || 0;
    const remainingBalance = budget - sumPayments;
    const paymentStatus = sumPayments === 0
        ? "unpaid"
        : sumPayments >= budget ? "paid" : "partial";
    const progress = budget > 0 ? Math.min((sumPayments / budget) * 100, 100) : sumPayments > 0 ? 100 : 0;

    return (
        <CrudDialog value={form} onClose={resetForm} onSubmit={async event => { const saved = await submitExpense(event); if (saved) toast.success(copy('បានរក្សាទុកចំណាយ', 'Expense saved')); return saved; }} editing={Boolean(editingId)} saving={saving} error={error}
            onAddAnother={() => { const next = { ...form, name: "", budget: "", amount: "", vendorName: "", notesText: "", payments: [] }; Object.entries(next).forEach(([key,value]) => updateForm(key,value)); return next; }} title={t ? t(editingId ? "formTitleEdit" : "formTitleAdd") : editingId ? "Edit Expense" : "Add New Expense"}
            size="xl" subtitle={copy("រៀបចំថវិកា និងកត់ត្រាការបង់ប្រាក់របស់អ្នក។", "Plan the cost, then record each payment as it is made.")}>
                    <div className="exp-form k-crud-wide">
                        <div className="exp-form-body">
                            <div className="exp-form-col">
                                <label className="exp-field-full">
                                    <span>{t ? t("fieldName") : "Expense Item Name"} <em>*</em></span>
                                    <input
                                        type="text"
                                        required
                                        placeholder={t ? t("fieldNamePlaceholder") : "e.g. Venue Rental, Catering..."}
                                        value={form.name}
                                        onChange={(e) => updateForm("name", e.target.value)}
                                    />
                                </label>
                                <label className="exp-field-full">
                                    <span>{t ? t("fieldCategory") : "Category"}</span>
                                    <select
                                        value={form.category}
                                        onChange={(e) => updateForm("category", e.target.value)}
                                    >
                                        {EXPENSE_CATEGORIES.map(({ value: cat }) => (
                                            <option key={cat} value={cat}>{expenseCategoryLabel(cat, t)}</option>
                                        ))}
                                    </select>
                                </label>
                                <div className="exp-budget-grid">
                                    <label className="exp-field-full">
                                        <span>{t ? t("fieldBudget") : "Estimated Budget"}</span>
                                        <div className="exp-input-with-icon">
                                            <span className="exp-input-prefix">{form.currency === "KHR" ? "៛" : "$"}</span>
                                            <input
                                                type="number"
                                                min="0"
                                                step="any"
                                                placeholder="0"
                                                value={form.budget}
                                                onChange={(e) => updateForm("budget", e.target.value)}
                                            />
                                        </div>
                                    </label>
                                    <label className="exp-field-full">
                                        <span>{t ? t("fieldAmount") : "Actual Expense ($) / ចំណាយពិត"}</span>
                                        <div className="exp-input-with-icon">
                                            <span className="exp-input-prefix">{form.currency === "KHR" ? "៛" : "$"}</span>
                                            <input
                                                type="number"
                                                placeholder="0"
                                                    value={sumPayments}
                                                    readOnly
                                                    aria-readonly="true"
                                                    className="exp-calculated-input"
                                            />
                                        </div>
                                            <small className="exp-field-hint">{t ? t("actualAutoHint") : "(គណនាស្វ័យប្រវត្តិតាមការបង់ប្រាក់)"}</small>
                                    </label>
                                </div>
                                    <label className="exp-field-full">
                                        <span>{t ? t("fieldRemaining") : "Remaining Balance ($) / នៅខ្វះ"}</span>
                                        <div className="exp-input-with-icon">
                                            <span className="exp-input-prefix">{form.currency === "KHR" ? "៛" : "$"}</span>
                                            <input
                                                type="number"
                                                value={remainingBalance}
                                                readOnly
                                                aria-readonly="true"
                                                className="exp-calculated-input"
                                            />
                                        </div>
                                    </label>
                                    <div className="exp-payment-progress" aria-live="polite">
                                        <div className="exp-payment-progress-heading">
                                            <span>{t ? t("paymentStatus") : "ស្ថានភាពការបង់ប្រាក់"}</span>
                                            <strong className={`exp-payment-status exp-payment-status-${paymentStatus}`}>
                                                {t ? t(paymentStatus === "unpaid" ? "statusUnpaid" : paymentStatus === "partial" ? "statusPartial" : "statusFullyPaid") : paymentStatus}
                                            </strong>
                                        </div>
                                        <div
                                            className="exp-payment-progress-track"
                                            role="progressbar"
                                            aria-label={t ? t("paymentProgress") : "Payment progress"}
                                            aria-valuemin="0"
                                            aria-valuemax="100"
                                            aria-valuenow={Math.round(progress)}
                                        >
                                            <span style={{ width: `${progress}%` }} />
                                        </div>
                                        <small>{Math.round(progress)}% {t ? t("paidOfBudget") : "paid"}</small>
                                    </div>
                                <label className="exp-field-full">
                                    <span>{t ? t("currency") : "Currency"}</span>
                                    <select aria-label={t ? t("currency") : "Currency"} value={form.currency || "USD"} onChange={(e) => updateForm("currency", e.target.value)}>
                                        <option value="USD">USD ($)</option>
                                        <option value="KHR">KHR (៛)</option>
                                    </select>
                                </label>
                                <label className="exp-field-full">
                                    <span>{t ? t("fieldDate") : "Date"}</span>
                                    <DatePicker
                                        value={form.date}
                                        onChange={(v) => updateForm("date", v)}
                                        placeholder={t ? t("fieldDate") : "Date"}
                                    />
                                </label>
                            </div>

                            <div className="exp-form-col">
                                <label className="exp-field-full">
                                    <span>{t ? t("fieldVendor") : "Vendor Name"}</span>
                                    <input
                                        type="text"
                                        placeholder={t ? t("fieldVendorPlaceholder") || "e.g. Sokha Hotel, Wedding Studio..." : "e.g. Sokha Hotel, Wedding Studio..."}
                                        value={form.vendorName}
                                        onChange={(e) => updateForm("vendorName", e.target.value)}
                                    />
                                </label>
                                <label className="exp-field-full exp-field-notes">
                                    <span>{t ? t("fieldNotes") : "Additional Notes"}</span>
                                    <textarea
                                        rows={3}
                                        placeholder={t ? t("placeholderNotes") : "Contract details or contact numbers..."}
                                        value={form.notesText}
                                        onChange={(e) => updateForm("notesText", e.target.value)}
                                    />
                                </label>

                                {/* Payments / Deposits section */}
                                <div className="exp-payments-section">
                                    <div className="exp-payments-header">
                                        <span className="exp-payments-title">
                                            {t ? t("paymentsTitle") : "Payments & Installments"} ({form.payments?.length || 0})
                                        </span>
                                        <button
                                            type="button"
                                            className="exp-add-payment-btn"
                                            onClick={addPaymentRow}
                                        >
                                            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                                            {t ? t("addPaymentBtn") : "+ Add"}
                                        </button>
                                    </div>
                                    {(form.payments || []).length === 0 ? (
                                        <div className="exp-payments-empty">
                                            {t ? t("paymentsEmpty") || "មិនទាន់មានការកក់ប្រាក់ ឬបង់រំលស់ទេ" : "No deposits or installments recorded yet."}
                                        </div>
                                    ) : (
                                        (form.payments || []).map((p, idx) => (
                                            <div key={idx} className="exp-payment-row">
                                                <input
                                                    type="text"
                                                    className="exp-payment-desc"
                                                    placeholder={t ? t("paymentFor") : "ការពិពណ៌នា (ឧ. ប្រាក់កក់)"}
                                                    aria-label={`${t ? t("paymentFor") : "ការពិពណ៌នាការបង់ប្រាក់"} ${idx + 1}`}
                                                    value={p.desc || ""}
                                                    onChange={(e) => updatePaymentRow(idx, "desc", e.target.value)}
                                                />
                                                <div className="exp-payment-amount-wrap">
                                                    <span className="exp-input-prefix">{form.currency === "KHR" ? "៛" : "$"}</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        className="exp-payment-amount"
                                                        placeholder="0"
                                                        aria-label={`${t ? t("paymentAmount") : "ចំនួនប្រាក់"} ${idx + 1}`}
                                                        value={p.amount || ""}
                                                        onChange={(e) => updatePaymentRow(idx, "amount", e.target.value)}
                                                    />
                                                </div>
                                                <input
                                                    type="date"
                                                    className="exp-payment-date"
                                                    aria-label={`${t ? t("paymentDate") : "កាលបរិច្ឆេទបង់ប្រាក់"} ${idx + 1}`}
                                                    value={p.date || ""}
                                                    onChange={(e) => updatePaymentRow(idx, "date", e.target.value)}
                                                />
                                                <button
                                                    type="button"
                                                    className="exp-payment-del-btn"
                                                    title={t ? t("deleteInstallment") : "Delete installment"}
                                                    aria-label={`${t ? t("deleteInstallment") : "Delete installment"} ${idx + 1}`}
                                                    onClick={() => removePaymentRow(idx)}
                                                >
                                                    <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                    {sumPayments > budget && (
                                        <p className="exp-payment-warning" role="alert">
                                            {t ? t("paymentsOverBudget") : "ការបង់ប្រាក់សរុបលើសពីថវិកាគ្រោងទុក។"}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                    </div>
        </CrudDialog>
    );
}

export default ExpenseFormModal;
