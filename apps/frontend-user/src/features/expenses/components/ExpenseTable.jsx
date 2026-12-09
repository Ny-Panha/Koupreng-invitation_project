import { Pagination, SearchInput } from '@/shared/ui';
import { useId, useState } from "react";
import '@/shared/ui/CollectionControls.css';
import './ExpenseTable.css';
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { EXPENSE_CATEGORIES, expenseCategoryLabel } from "../expenseCategories";
import { exportFilteredExpensesCsv } from "../expenseCsv";
import { formatLocalDate } from "@/shared/utils/localDate";
import {
    IoCalendarClearOutline,
    IoCarOutline,
    IoCheckmarkCircleOutline,
    IoColorPaletteOutline,
    IoCreateOutline,
    IoCubeOutline,
    IoDownloadOutline,
    IoFastFoodOutline,
    IoShirtOutline,
    IoTimeOutline,
    IoTrashOutline,
    IoWalletOutline,
    IoWarningOutline,
} from "react-icons/io5";

const CAT_ICONS = {
    "Food & Catering": IoFastFoodOutline,
    "Decor & Flowers": IoColorPaletteOutline,
    "Attire & Makeup": IoShirtOutline,
    "Venue & Transport": IoCarOutline,
    "Other": IoCubeOutline,
};

export function ExpenseTable({
    expenses = [],
    selectedCat,
    setSelectedCat,
    search,
    setSearch,
    editExpense,
    deleteExpense,
    saving,
    t,
    lang = "en",
    onAddExpense,
    eventTitle = "expenses",
    currency:controlledCurrency,
}) {
    const searchId=useId();
    const [selectedCurrency, setSelectedCurrency] = useState("All");
    const [sort,setSort] = useState('newest');
    const currencies = Array.from(new Set(expenses.map((item) => item.currency || "USD")));
    const activeCurrency = controlledCurrency || (currencies.includes(selectedCurrency) ? selectedCurrency : "All");
    const filtered = expenses.filter((e) => {
        const matchCat = selectedCat === "All" || e.category === selectedCat;
        const matchCurrency = activeCurrency === "All" || (e.currency || "USD") === activeCurrency;
        const matchSearch = !search || (e.name || "").toLowerCase().includes(search.toLowerCase()) || (e.vendorName || "").toLowerCase().includes(search.toLowerCase());
        return matchCat && matchCurrency && matchSearch;
    });
    filtered.sort((a,b) => {
        if(sort === 'name' || sort === 'name-desc') return (a.name || '').localeCompare(b.name || '',lang === 'en' ? 'en' : 'km')*(sort === 'name-desc' ? -1:1);
        if(sort === 'amount' || sort === 'amount-desc') return ((Number(a.amount)||0)-(Number(b.amount)||0))*(sort === 'amount-desc' ? -1:1);
        return sort === 'oldest' ? String(a.date || '').localeCompare(b.date || '') : String(b.date || '').localeCompare(a.date || '');
    });
    const collection=useCollectionPage(filtered,`${selectedCat}:${activeCurrency}:${search}:${sort}`);
    const {page:currentPage,size,onPageChange:setPage,onSizeChange:setSize}=collection.pagination;
    const visible=collection.visible;
    const hasActiveFilters = selectedCat !== "All" || (!controlledCurrency && activeCurrency !== "All") || Boolean(search);

    return (
        <div className="exp-content">
            {/* Filter bar */}
            <h2 className="exp-ledger-title">{lang === 'en' ? 'Expense ledger' : 'បញ្ជីចំណាយ'}{controlledCurrency && <span className="exp-ledger-currency">{controlledCurrency}</span>}</h2>
            {expenses.length > 0 && <div className="exp-filter-bar">
                <div className="exp-toolbar-controls">
                    <div className="k-collection-field exp-search-field"><label htmlFor={searchId}>{lang === 'en' ? 'Search expenses' : 'ស្វែងរកចំណាយ'}</label><SearchInput id={searchId} resultCount={filtered.length} value={search} onChange={event => {setSearch(event.target.value);setPage(0);}} onClear={() => {setSearch('');setPage(0);}} ariaLabel={t ? t('searchPlaceholder') : 'Search expenses'}/></div>
                    <label className="k-collection-field"><span>{lang === 'en' ? 'Category' : 'ប្រភេទ'}</span><select value={selectedCat} onChange={event => {setSelectedCat(event.target.value);setPage(0);}}><option value="All">{t ? t('catAll') : 'All categories'}</option>{Array.from(new Set([...EXPENSE_CATEGORIES.map(item => item.value),...expenses.map(item => item.category).filter(Boolean)])).map(category => <option key={category} value={category}>{expenseCategoryLabel(category,t,lang)}</option>)}</select></label>
                    <label className="k-collection-field"><span>{lang === 'en' ? 'Sort by' : 'តម្រៀបតាម'}</span><select value={sort} onChange={event => {setSort(event.target.value);setPage(0);}}><option value="newest">{lang === 'en' ? 'Newest first' : 'ថ្មីបំផុត'}</option><option value="oldest">{lang === 'en' ? 'Oldest first' : 'ចាស់បំផុត'}</option><option value="name">{lang === 'en' ? 'Name A–Z' : 'ឈ្មោះ ក–អ'}</option><option value="name-desc">{lang === 'en' ? 'Name Z–A' : 'ឈ្មោះ អ–ក'}</option><option value="amount" disabled={activeCurrency === 'All'}>{lang === 'en' ? 'Amount: low to high' : 'ចំនួន៖ តិចទៅច្រើន'}</option><option value="amount-desc" disabled={activeCurrency === 'All'}>{lang === 'en' ? 'Amount: high to low' : 'ចំនួន៖ ច្រើនទៅតិច'}</option></select></label>
                    {!controlledCurrency && currencies.length>1 && <label className="k-collection-field"><span>{lang === 'en' ? 'Currency' : 'រូបិយប័ណ្ណ'}</span><select aria-label={lang === 'en' ? 'Filter by currency' : 'តម្រៀបតាមរូបិយប័ណ្ណ'} value={activeCurrency} onChange={event => {setSelectedCurrency(event.target.value);if(event.target.value === 'All') setSort('newest');setPage(0);}}><option value="All">{lang === 'en' ? 'All currencies' : 'គ្រប់រូបិយប័ណ្ណ'}</option>{currencies.map(code => <option key={code} value={code}>{code}</option>)}</select></label>}
                    <button type="button" className="workspace-button exp-reset-button" disabled={!hasActiveFilters} onClick={() => {setSelectedCat('All');setSelectedCurrency('All');setSearch('');setPage(0);}}>{t ? t('clearFilters') : 'Clear filters'}</button>
                    <button type="button" className="workspace-button exp-export-button" disabled={!filtered.length} onClick={() => exportFilteredExpensesCsv(filtered,eventTitle)}><IoDownloadOutline aria-hidden="true"/>{lang === 'en' ? 'Export CSV' : 'នាំចេញ CSV'}</button>
                </div>
            </div>}
            {filtered.length === 0 ? (
                <div className="exp-empty">
                    <div className="exp-empty-icon"><IoWalletOutline aria-hidden="true" /></div>
                    <h3>{t ? t(expenses.length ? "noMatches" : "emptyTitle") : "No expense records yet"}</h3>
                    <p>{t ? t(expenses.length ? "noMatchesText" : "emptyText") : "Start by recording your first wedding expense."}</p>
                    {!expenses.length && onAddExpense && <button type="button" className="workspace-button primary" onClick={onAddExpense}>{lang === 'en' ? 'Record first expense' : 'កត់ត្រាចំណាយដំបូង'}</button>}
                </div>
            ) : (
                <div className="exp-table-wrap">
                    <table className="exp-table">
                        <thead>
                            <tr>
                                <th>{t ? t("colExpense") : "Expense Item"}</th>
                                <th>{t ? t("colCategory") : "Category"}</th>
                                <th>{t ? t("colBudget") : "Estimated Budget"}</th>
                                <th>{t ? t("colAmount") : "Actual Spent"}</th>
                                <th>{t ? t("colDate") : "Date"}</th>
                                <th>{t ? t("colStatus") : "Status"}</th>
                                <th className="exp-th-actions">{t ? t("colActions") : "Actions"}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map((item) => {
                                const Icon = CAT_ICONS[item.category] || IoCubeOutline;
                                const isItemOver = item.budget > 0 && item.amount > item.budget;
                                return (
                                    <tr key={item.id} className={isItemOver ? "exp-row-over" : ""}>
                                        <td data-label={t ? t("colExpense") : "Expense"}>
                                            <div className="exp-item-name-cell">
                                                <span className="exp-name-text">{item.name}</span>
                                                {item.vendorName && (
                                                    <span className="exp-vendor-sub">{item.vendorName}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td data-label={t ? t("colCategory") : "Category"}>
                                            <span className="exp-cat-badge">
                                                <Icon aria-hidden="true" />
                                                {expenseCategoryLabel(item.category, t, lang)}
                                            </span>
                                        </td>
                                        <td data-label={t ? t("colBudget") : "Budget"}>
                                            <span className="exp-budget-val">{item.currency === "KHR" ? `${item.budget.toLocaleString()} ៛` : `$${item.budget.toLocaleString()}`}</span>
                                        </td>
                                        <td data-label={t ? t("colAmount") : "Amount"}>
                                            <span className={`exp-amount${isItemOver ? " is-over" : ""}`}>
                                                {item.currency === "KHR" ? `${item.amount.toLocaleString()} ៛` : `$${item.amount.toLocaleString()}`}
                                            </span>
                                            {isItemOver && (
                                                <span className="exp-over-tag">
                                                    <IoWarningOutline aria-hidden="true" />
                                                    {t ? t("sumOverBudget") : "Over"}
                                                </span>
                                            )}
                                        </td>
                                        <td data-label={t ? t("colDate") : "Date"}>
                                            <span className="exp-date-val">
                                                <IoCalendarClearOutline aria-hidden="true" />
                                                {formatLocalDate(item.date, lang)}
                                            </span>
                                        </td>
                                        <td data-label={t ? t("colStatus") : "Status"}>
                                            <span className={`exp-status-badge ${item.status === "paid" ? "paid" : "pending"}`}>
                                                {item.status === "paid" ? (
                                                    <><IoCheckmarkCircleOutline aria-hidden="true" />{t ? t("statusPaid") : "Paid"}</>
                                                ) : (
                                                    <><IoTimeOutline aria-hidden="true" />{t ? t("statusPending") : "Pending"}</>
                                                )}
                                            </span>
                                        </td>
                                        <td data-label={t ? t("colActions") : "Actions"}>
                                            <div className="exp-row-actions">
                                                <button
                                                    type="button"
                                                    className="exp-action-btn"
                                                    onClick={() => editExpense(item)}
                                                >
                                                    <IoCreateOutline aria-hidden="true" />
                                                    {t ? t("editBtn") : "Edit"}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="exp-action-btn exp-danger-btn"
                                                    disabled={saving}
                                                    onClick={() => deleteExpense(item.id)}
                                                >
                                                    <IoTrashOutline aria-hidden="true" />
                                                    {t ? t("deleteBtn") : "Delete"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            <Pagination page={currentPage} size={size} total={filtered.length} onPageChange={setPage} onSizeChange={value => { setSize(value); setPage(0); }} />
        </div>
    );
}

export default ExpenseTable;
