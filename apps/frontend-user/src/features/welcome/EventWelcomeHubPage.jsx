import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Armchair,
  ArrowUp,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Upload,
  UserRound,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { welcomeApi } from '@/features/qr/api/welcomeApi';
import { memoryApi } from '@/features/memories/api/memoryApi';
import ProgramTimeline from '@/features/templates/shared/ProgramTimeline';
import InvitationMenuSection from '@/features/templates/shared/menu/InvitationMenuSection';
import { safeDirections } from '@/features/templates/shared/invitationFeatures';
import { safeJson } from '@/features/wedding-builder/utils/invitationDraftAdapter';
import { normalizeEventMenu } from '@/features/templates/shared/menu/menuModel';
import Modal from '@/shared/ui/Modal';
import './EventWelcomeHubPage.css';

function countMeaningfulChars(value) {
  const cleaned = String(value || '')
    .replace(/(?:\u200B|\u200C|\u200D|\uFEFF|\u00AD|\s)+/g, '');
  return [...cleaned].length;
}

function FloorPlanHighlight({ floorPlan, matchedTableId, english }) {
  const tables = floorPlan?.tables || [];
  const venue = floorPlan?.venue;
  const markerX = (value) => Math.max(85, Math.min(715, value * 7.2 + 40));
  const markerY = (value) => Math.max(30, Math.min(465, value * 4.4 + 30));
  if (!tables.length) return null;

  return (
    <div className="welcome-floorplan-svg-wrap" role="region" aria-label={english ? 'Reception floor plan' : 'ប្លង់តុភ្ញៀវ'}>
      <svg viewBox="0 0 800 500" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <rect x="0" y="0" width="800" height="500" rx="18" fill="#fdfaf0" />
        <rect x="18" y="18" width="764" height="464" rx="14" fill="none" stroke="#d8c398" strokeWidth="1.5" />
        {venue?.stage && (
          <g transform={`translate(${markerX(venue.stage.x)}, ${markerY(venue.stage.y)})`}>
            <rect x="-70" y="-16" width="140" height="32" rx="10" fill="#17372d" />
            <text y="4" textAnchor="middle" fill="#fff7e8" fontSize="15" fontWeight="700">
              {english ? 'Stage' : 'ឆាក'}
            </text>
          </g>
        )}

        {tables.map((t) => {
          const isMatch = matchedTableId != null && Number(t.tableId) === Number(matchedTableId);
          const cx = Math.max(55, Math.min(745, Number(t.x ?? 50) * 7.2 + 40));
          const cy = Math.max(92, Math.min(450, Number(t.y ?? 50) * 4.4 + 30));
          return (
            <g key={t.tableId} transform={`translate(${cx}, ${cy})`}>
              {isMatch && (
                <>
                  <circle r="38" fill="rgba(184, 140, 56, 0.22)" stroke="#b88c38" strokeWidth="2" strokeDasharray="4 3" />
                  <circle r="28" fill="#b88c38" stroke="#17372d" strokeWidth="2.5" />
                </>
              )}
              {!isMatch && <circle r="22" fill="#efe7d6" stroke="#c8b791" strokeWidth="1.2" />}
              <text
                y="4"
                textAnchor="middle"
                fill={isMatch ? '#ffffff' : '#575249'}
                fontSize={isMatch ? '12' : '11'}
                fontWeight={isMatch ? '800' : '600'}
              >
                {t.tableLabel || t.tableName || `#${t.tableId}`}
              </text>
            </g>
          );
        })}

        {venue?.entrance && (
          <g transform={`translate(${markerX(venue.entrance.x)}, ${markerY(venue.entrance.y)})`}>
            <rect x="-70" y="-13" width="140" height="26" rx="8" fill="#e9dec7" />
            <text y="4" textAnchor="middle" fill="#4f3e21" fontSize="15" fontWeight="700">
              {english ? 'Entrance' : 'ច្រកចូល'}
            </text>
          </g>
        )}
      </svg>
      {!venue && (
        <p className="welcome-floorplan-note">
          {english ? 'Table overview. A venue layout has not been published.' : 'តារាងតុ។ ប្លង់ទីតាំងមិនទាន់បានផ្សព្វផ្សាយទេ។'}
        </p>
      )}
    </div>
  );
}

export default function EventWelcomeHubPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const welcomeToken = searchParams.get('w') || '';

  return <WelcomeHub key={JSON.stringify([slug, welcomeToken])} slug={slug} welcomeToken={welcomeToken} />;
}

function WelcomeHub({ slug, welcomeToken }) {
  const reduced = useReducedMotion();
  const [hub, setHub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lang, setLang] = useState('km');

  // Seat finder state
  const [seatQuery, setSeatQuery] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [seatResult, setSeatResult] = useState(null);
  const [pendingCandidate, setPendingCandidate] = useState(null);
  const [seatError, setSeatError] = useState('');
  const [searchingSeat, setSearchingSeat] = useState(false);
  const searchInputRef = useRef(null);
  const searchAbortRef = useRef(null);
  const searchGenerationRef = useRef(0);

  // Wishes state
  const [wishes, setWishes] = useState([]);
  const [wishesLoading, setWishesLoading] = useState(false);
  const [wishName, setWishName] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState('');

  // Memories gallery state
  const [memories, setMemories] = useState([]);
  const [nextMemoriesPage, setNextMemoriesPage] = useState(null);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
  const [memoriesError, setMemoriesError] = useState(false);
  const [lightboxMemory, setLightboxMemory] = useState(null);
  const [guestName, setGuestName] = useState('');
  const [guestCaption, setGuestCaption] = useState('');
  const [guestUploading, setGuestUploading] = useState(false);
  const [guestUploadStatus, setGuestUploadStatus] = useState('');

  const en = lang === 'en';
  const text = useCallback((enText, kmText) => (en ? enText : kmText), [en]);

  useEffect(() => {
    if (!slug || !welcomeToken) {
      setLoading(false);
      setError('Invalid or missing welcome link.');
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError('');
    welcomeApi
      .getPublicWelcomeHub(slug, welcomeToken)
      .then((res) => {
        if (!active) return;
        setHub(res);
        setLang(String(res.languageMode).toLowerCase() === 'en' ? 'en' : 'km');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Welcome hub unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, welcomeToken]);

  const loadWishes = useCallback(async () => {
    if (!slug || !welcomeToken || !hub) return;
    setWishesLoading(true);
    try {
      const items = await welcomeApi.listPublicWishes?.(slug, welcomeToken);
      setWishes(Array.isArray(items) ? items : []);
    } catch {
      setWishes([]);
    } finally {
      setWishesLoading(false);
    }
  }, [slug, welcomeToken, hub]);

  useEffect(() => {
    void loadWishes();
  }, [loadWishes]);

  const loadMemories = useCallback(async (page = 0) => {
    if (!slug || !welcomeToken || !hub?.memoriesEnabled) return;
    setMemoriesLoading(true);
    setMemoriesError(false);
    try {
      const res = await memoryApi.listPublic(slug, welcomeToken, page, 48);
      const items = res?.items || [];
      setMemories((current) =>
        page === 0
          ? items
          : [...new Map([...current, ...items].map((item) => [item.id, item])).values()]
      );
      setNextMemoriesPage(page + 1 < res?.totalPages ? page + 1 : null);
    } catch {
      setMemoriesError(true);
    } finally {
      setMemoriesLoading(false);
    }
  }, [slug, welcomeToken, hub?.memoriesEnabled]);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  useEffect(() => () => {
    searchAbortRef.current?.abort();
  }, []);

  const parsedContent = useMemo(() => {
    if (!hub || !hub.contentJson) return {};
    return safeJson(hub.contentJson) || {};
  }, [hub]);

  const menuState = useMemo(() => normalizeEventMenu(parsedContent.eventMenuV1), [parsedContent]);
  const hasMenu = menuState.enabled && menuState.items.some((item) => item.enabled !== false && (item.nameKm?.trim() || item.nameEn?.trim()));
  const hasSchedule = useMemo(() => {
    if (parsedContent.showSchedule === false || parsedContent.enabledSections?.schedule === false) return false;
    const hasFlat = Array.isArray(parsedContent.schedule) && parsedContent.schedule.some((row) => row?.enabled !== false);
    const hasDays = Array.isArray(parsedContent.programDays)
      && parsedContent.programDays.some((day) => day?.enabled !== false && Array.isArray(day.items) && day.items.some((i) => i?.enabled !== false));
    return hasFlat || hasDays;
  }, [parsedContent]);
  const mapHref = safeDirections(hub?.googleMapUrl || parsedContent?.googleMapUrl);

  const lookupMode = String(hub?.seatLookupMode || 'VERIFIED').toUpperCase();
  const isNameSearchMode = lookupMode === 'NAME_ONLY';
  const isSeatSearchDisabled = lookupMode === 'DISABLED';

  // Smart debounced Khmer/English guest search when NAME_ONLY is active
  const performSmartSearch = useCallback(async (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (countMeaningfulChars(trimmed) < 2) {
      searchAbortRef.current?.abort();
      setSearchingSeat(false);
      setSeatError('');
      setSeatResult(null);
      return;
    }

    searchAbortRef.current?.abort();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    searchAbortRef.current = controller;
    const gen = ++searchGenerationRef.current;

    setSearchingSeat(true);
    setSeatError('');
    try {
      const res = await welcomeApi.lookupPublicSeat(
        slug,
        { welcomeToken, query: trimmed },
        controller ? { signal: controller.signal } : undefined
      );
      if (gen !== searchGenerationRef.current) return;
      setSeatResult(res);
    } catch (err) {
      if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') return;
      if (gen !== searchGenerationRef.current) return;
      setSeatError(
        text(
          'Seat search is temporarily unavailable. Please tap retry or ask at the reception desk.',
          'ការស្វែងរកតុមានបញ្ហាបណ្ដោះអាសន្ន។ សូមព្យាយាមម្ដងទៀត ឬសាកសួរនៅតុស្វាគមន៍។'
        )
      );
    } finally {
      if (gen === searchGenerationRef.current) {
        setSearchingSeat(false);
      }
    }
  }, [slug, welcomeToken, text]);

  useEffect(() => {
    if (!hub || !isNameSearchMode || seatResult?.status === 'MATCHED' || pendingCandidate) {
      return undefined;
    }
    const trimmed = seatQuery.trim();
    if (countMeaningfulChars(trimmed) < 2) {
      searchAbortRef.current?.abort();
      setSearchingSeat(false);
      setSeatError('');
      setSeatResult(null);
      return undefined;
    }
    const timer = setTimeout(() => {
      void performSmartSearch(trimmed);
    }, 240);
    return () => clearTimeout(timer);
  }, [hub, isNameSearchMode, seatQuery, seatResult?.status, pendingCandidate, performSmartSearch]);

  async function selectCandidate(candidate, proofCode = '') {
    if (!candidate?.candidateRef) return;
    searchAbortRef.current?.abort();
    const gen = ++searchGenerationRef.current;
    setSearchingSeat(true);
    setSeatError('');
    try {
      const payload = {
        welcomeToken,
        candidateRef: candidate.candidateRef,
        ...(proofCode.trim() ? { verificationCode: proofCode.trim() } : {}),
      };
      const res = await welcomeApi.lookupPublicSeat(slug, payload);
      if (gen !== searchGenerationRef.current) return;
      if (res.status === 'VERIFICATION_REQUIRED' || res.status === 'VERIFICATION_FAILED') {
        setPendingCandidate(candidate);
        setSeatResult(res);
      } else {
        setPendingCandidate(null);
        setVerificationCode('');
        setSeatResult(res);
      }
    } catch {
      if (gen !== searchGenerationRef.current) return;
      setSeatError(
        text(
          'Could not retrieve table assignment. Please try again.',
          'មិនអាចទាញយកព័ត៌មានតុបានទេ។ សូមព្យាយាមម្ដងទៀត។'
        )
      );
    } finally {
      if (gen === searchGenerationRef.current) setSearchingSeat(false);
    }
  }

  async function runVerifiedSeatSearch(event) {
    event.preventDefault();
    if (isNameSearchMode) {
      if (pendingCandidate) {
        await selectCandidate(pendingCandidate, verificationCode);
      } else {
        await performSmartSearch(seatQuery);
      }
      return;
    }

    setSearchingSeat(true);
    setSeatError('');
    setSeatResult(null);
    try {
      const res = await welcomeApi.lookupPublicSeat(slug, {
        welcomeToken,
        query: seatQuery.trim(),
        verificationCode: verificationCode.trim(),
      });
      setSeatResult(res);
      if (res.status === 'MATCHED') setVerificationCode('');
    } catch {
      setSeatError(
        text(
          'Seat lookup is unavailable. Try again shortly or ask at the welcome desk.',
          'មិនអាចស្វែងរកតុបានទេ។ សូមព្យាយាមម្ដងទៀត ឬសួរនៅតុស្វាគមន៍។'
        )
      );
    } finally {
      setSearchingSeat(false);
    }
  }

  function resetSeatSearch() {
    searchAbortRef.current?.abort();
    searchGenerationRef.current += 1;
    setSeatQuery('');
    setVerificationCode('');
    setPendingCandidate(null);
    setSeatResult(null);
    setSeatError('');
    setSearchingSeat(false);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }

  async function handleSubmitWish(event) {
    event.preventDefault();
    if (!wishName.trim() || !wishMessage.trim() || wishSubmitting) return;
    setWishSubmitting(true);
    setWishFeedback('');
    try {
      await welcomeApi.submitPublicWish(slug, {
        welcomeToken,
        guestName: wishName.trim(),
        message: wishMessage.trim(),
      });
      setWishName('');
      setWishMessage('');
      setWishFeedback(
        text(
          'Thank you for your blessing! Your wish has been sent to the couple.',
          'សូមអរគុណសម្រាប់ពាក្យជូនពរដ៏ល្អប្រពៃ! សាររបស់អ្នកត្រូវបានផ្ញើជូនគូស្វាមីភរិយា។'
        )
      );
    } catch (err) {
      setWishFeedback(
        err.message ||
          text(
            'Could not send wish right now. Please try again.',
            'មិនអាចផ្ញើសារជូនពរបានទេនៅពេលនេះ។ សូមព្យាយាមម្ដងទៀត។'
          )
      );
    } finally {
      setWishSubmitting(false);
    }
  }

  async function handleGuestMemoryUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    const formData = new FormData();
    files.slice(0, 5).forEach((f) => formData.append('files', f));
    if (guestName.trim()) formData.append('uploaderName', guestName.trim());
    if (guestCaption.trim()) formData.append('caption', guestCaption.trim());
    setGuestUploading(true);
    setGuestUploadStatus('');
    try {
      await memoryApi.uploadPublicGuest(slug, welcomeToken, formData);
      setGuestUploadStatus(
        text(
          'Thank you! Your photo was submitted and will appear once approved by the couple.',
          'សូមអរគុណ! រូបភាពរបស់អ្នកត្រូវបានផ្ញើជូនម្ចាស់កម្មវិធីពិនិត្យអនុញ្ញាតមុនបង្ហាញ។'
        )
      );
      setGuestCaption('');
    } catch (err) {
      setGuestUploadStatus(err.message || text('Could not upload photo.', 'មិនអាចផ្ញើរូបភាពបានទេ។'));
    } finally {
      setGuestUploading(false);
    }
  }

  if (loading) {
    return (
      <main className="welcome-hub-page">
        <div className="welcome-hub-shell">
          <div className="welcome-hero-card welcome-hero-skeleton" role="status">
            <Loader2 size={24} className="welcome-spin" aria-hidden="true" />
            <p>{text('Opening Event Welcome Concierge…', 'កំពុងបើកទំព័រស្វាគមន៍កម្មវិធី…')}</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !hub) {
    return (
      <main className="welcome-hub-page">
        <div className="welcome-hub-shell">
          <section className="welcome-hero-card" role="alert">
            <h1 className="welcome-title">{text('Welcome QR Unavailable', 'QR ស្វាគមន៍មិនដំណើរការ')}</h1>
            <p className="welcome-error-copy">
              {error || text('Please ask the welcome desk hosts for an updated entrance QR.', 'សូមសាកសួរក្រុមការងារនៅតុស្វាគមន៍ដើម្បីទទួលបាន QR ថ្មី។')}
            </p>
          </section>
        </div>
      </main>
    );
  }

  const coupleNames = [hub.groomName || hub.hostName, hub.brideName || hub.partnerName].filter(Boolean).join(' & ');
  const candidates = seatResult?.status === 'CANDIDATES' ? seatResult.candidates || [] : [];

  return (
    <main className="welcome-hub-page" lang={lang}>
      <div className="welcome-hub-shell">
        <motion.header
          id="welcome-top"
          className="welcome-hero-card"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="welcome-hero-topbar">
            <span className="welcome-brand-chip">
              <Sparkles size={13} aria-hidden="true" />
              <span>{text('Digital Wedding Concierge', 'គូព្រេង · ស្វាគមន៍ភ្ញៀវកិត្តិយស')}</span>
            </span>
            <div className="welcome-lang-bar" role="group" aria-label="Language">
              <button type="button" aria-pressed={lang === 'km'} onClick={() => setLang('km')}>ខ្មែរ</button>
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            </div>
          </div>

          {hub.portraitUrl && (
            <div className="welcome-portrait-ring">
              <img src={hub.portraitUrl} alt={coupleNames || hub.title} />
            </div>
          )}

          <p className="welcome-kicker">
            {text('Welcome to Our Celebration', 'សូមស្វាគមន៍មកកាន់ពិធីមង្គលរបស់យើងខ្ញុំ')}
          </p>
          <h1 className="welcome-title">{coupleNames || hub.title}</h1>
          {coupleNames && hub.title && <p className="welcome-subtitle">{hub.title}</p>}

          <div className="welcome-meta-row">
            {hub.eventDate && (
              <span className="welcome-meta-pill">
                <CalendarDays size={15} aria-hidden="true" />
                <span>{hub.eventDate} {hub.eventTime ? `· ${String(hub.eventTime).slice(0, 5)}` : ''}</span>
              </span>
            )}
            {hub.venueName && (
              <span className="welcome-meta-pill">
                <MapPin size={15} aria-hidden="true" />
                <span>{hub.venueName}</span>
              </span>
            )}
            {mapHref && (
              <a href={mapHref} target="_blank" rel="noopener noreferrer" className="welcome-meta-link">
                <span>{text('Google Maps', 'ផែនទី Google Maps')}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </div>
        </motion.header>

        <nav className="welcome-sticky-nav" aria-label={text('Event Hub Sections', 'ផ្នែកសំខាន់ៗ')}>
          {!isSeatSearchDisabled && (
            <a href="#welcome-seats">
              <Armchair size={15} aria-hidden="true" />
              <span>{text('Find Your Table', 'ស្វែងរកតុរបស់អ្នក')}</span>
            </a>
          )}
          {hasMenu && (
            <a href="#welcome-menu">
              <UtensilsCrossed size={15} aria-hidden="true" />
              <span>{text('Menu', 'មុខម្ហូប')}</span>
            </a>
          )}
          {hasSchedule && (
            <a href="#welcome-program">
              <Clock size={15} aria-hidden="true" />
              <span>{text('Program', 'កម្មវិធី')}</span>
            </a>
          )}
          <a href="#welcome-wishes">
            <Heart size={15} aria-hidden="true" />
            <span>{text('Wishes', 'សារជូនពរ')}</span>
          </a>
          {hub.memoriesEnabled && (
            <a href="#welcome-memories">
              <Camera size={15} aria-hidden="true" />
              <span>{text('Memories', 'អនុស្សាវរីយ៍')}</span>
            </a>
          )}
        </nav>

        {/* B. Find Your Table */}
        {!isSeatSearchDisabled && (
          <section id="welcome-seats" className="welcome-section-card welcome-section-card--featured" aria-labelledby="welcome-seats-title">
            <div className="welcome-section-head">
              <span className="welcome-section-eyebrow">
                <Armchair size={15} aria-hidden="true" />
                <span>{text('Reception Seating', 'តុទទួលភ្ញៀវ')}</span>
              </span>
              <h2 id="welcome-seats-title">
                {text('Find Your Table', 'ស្វែងរកតុរបស់អ្នក')}
              </h2>
              <p>
                {isNameSearchMode
                  ? text(
                      'Start typing any part of your Khmer or English name to see matching guests and view your table immediately.',
                      'សូមវាយផ្នែកណាមួយនៃឈ្មោះរបស់លោកអ្នក ដើម្បីមើលបញ្ជីឈ្មោះ និងស្វែងរកតុអង្គុយភ្លាមៗ។'
                    )
                  : text(
                      'Enter your full invitation name and the last 4 digits of your phone number or your complete invitation code.',
                      'សូមបញ្ចូលឈ្មោះពេញក្នុងលិខិតអញ្ជើញ និងលេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ឬកូដអញ្ជើញពេញ។'
                    )}
              </p>
            </div>

            {isNameSearchMode ? (
              <div className="welcome-smart-search">
                {seatResult?.status !== 'MATCHED' && !pendingCandidate && (
                  <div className="welcome-search-box">
                    <label className="welcome-search-label" htmlFor="welcome-smart-name-input">
                      {text('Guest name', 'ឈ្មោះភ្ញៀវ')}
                    </label>
                    <div className="welcome-search-input-wrap">
                      <Search size={18} className="welcome-search-icon" aria-hidden="true" />
                      <input
                        id="welcome-smart-name-input"
                        ref={searchInputRef}
                        type="search"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={candidates.length > 0}
                        aria-controls="welcome-guest-suggestions"
                        autoComplete="name"
                        maxLength={120}
                        value={seatQuery}
                        placeholder={text('Type your name (e.g. Sokha or រ៉ា)…', 'វាយឈ្មោះរបស់អ្នក (ឧ. រ៉ា ឬ សុខ)…')}
                        onChange={(e) => {
                          setSeatQuery(e.target.value);
                          setSeatError('');
                        }}
                      />
                      {searchingSeat && (
                        <Loader2 size={17} className="welcome-search-spinner welcome-spin" aria-hidden="true" />
                      )}
                      {seatQuery && (
                        <button
                          type="button"
                          className="welcome-search-clear"
                          aria-label={text('Clear search', 'សម្អាតពាក្យស្វែងរក')}
                          onClick={resetSeatSearch}
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {seatQuery.trim() && countMeaningfulChars(seatQuery.trim()) < 2 && (
                      <p className="welcome-search-hint">
                        {text('Enter at least 2 characters to search.', 'សូមវាយយ៉ាងតិច ២ តួអក្សរដើម្បីស្វែងរក។')}
                      </p>
                    )}
                  </div>
                )}

                {seatError && (
                  <div className="welcome-seat-error" role="alert">
                    <p>{seatError}</p>
                    <button type="button" className="welcome-btn-secondary" onClick={() => void performSmartSearch(seatQuery)}>
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>{text('Try again', 'ព្យាយាមម្ដងទៀត')}</span>
                    </button>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {candidates.length > 0 && !pendingCandidate && seatResult?.status !== 'MATCHED' && (
                    <motion.ul
                      id="welcome-guest-suggestions"
                      role="listbox"
                      aria-label={text('Matching guests', 'បញ្ជីឈ្មោះភ្ញៀវដែលត្រូវគ្នា')}
                      className="welcome-suggestion-list"
                      initial={reduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -4 }}
                      transition={reduced ? { duration: 0 } : { duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    >
                      {candidates.map((cand) => (
                        <li key={cand.candidateRef} role="option" aria-selected="false">
                          <button
                            type="button"
                            className="welcome-suggestion-row"
                            disabled={searchingSeat}
                            onClick={() => void selectCandidate(cand)}
                          >
                            <span className="welcome-suggestion-avatar" aria-hidden="true">
                              <UserRound size={17} />
                            </span>
                            <span className="welcome-suggestion-info">
                              <strong>{cand.displayName}</strong>
                              {cand.hint && <span className="welcome-suggestion-hint">{cand.hint}</span>}
                            </span>
                            <span className="welcome-suggestion-action">
                              <span>{text('View table', 'មើលតុ')}</span>
                              <ChevronRight size={16} aria-hidden="true" />
                            </span>
                          </button>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>

                {seatResult?.status === 'NO_MATCH' && !searchingSeat && (
                  <div className="welcome-no-results" role="status">
                    <p>
                      {text(
                        'No matching guest name was found. Please check the spelling or ask our reception hosts.',
                        'រកមិនឃើញឈ្មោះភ្ញៀវដែលត្រូវគ្នាទេ។ សូមពិនិត្យអក្ខរាវិរុទ្ធ ឬសាកសួរក្រុមការងារនៅតុស្វាគមន៍។'
                      )}
                    </p>
                    <button type="button" className="welcome-btn-secondary" onClick={resetSeatSearch}>
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>{text('Clear & search again', 'ស្វែងរកឈ្មោះផ្សេង')}</span>
                    </button>
                  </div>
                )}

                {pendingCandidate && seatResult?.status !== 'MATCHED' && (
                  <form className="welcome-duplicate-verify" onSubmit={runVerifiedSeatSearch}>
                    <p className="welcome-verify-prompt">
                      {text(
                        `Multiple guests share the name "${pendingCandidate.displayName}". Enter the last 4 digits of your phone number to confirm your table.`,
                        `មានភ្ញៀវច្រើននាក់ឈ្មោះ "${pendingCandidate.displayName}"។ សូមបញ្ចូលលេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ដើម្បីបង្ហាញតុរបស់អ្នក។`
                      )}
                    </p>
                    {seatResult?.status === 'VERIFICATION_FAILED' && (
                      <p className="workspace-notice" role="alert">
                        {text('The last 4 digits did not match. Try again or ask at the welcome desk.', 'លេខ ៤ ខ្ទង់ចុងក្រោយមិនត្រូវគ្នាទេ។ សូមព្យាយាមម្ដងទៀត។')}
                      </p>
                    )}
                    <div className="welcome-verify-row">
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        required
                        maxLength={40}
                        placeholder={text('Last 4 phone digits', 'លេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ')}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                      />
                      <button type="submit" className="welcome-btn-primary" disabled={searchingSeat}>
                        {text('Confirm', 'ផ្ទៀងផ្ទាត់')}
                      </button>
                      <button type="button" className="welcome-btn-secondary" onClick={resetSeatSearch}>
                        {text('Back', 'ត្រឡប់ក្រោយ')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <form className="seat-search-form" onSubmit={runVerifiedSeatSearch}>
                <label>
                  <span>{text('Full guest name', 'ឈ្មោះពេញរបស់ភ្ញៀវ')}</span>
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={255}
                    disabled={searchingSeat}
                    value={seatQuery}
                    onChange={(event) => {
                      setSeatQuery(event.target.value);
                      setSeatResult(null);
                    }}
                  />
                </label>
                <label>
                  <span>{text('Phone last 4 digits or invitation code', 'លេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ឬកូដអញ្ជើញ')}</span>
                  <input
                    type="password"
                    autoComplete="off"
                    required
                    maxLength={120}
                    disabled={searchingSeat}
                    value={verificationCode}
                    onChange={(event) => {
                      setVerificationCode(event.target.value);
                      setSeatResult(null);
                    }}
                  />
                </label>
                <button type="submit" className="welcome-btn-primary" disabled={searchingSeat}>
                  <Search size={16} aria-hidden="true" />
                  <span>{searchingSeat ? text('Searching…', 'កំពុងស្វែងរក…') : text('Find Table', 'ស្វែងរកតុ')}</span>
                </button>
              </form>
            )}

            {!isNameSearchMode && seatError && <p className="workspace-notice" role="alert">{seatError}</p>}

            {!isNameSearchMode && seatResult && seatResult.status !== 'MATCHED' && (
              <p role="status" className="welcome-seat-feedback">
                {text(
                  'We could not verify these details. Check your name and try your complete invitation code or ask at the welcome desk.',
                  'មិនអាចផ្ទៀងផ្ទាត់ព័ត៌មាននេះបានទេ។ សូមពិនិត្យឈ្មោះ រួចប្រើកូដអញ្ជើញពេញ ឬសាកសួរនៅតុស្វាគមន៍។'
                )}
              </p>
            )}

            {seatResult?.status === 'MATCHED' && seatResult.match && (
              <motion.div
                className="welcome-match-container"
                initial={reduced ? false : { opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="seat-match-banner" role="status">
                  <div className="seat-match-greeting">
                    <CheckCircle2 size={18} aria-hidden="true" />
                    <span>
                      {text('Welcome,', 'សូមស្វាគមន៍')} <strong>{seatResult.match.guestDisplayName}</strong>
                    </span>
                  </div>

                  {seatResult.match.assigned ? (
                    <>
                      <div className="seat-match-table-pill">
                        <Armchair size={19} aria-hidden="true" />
                        <span>
                          {seatResult.match.tableLabel || seatResult.match.tableName}
                          {seatResult.match.seatLabel ? ` · ${seatResult.match.seatLabel}` : ''}
                        </span>
                      </div>
                      <div className="seat-match-meta">
                        {seatResult.match.seatLabel && (
                          <span>{text(`Seat: ${seatResult.match.seatLabel}`, `កៅអីលេខ៖ ${seatResult.match.seatLabel}`)}</span>
                        )}
                        {seatResult.match.seatCount && (
                          <span>{text(`${seatResult.match.seatCount} guests`, `ចំនួន ${seatResult.match.seatCount} នាក់`)}</span>
                        )}
                        {(en ? seatResult.match.directionEn : seatResult.match.directionKm) && (
                          <span>{en ? seatResult.match.directionEn : seatResult.match.directionKm}</span>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="seat-match-unassigned">
                      {text(
                        'Your table has not been assigned yet. Please contact the event organizer.',
                        'មិនទាន់មានការរៀបចំតុសម្រាប់អ្នកនៅឡើយទេ។ សូមទាក់ទងអ្នករៀបចំកម្មវិធី។'
                      )}
                    </p>
                  )}

                  <div className="seat-match-actions">
                    <button type="button" className="welcome-btn-match-ghost" onClick={resetSeatSearch}>
                      <RotateCcw size={15} aria-hidden="true" />
                      <span>{text('Search again', 'ស្វែងរកម្តងទៀត')}</span>
                    </button>
                    <a href="#welcome-top" className="welcome-btn-match-ghost">
                      <ArrowUp size={15} aria-hidden="true" />
                      <span>{text('Return to welcome', 'ត្រឡប់ទៅផ្ទាំងស្វាគមន៍')}</span>
                    </a>
                  </div>
                </div>

                {seatResult.match.assigned && seatResult.floorPlan?.tables?.length > 0 && (
                  <FloorPlanHighlight
                    floorPlan={seatResult.floorPlan}
                    matchedTableId={seatResult.match.tableId}
                    english={en}
                  />
                )}
              </motion.div>
            )}
          </section>
        )}

        {/* C. Event Menu (synchronized with Invitation Studio) */}
        {hasMenu && (
          <section id="welcome-menu" className="welcome-section-card welcome-menu-card" aria-label={text('Event Menu', 'មុខម្ហូប')}>
            <InvitationMenuSection content={{ ...parsedContent, languageMode: en ? 'EN' : 'KH' }} english={en} variant="editorial" />
          </section>
        )}

        {/* D. Event Program */}
        {hasSchedule && (
          <section id="welcome-program" className="welcome-section-card" aria-labelledby="welcome-program-title">
            <div className="welcome-section-head">
              <span className="welcome-section-eyebrow">
                <Clock size={15} aria-hidden="true" />
                <span>{text('Timeline', 'កាលវិភាគ')}</span>
              </span>
              <h2 id="welcome-program-title">
                {text('Event Program', 'កម្មវិធី')}
              </h2>
            </div>
            <ProgramTimeline content={{ ...parsedContent, eventDate: hub.eventDate, languageMode: en ? 'EN' : 'KH' }} english={en} naturalTime />
          </section>
        )}

        {/* E. Wishes */}
        <section id="welcome-wishes" className="welcome-section-card" aria-labelledby="welcome-wishes-title">
          <div className="welcome-section-head">
            <span className="welcome-section-eyebrow">
              <Heart size={15} aria-hidden="true" />
              <span>{text('Guest Blessings', 'ពាក្យជូនពរ')}</span>
            </span>
            <h2 id="welcome-wishes-title">{text('Wedding Wishes', 'សារជូនពរ')}</h2>
            <p>
              {text(
                'Leave a warm blessing for the couple or read approved messages from family and friends.',
                'ផ្ញើពាក្យជូនពរដ៏កក់ក្ដៅជូនគូស្វាមីភរិយា ឬអានសារជូនពរពីភ្ញៀវកិត្តិយស។'
              )}
            </p>
          </div>

          <form className="welcome-wish-form" onSubmit={handleSubmitWish}>
            <div className="welcome-wish-inputs">
              <input
                type="text"
                required
                maxLength={120}
                value={wishName}
                placeholder={text('Your name', 'ឈ្មោះរបស់អ្នក')}
                onChange={(e) => setWishName(e.target.value)}
              />
              <textarea
                rows={2}
                required
                maxLength={600}
                value={wishMessage}
                placeholder={text('Write your blessing message…', 'សរសេរពាក្យជូនពររបស់អ្នក…')}
                onChange={(e) => setWishMessage(e.target.value)}
              />
            </div>
            <div className="welcome-wish-actions">
              <button type="submit" className="welcome-btn-primary" disabled={wishSubmitting}>
                <Send size={15} aria-hidden="true" />
                <span>{wishSubmitting ? text('Sending…', 'កំពុងផ្ញើ…') : text('Send Wish', 'ផ្ញើសារជូនពរ')}</span>
              </button>
              {wishFeedback && <p className="welcome-wish-feedback" role="status">{wishFeedback}</p>}
            </div>
          </form>

          {!wishesLoading && wishes.length > 0 && (
            <ul className="welcome-wishes-grid">
              {wishes.map((w, idx) => (
                <li key={`${w.guestName}-${idx}`} className="welcome-wish-card">
                  <p className="welcome-wish-message">“{w.message}”</p>
                  <span className="welcome-wish-author">— {w.guestName}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* F. Approved Memories Gallery */}
        {hub.memoriesEnabled && (
          <section id="welcome-memories" className="welcome-section-card" aria-labelledby="welcome-memories-title">
            <div className="welcome-section-head">
              <span className="welcome-section-eyebrow">
                <Camera size={15} aria-hidden="true" />
                <span>{text('Photo Moments', 'កម្រងរូបភាព')}</span>
              </span>
              <h2 id="welcome-memories-title">
                {text('Memories Gallery', 'អនុស្សាវរីយ៍')}
              </h2>
              <p>
                {text(
                  'Curated photos from the ceremony & celebration.',
                  'រូបភាពអនុស្សាវរីយ៍ដែលត្រូវបានជ្រើសរើស និងអនុញ្ញាតដោយម្ចាស់កម្មវិធី។'
                )}
              </p>
            </div>

            {hub.guestUploadsEnabled && (
              <div className="welcome-upload-box">
                <strong>{text('Share your celebration moments (host-approved)', 'ចែករំលែករូបភាពអនុស្សាវរីយ៍ (ម្ចាស់កម្មវិធីពិនិត្យអនុញ្ញាត)')}</strong>
                <div className="welcome-upload-row">
                  <input
                    type="text"
                    placeholder={text('Your name (optional)', 'ឈ្មោះរបស់អ្នក (ជាជម្រើស)')}
                    value={guestName}
                    maxLength={80}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder={text('Short caption (optional)', 'ពាក្យជូនពរខ្លីៗ (ជាជម្រើស)')}
                    value={guestCaption}
                    maxLength={200}
                    onChange={(e) => setGuestCaption(e.target.value)}
                  />
                  <label className="welcome-btn-primary welcome-upload-trigger">
                    <Upload size={16} aria-hidden="true" />
                    <span>{guestUploading ? text('Uploading…', 'កំពុងបង្ហោះ…') : text('Choose Photos', 'ជ្រើសរើសរូប')}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={guestUploading}
                      style={{ display: 'none' }}
                      onChange={handleGuestMemoryUpload}
                    />
                  </label>
                </div>
                {guestUploadStatus && <p role="status" className="welcome-upload-status">{guestUploadStatus}</p>}
              </div>
            )}

            {memoriesLoading && <p role="status">{text('Loading memories…', 'កំពុងទាញយករូបភាព…')}</p>}
            {memoriesError && <p role="alert">{text('Could not load photos. Try again shortly.', 'មិនអាចទាញយករូបភាពបានទេ។ សូមព្យាយាមម្ដងទៀត។')}</p>}
            {!memoriesLoading && !memoriesError && memories.length === 0 && (
              <p className="welcome-empty-muted">
                {text('Event photos will appear here soon.', 'រូបភាពអនុស្សាវរីយ៍នឹងបង្ហាញនៅទីនេះក្នុងពេលឆាប់ៗ។')}
              </p>
            )}
            {memories.length > 0 && (
              <div className="welcome-memories-grid">
                {memories.map((item) => {
                  const src = memoryApi.publicContentUrl(slug, item.id, welcomeToken);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="welcome-memory-tile"
                      onClick={() => setLightboxMemory({ ...item, src })}
                      aria-label={item.caption || text('View wedding memory', 'មើលរូបភាពអនុស្សាវរីយ៍')}
                    >
                      <img src={src} alt={item.caption || ''} loading="lazy" />
                    </button>
                  );
                })}
              </div>
            )}
            {(nextMemoriesPage !== null || memoriesError) && (
              <div>
                <button
                  type="button"
                  className="welcome-btn-secondary"
                  disabled={memoriesLoading}
                  onClick={() => loadMemories(nextMemoriesPage ?? 0)}
                >
                  {memoriesError ? text('Try again', 'ព្យាយាមម្ដងទៀត') : text('More photos', 'រូបភាពបន្ថែម')}
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {lightboxMemory && (
        <Modal
          isOpen
          onClose={() => setLightboxMemory(null)}
          title={lightboxMemory.caption || lightboxMemory.uploaderName || text('Wedding Memory', 'រូបភាពអនុស្សាវរីយ៍')}
          size="lg"
        >
          <div className="welcome-lightbox-body">
            <img src={lightboxMemory.src} alt={lightboxMemory.caption || ''} />
            {lightboxMemory.caption && <p>{lightboxMemory.caption}</p>}
            <button type="button" className="welcome-btn-secondary" onClick={() => setLightboxMemory(null)}>
              <X size={16} aria-hidden="true" />
              <span>{text('Close', 'បិទ')}</span>
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
