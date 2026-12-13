import {
    AlertCircle,
    Plus,
    Wallet,
} from "lucide-react";
import { LoadingRegion, PageSkeleton } from "@/shared/ui/LoadingState";
import { useBackendMessages } from "../../shared/i18n/useBackendMessages";
import { useExpenses } from "./hooks/useExpenses";
import { ExpenseSummaryCards } from "./components/ExpenseSummaryCards";
import { ExpenseTable } from "./components/ExpenseTable";
import { ExpenseFormModal } from "./components/ExpenseFormModal";
import "./ExpensesPage.css";
import { useSearchParams } from 'react-router-dom';

export function ExpensesList() {
    const { text: t, lang } = useBackendMessages("expenses");
    const [query,setQuery]=useSearchParams();
    const {
        eventId,
        drafts,
        backendInvitation,
        expenses,
        selectedCat,
        setSelectedCat,
        search,
        setSearch,
        showForm,
        openAddModal,
        editingId,
        form,
        updateForm,
        addPaymentRow,
        updatePaymentRow,
        removePaymentRow,
        resetForm,
        submitExpense,
        editExpense,
        deleteExpense,
        totalBudget,
        totalSpent,
        isOver,
        diff,
        percent,
        byCurrency,
        currencyCode,
        saving,
        error,
        loading,
    } = useExpenses();
    const currency=['USD','KHR'].includes(query.get('currency')) ? query.get('currency') : ['USD','KHR'].includes(currencyCode) ? currencyCode : 'USD';
    const changeCurrency=code => setQuery(current => {const next=new URLSearchParams(current);next.set('currency',code);return next;},{replace:true});
    const openScopedAdd=() => {openAddModal();updateForm('currency',currency);};

    if (loading && !backendInvitation) {
        return (
            <main className="exp-page">
                <PageSkeleton layout="dashboard" />
            </main>
        );
    }

    return (
        <main className="exp-page" aria-busy={loading}>
            {loading && <LoadingRegion />}
            {/* Hero */}
            <header className="dash-page-header">
                <div className="exp-hero-content">
                    <h1 className="exp-title">
                        <Wallet size={20} strokeWidth={1.75} aria-hidden="true" />
                        {lang === 'en' ? 'Budget & expenses' : 'ថវិកា និងចំណាយ'}
                    </h1>
                </div>
                <button
                    type="button"
                    className="workspace-button primary"
                    disabled={!eventId || saving}
                    onClick={openScopedAdd}
                >
                    <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                    {t ? t("addBtn") : "+ Add Expense"}
                </button>
            </header>

            {error && (
                <div className="exp-alert exp-alert-error" role="alert">
                    <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>{error}</span>
                </div>
            )}

            {!backendInvitation?.id && !drafts.length && (
                <div className="exp-empty">
                    <div className="exp-empty-icon"><Wallet size={28} strokeWidth={1.5} aria-hidden="true" /></div>
                    <h3>{t ? t("noInvitationsTitle") || "No events found" : "No events"}</h3>
                    <p>{t ? t("noInvitationsText") || "Create an event first to track expenses." : "Create event first."}</p>
                </div>
            )}

            {/* Stats */}
            {eventId && (
                <ExpenseSummaryCards
                    totalBudget={totalBudget}
                    totalSpent={totalSpent}
                    isOver={isOver}
                    diff={diff}
                    percent={percent}
                    byCurrency={byCurrency}
                    currencyCode={currencyCode}
                    expenses={expenses}
                    onCategory={setSelectedCat}
                    selectedCategory={selectedCat}
                    currency={currency}
                    onCurrencyChange={changeCurrency}
                    eventId={eventId}
                    lang={lang}
                    t={t}
                />
            )}

            {/* Modal */}
            <ExpenseFormModal
                key={`${eventId}:${editingId ?? "new"}:${showForm}`}
                show={showForm && !!eventId}
                editingId={editingId}
                form={form}
                updateForm={updateForm}
                submitExpense={submitExpense}
                resetForm={resetForm}
                addPaymentRow={addPaymentRow}
                updatePaymentRow={updatePaymentRow}
                removePaymentRow={removePaymentRow}
                saving={saving}
                error={error}
                t={t}
            />

            {/* Table */}
            {eventId && (
                <ExpenseTable
                    onAddExpense={openScopedAdd}
                    expenses={expenses}
                    selectedCat={selectedCat}
                    setSelectedCat={setSelectedCat}
                    search={search}
                    setSearch={setSearch}
                    editExpense={editExpense}
                    deleteExpense={(id) => deleteExpense(id, t ? t("deleteConfirmText") : null)}
                    saving={saving}
                    t={t}
                    lang={lang}
                    eventTitle={backendInvitation?.title || "expenses"}
                    currency={currency}
                />
            )}
        </main>
    );
}

export default ExpensesList;
