import { Download, Plus } from 'lucide-react';
import { Pagination, SearchInput } from '@/shared/ui';
import GiftRecordForm from './components/GiftRecordForm';
import '@/shared/ui/CollectionControls.css';
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { Gift } from "lucide-react";

import { useBackendMessages } from "../../shared/i18n/useBackendMessages";
import { useGifts } from "./hooks/useGifts";
import { GiftStatsCards } from "./components/GiftStatsCards";
import { GiftTable } from "./components/GiftTable";
import { formatGiftMethod } from "./components/giftMethodDisplay";
import { exportFilteredGiftsCsv } from "./giftCsv";
import { useState } from 'react';
import "./GiftsFeature.css";

export function GiftsFeature() {
    const { text: t, lang } = useBackendMessages("gifts");
    const [search, setSearch] = useState(''), [currency, setCurrency] = useState(''), [methodFilter, setMethodFilter] = useState('');
    const [sort, setSort] = useState('newest'), [page, setPage] = useState(0), [size, setSize] = useState(25);
    const {
        eventId,
        showForm,
        openAddForm,
        drafts,
        backendInvitation,
        gifts,
        guestOptions,
        editingId,
        form,
        updateForm,
        isDuplicateGift,
        resetForm,
        submitGift,
        editGift,
        deleteGift,
        saving,
        error,
        loading,
    } = useGifts();

    const methods = Array.from(new Set(gifts.map(g => String(g.method || '').trim()).filter(Boolean)));
    const filtered = gifts.filter(gift =>
        (!currency || gift.currency === currency) &&
        (!methodFilter || String(gift.method || '').trim() === methodFilter) &&
        (!search || `${gift.name} ${gift.note}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
    ).sort((a,b) =>
        sort === 'amountAsc' ? Number(a.amount)-Number(b.amount) : sort === 'amountDesc' ? Number(b.amount)-Number(a.amount) : sort === 'name' ? a.name.localeCompare(b.name, lang === 'en' ? 'en' : 'km') : Number(b.id)-Number(a.id));
    const currentPage = Math.min(page, Math.max(0,Math.ceil(filtered.length/size)-1));
    const changeFilter = setter => event => { setter(event.target.value); setPage(0); };
    if (loading && !backendInvitation) return <PageSkeleton layout="dashboard" />;

    return (
        <main className="wg-page" aria-busy={loading}>
            {loading && <LoadingRegion />}
            {/* Hero */}
            <header className="dash-page-header">
                <div className="wg-hero-content">
                    <h1 className="wg-title">
                        <Gift size={20} strokeWidth={1.75} aria-hidden="true" />
                        {t("title")}
                    </h1>
                    <p className="wg-subtitle">{t("subtitle")}</p>
                </div>
                <button type="button" className="workspace-button primary" onClick={openAddForm} disabled={!backendInvitation?.id || saving}><Plus size={18} aria-hidden="true" />{lang === 'en' ? 'Record a gift' : 'កត់ត្រាចំណងដៃ'}</button>
            </header>

            {error && <div className="workspace-notice" role="alert">{error}</div>}

            {!backendInvitation?.id && !drafts.length && (
                <div className="wg-empty">
                    <div className="wg-empty-icon"><Gift size={28} strokeWidth={1.5} aria-hidden="true" /></div>
                    <h3>{t("noInvitationsTitle")}</h3>
                    <p>{t("noInvitationsText")}</p>
                </div>
            )}

            {/* Stats */}
            {eventId && gifts.length > 0 && <GiftStatsCards gifts={gifts} t={t} />}

            {/* Filters & Ledger */}
            {eventId && <div className="gift-filter-toolbar">
                <label className="collection-field collection-search"><span>{lang === 'en' ? 'Search gifts' : 'ស្វែងរកចំណងដៃ'}</span><SearchInput resultCount={filtered.length} value={search} onChange={changeFilter(setSearch)} onClear={() => { setSearch(''); setPage(0); }} ariaLabel={lang === 'en' ? 'Search gifts' : 'ស្វែងរកចំណងដៃ'} /></label>
                <label>{lang === 'en' ? 'Currency' : 'រូបិយប័ណ្ណ'}<select value={currency} onChange={event => { setCurrency(event.target.value); setSort('newest'); setPage(0); }}><option value="">{lang === 'en' ? 'All currencies' : 'គ្រប់រូបិយប័ណ្ណ'}</option><option value="USD">USD</option><option value="KHR">KHR</option></select></label>
                {methods.length > 0 && <label>{lang === 'en' ? 'Method' : 'វិធីបង់ប្រាក់'}<select value={methodFilter} onChange={changeFilter(setMethodFilter)}><option value="">{lang === 'en' ? 'All methods' : 'គ្រប់វិធីបង់ប្រាក់'}</option>{methods.map(m => <option key={m} value={m}>{formatGiftMethod(m, lang)}</option>)}</select></label>}
                <label>{lang === 'en' ? 'Sort by' : 'តម្រៀបតាម'}<select value={sort} onChange={changeFilter(setSort)}><option value="newest">{lang === 'en' ? 'Newest first' : 'ថ្មីបំផុត'}</option><option value="name">{lang === 'en' ? 'Contributor name' : 'ឈ្មោះអ្នកចូលរួម'}</option>{currency && <><option value="amountAsc">{lang === 'en' ? 'Amount: low to high' : 'ទឹកប្រាក់៖ តិចទៅច្រើន'}</option><option value="amountDesc">{lang === 'en' ? 'Amount: high to low' : 'ទឹកប្រាក់៖ ច្រើនទៅតិច'}</option></>}</select></label>
                <div className="gift-filter-actions">
                    <button type="button" className="workspace-button" disabled={!search && !currency && !methodFilter && sort === 'newest'} onClick={() => { setSearch(''); setCurrency(''); setMethodFilter(''); setSort('newest'); setPage(0); }}>{lang === 'en' ? 'Reset filters' : 'សម្អាតតម្រង'}</button>
                    <button type="button" className="workspace-button" disabled={!filtered.length} onClick={() => exportFilteredGiftsCsv(filtered, backendInvitation?.title || 'gifts')}><Download size={16} aria-hidden="true" /><span>{lang === 'en' ? 'Export CSV' : 'នាំចេញ CSV'}</span></button>
                </div>
            </div>}
            {showForm && <GiftRecordForm {...{ gifts, guestOptions, form, editingId, updateForm, submitGift, resetForm, isDuplicateGift, saving, error, t, lang }} />}

            {eventId && (
                <GiftTable
                    gifts={filtered.slice(currentPage * size, (currentPage+1) * size)}
                    guestOptions={guestOptions}
                    editGift={editGift}
                    deleteGift={(id) => deleteGift(id, `${t("deleteConfirmTitle")} ${t("deleteConfirmText")}`)}
                    saving={saving}
                    t={t}
                    lang={lang}
                />
            )}
            {eventId && <Pagination page={currentPage} size={size} total={filtered.length} onPageChange={setPage} onSizeChange={value => { setSize(value); setPage(0); }} />}
        </main>
    );
}

export default GiftsFeature;
