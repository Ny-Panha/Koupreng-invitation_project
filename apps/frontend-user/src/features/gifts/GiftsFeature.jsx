import { Plus } from 'lucide-react';
import { Pagination, SearchInput } from '@/shared/ui';
import GiftRecordForm from './components/GiftRecordForm';
import GiftVisualizations from './components/GiftVisualizations';
import '@/shared/ui/CollectionControls.css';
import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { IoGiftOutline } from "react-icons/io5";

import { useBackendMessages } from "../../shared/i18n/useBackendMessages";
import { useGifts } from "./hooks/useGifts";
import { GiftStatsCards } from "./components/GiftStatsCards";
import { GiftTable } from "./components/GiftTable";
import { useState } from 'react';
import "./GiftsFeature.css";

export function GiftsFeature() {
    const { text: t, lang } = useBackendMessages("gifts");
    const [search, setSearch] = useState(''), [currency, setCurrency] = useState('');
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

    const filtered = gifts.filter(gift => (!currency || gift.currency === currency) && (!search || `${gift.name} ${gift.note}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))).sort((a,b) =>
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
                        <IoGiftOutline aria-hidden="true" />
                        {t("title")}
                    </h1>
                    <p className="wg-subtitle">{t("subtitle")}</p>
                    <p className="wg-tx-scope-note">{lang === 'en' ? 'Owner-recorded wedding gifts & contributions (USD and KHR totaled separately; distinct from ABA PayWay orders).' : 'កំណត់ត្រាចំណងដៃដែលម្ចាស់កម្មវិធីកត់ត្រា (គណនា USD និង KHR ដាច់ដោយឡែកពីគ្នា មិនមែនជាការទូទាត់កញ្ចប់ ABA PayWay ទេ)។'}</p>
                </div>
                <button type="button" className="workspace-button primary" onClick={openAddForm} disabled={!backendInvitation?.id || saving}><Plus size={18} aria-hidden="true" />{lang === 'en' ? 'Record a gift' : 'កត់ត្រាចំណងដៃ'}</button>
            </header>

            {error && <div className="workspace-notice" role="alert">{error}</div>}

            {!backendInvitation?.id && !drafts.length && (
                <div className="wg-empty">
                    <div className="wg-empty-icon"><IoGiftOutline aria-hidden="true" /></div>
                    <h3>{t("noInvitationsTitle")}</h3>
                    <p>{t("noInvitationsText")}</p>
                </div>
            )}

            {/* Stats */}
            {eventId && gifts.length > 0 && <GiftStatsCards gifts={gifts} t={t} />}
            {eventId && <GiftVisualizations gifts={gifts} lang={lang} />}

            {/* Table */}
            {eventId && <div className="gift-filter-toolbar">
                <label className="collection-field collection-search"><span>{lang === 'en' ? 'Search gifts' : 'ស្វែងរកចំណងដៃ'}</span><SearchInput resultCount={filtered.length} value={search} onChange={changeFilter(setSearch)} onClear={() => { setSearch(''); setPage(0); }} ariaLabel={lang === 'en' ? 'Search gifts' : 'ស្វែងរកចំណងដៃ'} /></label>
                <label>{lang === 'en' ? 'Currency' : 'រូបិយប័ណ្ណ'}<select value={currency} onChange={event => { setCurrency(event.target.value); setSort('newest'); setPage(0); }}><option value="">{lang === 'en' ? 'All currencies' : 'គ្រប់រូបិយប័ណ្ណ'}</option><option value="USD">USD</option><option value="KHR">KHR</option></select></label>
                <label>{lang === 'en' ? 'Sort by' : 'តម្រៀបតាម'}<select value={sort} onChange={changeFilter(setSort)}><option value="newest">{lang === 'en' ? 'Newest first' : 'ថ្មីបំផុត'}</option><option value="name">{lang === 'en' ? 'Contributor name' : 'ឈ្មោះអ្នកចូលរួម'}</option>{currency && <><option value="amountAsc">{lang === 'en' ? 'Amount: low to high' : 'ទឹកប្រាក់៖ តិចទៅច្រើន'}</option><option value="amountDesc">{lang === 'en' ? 'Amount: high to low' : 'ទឹកប្រាក់៖ ច្រើនទៅតិច'}</option></>}</select></label>
                <button type="button" className="workspace-button" disabled={!search && !currency && sort === 'newest'} onClick={() => { setSearch(''); setCurrency(''); setSort('newest'); setPage(0); }}>{lang === 'en' ? 'Reset filters' : 'សម្អាតតម្រង'}</button>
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
