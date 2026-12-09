import { CardGridSkeleton } from '@/shared/ui/LoadingState';
import { useEffect, useId, useRef, useState } from "react";
import { api } from '@/shared/api/httpClient';
import { unwrap } from '@/shared/api/helpers';
import { Link } from "react-router-dom";
import { Check, ImageOff, Heart, X } from "lucide-react";
import SearchInput from '@/shared/ui/SearchInput';
import SearchableSelect from '@/shared/ui/SearchableSelect';
import { useAuth } from '@/features/auth/hooks/useAuth';
import Modal from "@/shared/ui/Modal";
import { TEMPLATES } from "../../templates/data/templatesData";
import { isPublicCatalogTemplate, matchesTemplateSearch, requiresTemplateAccess, templateCategory } from "../../templates/model/catalogPolicy";
import { templateIdentity, templatePriceLabel } from "../../templates/model/templateIdentity";
import { resolveFirstPagePreview } from "../../templates/model/templateFirstPagePreviews";
import { resolveTemplateRenderer } from "../../templates/registry/templateRegistry";
import "./TemplateChooser.css";

function Thumbnail({ template, english }) {
  const [failed, setFailed] = useState(false);
  const preview = resolveFirstPagePreview(template, english ? "en" : "km", true);
  return <div className="tc-thumbnail">{preview.poster && !failed
    ? <img {...preview.poster} sizes="(max-width: 520px) 85vw, (max-width: 900px) 38vw, 260px" width="390" height="844" alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <span><ImageOff aria-hidden="true" />{english ? 'Preview image unavailable' : 'មិនមានរូបភាពគំរូ'}</span>}</div>;
}

export default function TemplateChooser(props) {
  const { user } = useAuth();
  const favoritesKey = `koupreng.template-favorites.${user?.id || 'visitor'}`;
  return <TemplateLibrary key={favoritesKey} favoritesKey={favoritesKey} {...props} />;
}

function TemplateLibrary({ favoritesKey, templates, status, onRetry, currentId, eventType = "WEDDING", language = "KH", onSelect, onClose, english = false, selectionAllowed = true }) {
  const copy = (km, en) => english ? en : km;
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [style, setStyle] = useState('ALL');
  const [price, setPrice] = useState('ALL');
  const [sort, setSort] = useState('catalog');
  const [recommended, setRecommended] = useState([]);
  useEffect(() => {
    let active = true;
    api.get('/v1/templates/recommendations', { skipAuth: true, params: { eventType, language, pricePreference: 'ALL' } }).then(unwrap)
      .then(rows => { if (active) setRecommended((Array.isArray(rows) ? rows : []).map(row => templateIdentity(row.template || row))); })
      .catch(() => { if (active) setRecommended([]); });
    return () => { active = false; };
  }, [eventType, language]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(() => !window.matchMedia('(max-width: 767px)').matches);
  const [favorites, setFavorites] = useState(() => {
    try { const data = JSON.parse(localStorage.getItem(favoritesKey)); return Array.isArray(data) ? data.filter(item => typeof item === 'string').slice(0, 200) : []; } catch { return []; }
  });
  const [favoriteError, setFavoriteError] = useState(false);
  const [candidate, setCandidate] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pendingSelection = useRef(false);
  const source = status === "error" ? TEMPLATES : templates.filter(isPublicCatalogTemplate);
  const categories = [...new Set(source.map(templateCategory))];
  const styles = [...new Set(source.map(item => item.style).filter(Boolean))];
  const newestSupported = source.some(item => Number.isFinite(Date.parse(item.createdAt)));
  const labels = { ALL: copy("ទាំងអស់", "All designs"), TRADITIONAL: copy("ប្រពៃណីខ្មែរ", "Khmer tradition"), MODERN: copy("ទំនើប", "Modern"), MINIMALIST: copy("សាមញ្ញ", "Minimalist"), LUXURY: copy("ប្រណីត", "Luxury"), FLORAL: copy("ផ្កា", "Floral"), CONTEMPORARY: copy("សហសម័យ", "Contemporary") };
  const filtered = source.filter(template => (category === "ALL" || templateCategory(template) === category)
    && (style === 'ALL' || template.style === style)
    && (price === 'ALL' || requiresTemplateAccess(template) === (price === 'PREMIUM'))
    && (!onlyFavorites || favorites.includes(templateIdentity(template))) && matchesTemplateSearch(template, query))
    .map((template, index) => ({ template, index }))
    .sort((a, b) => {
      const rank = template => { const index = recommended.indexOf(templateIdentity(template)); return index < 0 ? Number.MAX_SAFE_INTEGER : index; };
      return (sort === 'recommended' ? rank(a.template) - rank(b.template) : sort === 'newest' ? (Date.parse(b.template.createdAt) || 0) - (Date.parse(a.template.createdAt) || 0) : sort === 'name' ? (a.template.name || '').localeCompare(b.template.name || '', english ? 'en' : 'km') : 0) || a.index - b.index;
    })
    .map(row => row.template);
  const reset = () => {
    setQuery(''); setCategory('ALL'); setStyle('ALL'); setPrice('ALL'); setOnlyFavorites(false); setSort('catalog');
    document.getElementById(searchId)?.focus();
  };
  const filterCount = [category !== 'ALL', style !== 'ALL', price !== 'ALL', sort !== 'catalog', onlyFavorites].filter(Boolean).length;
  const toggleFavorite = code => {
    const next = favorites.includes(code) ? favorites.filter(item => item !== code) : [...favorites, code].slice(-200);
    setFavorites(next);
    try { localStorage.setItem(favoritesKey, JSON.stringify(next)); setFavoriteError(false); } catch { setFavoriteError(true); }
  };
  const compatible = template => (!template.supportedEventTypes?.length || template.supportedEventTypes.includes(eventType))
    && (!template.supportedLanguages?.length || template.supportedLanguages.includes(language));
  const available = template => selectionAllowed && status === "ready" && isPublicCatalogTemplate(template) && resolveTemplateRenderer(template).available && compatible(template);
  const selected = templates.find(template => templateIdentity(template) === candidate);
  const confirm = async () => {
    if (pendingSelection.current || !selected || !available(selected)) return;
    pendingSelection.current = true;
    setBusy(true); setMessage("");
    try {
      const outcome = await onSelect(selected);
      if (outcome?.message) setMessage(outcome.message);
    } catch {
      setMessage(copy("មិនអាចប្តូរគំរូបានទេ។ សូមព្យាយាមម្តងទៀត។", "The design could not be changed. Try again."));
    } finally {
      pendingSelection.current = false;
      setBusy(false);
    }
  };
  const close = () => { if (!pendingSelection.current) onClose?.(); };
  return <Modal isOpen onClose={close} closeDisabled={busy} size="xl" className="tc-modal" title={copy("ប្តូរគំរូ", "Change template")}
    subtitle={copy("មើលគំរូពេញលេញ រួចជ្រើសរើសរចនាបថសម្រាប់កម្មវិធីរបស់អ្នក។", "Preview a complete invitation, then choose a design for your event.")}
    footer={<div className="tc-confirm">
      {message && <p className="tc-selection-error" role="alert">{message}</p>}
      <div className="tc-confirm-row">
        <div>
          <p role="status">{busy ? copy("កំពុងពិនិត្យគំរូ…", "Checking design…") : selected ? (english ? selected.style || selected.name : selected.name || selected.style) : copy("ជ្រើសរើសគំរូដើម្បីបន្ត", "Select a design to continue")}</p>
          {selected && !busy && <button type="button" className="tc-clear-selection" onClick={() => { setCandidate(''); setMessage(''); }}><X size={14} aria-hidden="true" />{copy('សម្អាតជម្រើស', 'Clear selection')}</button>}
        </div>
        <button type="button" className="inv-primary-btn" disabled={!selected || !available(selected) || busy} onClick={confirm}>{copy("ប្រើគំរូដែលបានជ្រើសរើស", "Use selected design")}</button>
      </div>
    </div>}>
    <div className="tc-controls">
      <SearchInput id={searchId} value={query} onChange={event => setQuery(event.target.value)} onClear={() => setQuery('')} ariaLabel={copy('ស្វែងរកគំរូ', 'Search designs')} placeholder={copy('ឈ្មោះ កូដ ឬរចនាបថ', 'Name, code or style')} loading={status === 'loading'} resultCount={filtered.length} />
      <details className="tc-filter-disclosure" open={filtersOpen} onToggle={event => setFiltersOpen(event.currentTarget.open)}><summary>{copy('តម្រង និងការតម្រៀប', 'Filters & sort')}{filterCount > 0 && <span className="tc-filter-count">{copy(`${filterCount} កំពុងប្រើ`, `${filterCount} active`)}</span>}</summary><div className="tc-refinements">
        {styles.length > 0 && <SearchableSelect label={copy('រចនាបថ', 'Design style')} value={style} onChange={setStyle} options={[{ value: 'ALL', label: copy('រចនាបថទាំងអស់', 'All styles') }, ...styles.map(value => ({ value, label: value }))]} />}
        <SearchableSelect label={copy('តម្លៃគំរូ', 'Design price')} value={price} onChange={setPrice} options={[{value:'ALL',label:copy('តម្លៃទាំងអស់','All prices')},{value:'FREE',label:copy('ឥតគិតថ្លៃ','Free')},{value:'PREMIUM',label:copy('ប្រណីត','Premium')}]} />
        <SearchableSelect label={copy('តម្រៀបគំរូ', 'Sort designs')} value={sort} onChange={setSort} options={[{value:'catalog',label:copy('លំដាប់បញ្ជី','Catalog order')},{value:'name',label:copy('តាមឈ្មោះ','Name A–Z')},...(newestSupported ? [{value:'newest',label:copy('ថ្មីបំផុត','Newest first')}] : []),...(recommended.length ? [{value:'recommended',label:copy('បានណែនាំ','Recommended')}] : [])]} />
        <button type="button" className="tc-favorites-filter" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(value => !value)}><Heart size={17} aria-hidden="true" />{copy('ចំណូលចិត្ត', 'Favorites')} ({favorites.length})</button>
      </div>
      <div className="tc-filters" role="group" aria-label={copy("ប្រភេទគំរូ", "Design categories")}>{["ALL", ...categories].map(key => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{labels[key] || key}</button>)}</div></details>
      {Boolean(filterCount || query.trim()) && <button type="button" className="tc-reset" onClick={reset}>{copy('សម្អាតតម្រង', 'Clear filters')}</button>}
    </div>
    {status === "loading" && <CardGridSkeleton variant="template" label={copy("កំពុងផ្ទុកគំរូ…", "Loading the invitation collection…")} />}
    {status === "error" && <div role="status" className="tc-state"><p>{copy("មិនអាចផ្ទុកបញ្ជីគំរូបានទេ។ គំរូខាងក្រោមអាចមើលតែប៉ុណ្ណោះ។", "The catalog is unavailable. These demo designs are preview only.")}</p><button type="button" onClick={onRetry}>{copy("សាកម្តងទៀត", "Try again")}</button></div>}
    {favoriteError && <p role="status">{copy('ចំណូលចិត្តមានតែក្នុងពេលនេះ ព្រោះកម្មវិធីរុករកមិនអាចរក្សាទុកបាន។', 'Favorites are available for this visit; browser storage is unavailable.')}</p>}
    {status !== "loading" && <><p className="tc-count" role="status">{filtered.length} {copy("គំរូ", filtered.length === 1 ? "design" : "designs")}</p><div className="tc-grid">{filtered.map(template => {
      const code = templateIdentity(template);
      const chosen = candidate === code;
      const inUse = [template.id, template.backendId, template.code, template.slug].map(String).includes(String(currentId));
      const price = templatePriceLabel(template, english ? "en" : "km");
      return <article key={code} className={`tc-card ${chosen ? "is-selected" : ""}`} data-template={code}>
        <div className="tc-artwork"><Thumbnail template={template} english={english} /><button type="button" className="tc-favorite" aria-pressed={favorites.includes(code)} aria-label={`${copy('ចំណូលចិត្ត', 'Favorite')} ${template.name}`} onClick={() => toggleFavorite(code)}><Heart size={18} fill={favorites.includes(code) ? 'currentColor' : 'none'} aria-hidden="true" /></button></div>
        <div className="tc-card-body"><p className="tc-category">{labels[templateCategory(template)] || templateCategory(template)}{inUse && <span><Check size={14} aria-hidden="true" />{copy("កំពុងប្រើ", "In use")}</span>}</p>
          <h3>{english ? template.style || template.name : template.name || template.style}</h3>
          <p className="tc-access">{status !== "ready" ? copy("មើលគំរូប៉ុណ្ណោះ", "Preview only") : requiresTemplateAccess(template) ? `Premium · ${price || copy("រួមបញ្ចូលក្នុងគម្រោង Premium", "Included with Premium access")}` : copy("ឥតគិតថ្លៃ", "Free")}</p>
          {status === "ready" && !available(template) && <p className="tc-unavailable">{!compatible(template) ? copy("មិនគាំទ្រប្រភេទកម្មវិធី ឬភាសានេះទេ", "Unavailable for this event or language") : copy("មិនទាន់អាចប្រើក្នុង Studio", "Studio unavailable")}</p>}
          <div className="tc-actions"><Link to={`/templates/${encodeURIComponent(code)}`} target="_blank" rel="noopener noreferrer" aria-label={`${copy("មើលគំរូ", "Preview")} ${english ? template.style || template.name : template.name} (${copy("ផ្ទាំងថ្មី", "new tab")})`}>{copy("មើលគំរូ", "Preview")}</Link>
            <button type="button" aria-pressed={chosen} disabled={!available(template) || busy} onClick={() => { setCandidate(code); setMessage(""); }}>{chosen ? <><Check size={15} aria-hidden="true" />{copy("បានជ្រើសរើស", "Selected")}</> : copy("ជ្រើសរើស", "Select")}</button></div>
        </div>
      </article>;
    })}</div>{filtered.length === 0 && <div className="tc-state"><p>{source.length === 0 ? copy("មិនទាន់មានគំរូដែលអាចជ្រើសរើសបានទេ។", "There are no published designs available.") : copy("មិនមានគំរូត្រូវនឹងការស្វែងរកទេ។", "No designs match your search or category.")}</p>{source.length === 0 && status === 'ready' && <button type="button" onClick={onRetry}>{copy("ផ្ទុកឡើងវិញ", "Refresh collection")}</button>}</div>}</>}
  </Modal>;
}
