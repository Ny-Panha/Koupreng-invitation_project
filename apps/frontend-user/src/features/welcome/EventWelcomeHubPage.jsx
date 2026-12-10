import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Armchair,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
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

function FloorPlanHighlight({ floorPlan, matchedTableId, english }) {
  const tables = floorPlan?.tables || [];
  if (!tables.length) return null;

  return (
    <div className="welcome-floorplan-svg-wrap" role="region" aria-label={english ? 'Reception floor plan' : 'ប្លង់តុភ្ញៀវ'}>
      <svg viewBox="0 0 800 500" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <rect x="0" y="0" width="800" height="500" rx="18" fill="#fdfaf0" />
        <rect x="18" y="18" width="764" height="464" rx="14" fill="none" stroke="#d8c398" strokeWidth="1.5" />
        {/* Stage focal marker at top center */}
        <rect x="275" y="28" width="250" height="36" rx="10" fill="#17372d" />
        <text x="400" y="51" textAnchor="middle" fill="#fff7e8" fontSize="13" fontWeight="700">
          {english ? 'Main Stage / ឆាកប្រារព្ធពិធី' : 'ឆាកប្រារព្ធពិធី · Stage'}
        </text>

        {tables.map((t) => {
          const isMatch = matchedTableId != null && Number(t.tableId) === Number(matchedTableId);
          const cx = Math.max(55, Math.min(745, Number(t.x || 50) * 7.2 + 40));
          const cy = Math.max(92, Math.min(450, Number(t.y || 50) * 3.7 + 85));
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

        {/* Entrance label bottom */}
        <rect x="315" y="454" width="170" height="24" rx="8" fill="#e9dec7" />
        <text x="400" y="470" textAnchor="middle" fill="#4f3e21" fontSize="11.5" fontWeight="700">
          {english ? 'Welcome Entrance / ច្រកចូល' : 'ច្រកចូលស្វាគមន៍'}
        </text>
      </svg>
    </div>
  );
}

export default function EventWelcomeHubPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const welcomeToken = searchParams.get('w') || '';

  const [hub, setHub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lang, setLang] = useState('km');

  // Seat finder state
  const [seatQuery, setSeatQuery] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [seatResult, setSeatResult] = useState(null);
  const [seatError, setSeatError] = useState('');
  const [searchingSeat, setSearchingSeat] = useState(false);

  // Memories gallery state
  const [memories, setMemories] = useState([]);
  const [memoriesLoading, setMemoriesLoading] = useState(false);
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
    return () => { active = false; };
  }, [slug, welcomeToken]);

  const loadMemories = useCallback(async () => {
    if (!slug || !welcomeToken || !hub?.memoriesEnabled) return;
    setMemoriesLoading(true);
    try {
      const res = await memoryApi.listPublic(slug, welcomeToken, 0, 48);
      setMemories(res?.items || []);
    } catch {
      setMemories([]);
    } finally {
      setMemoriesLoading(false);
    }
  }, [slug, welcomeToken, hub?.memoriesEnabled]);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  const parsedContent = useMemo(() => {
    if (!hub || !hub.contentJson) return {};
    return safeJson(hub.contentJson) || {};
  }, [hub]);

  const menuState = useMemo(() => normalizeEventMenu(parsedContent.eventMenuV1), [parsedContent]);
  const hasMenu = menuState.enabled && menuState.items.some((item) => item.enabled !== false);
  const mapHref = safeDirections(hub?.googleMapUrl || parsedContent?.googleMapUrl);

  async function runSeatSearch(e, candidateOverride = null) {
    e?.preventDefault?.();
    if (!seatQuery.trim() || seatQuery.trim().length < 2) {
      setSeatError(text('Enter at least 2 characters of your name.', 'សូមវាយបញ្ចូលឈ្មោះយ៉ាងតិច ២ តួអក្សរ។'));
      return;
    }
    setSearchingSeat(true);
    setSeatError('');
    try {
      const res = await welcomeApi.lookupPublicSeat(slug, {
        welcomeToken,
        query: seatQuery.trim(),
        candidateId: candidateOverride ?? selectedCandidateId ?? undefined,
        verificationCode: verificationCode.trim() || undefined,
      });
      setSeatResult(res);
    } catch (err) {
      setSeatError(err.message || text('Lookup could not be completed.', 'មិនអាចស្វែងរកបានទេ។ សូមព្យាយាមម្ដងទៀត។'));
    } finally {
      setSearchingSeat(false);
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
          <div className="welcome-hero-card" role="status">
            <p>{text('Opening Event Welcome Hub…', 'កំពុងបើកទំព័រស្វាគមន៍កម្មវិធី…')}</p>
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
            <p>{error || text('Please ask the welcome desk hosts for an updated entrance QR.', 'សូមសាកសួរក្រុមការងារនៅតុស្វាគមន៍ដើម្បីទទួលបាន QR ថ្មី។')}</p>
          </section>
        </div>
      </main>
    );
  }

  const coupleNames = [hub.groomName || hub.hostName, hub.brideName || hub.partnerName].filter(Boolean).join(' & ');

  return (
    <main className="welcome-hub-page" lang={lang}>
      <div className="welcome-hub-shell">
        <header className="welcome-hero-card">
          <div className="welcome-lang-bar" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === 'km'} onClick={() => setLang('km')}>ខ្មែរ</button>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
          </div>

          {hub.portraitUrl && (
            <div className="welcome-portrait-ring">
              <img src={hub.portraitUrl} alt={coupleNames || hub.title} />
            </div>
          )}

          <p className="welcome-kicker">
            <Sparkles size={13} style={{ verticalAlign: '-2px', marginInlineEnd: 6 }} aria-hidden="true" />
            {text('Welcome to Our Celebration', 'សូមស្វាគមន៍មកកាន់ពិធីមង្គលរបស់យើងខ្ញុំ')}
          </p>
          <h1 className="welcome-title">{coupleNames || hub.title}</h1>
          {coupleNames && hub.title && <p style={{ margin: 0, color: '#5c635f' }}>{hub.title}</p>}

          <div className="welcome-meta-row">
            {hub.eventDate && (
              <span>
                <CalendarDays size={15} style={{ verticalAlign: '-2px', marginInlineEnd: 5 }} aria-hidden="true" />
                {hub.eventDate} {hub.eventTime ? `· ${String(hub.eventTime).slice(0, 5)}` : ''}
              </span>
            )}
            {hub.venueName && (
              <span>
                <MapPin size={15} style={{ verticalAlign: '-2px', marginInlineEnd: 5 }} aria-hidden="true" />
                {hub.venueName}
              </span>
            )}
            {mapHref && (
              <a href={mapHref} target="_blank" rel="noopener noreferrer" style={{ color: '#8c6626', fontWeight: 700 }}>
                {text('Google Maps', 'ផែនទី Google Maps')} <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </div>
        </header>

        <nav className="welcome-sticky-nav" aria-label={text('Event Hub Sections', 'ផ្នែកសំខាន់ៗ')}>
          <a href="#welcome-seats"><Armchair size={15} aria-hidden="true" />{text('Find My Seat', 'ស្វែងរកតុអង្គុយ')}</a>
          <a href="#welcome-program"><Clock size={15} aria-hidden="true" />{text('Program', 'កម្មវិធីពិធី')}</a>
          {hasMenu && <a href="#welcome-menu"><UtensilsCrossed size={15} aria-hidden="true" />{text('Menu', 'មុខម្ហូប')}</a>}
          {hub.memoriesEnabled && <a href="#welcome-memories"><Camera size={15} aria-hidden="true" />{text('Memories', 'វិចិត្រសាល')}</a>}
        </nav>

        {/* 1. Privacy-Safe Seat Finder */}
        <section id="welcome-seats" className="welcome-section-card" aria-labelledby="welcome-seats-title">
          <div className="welcome-section-head">
            <h2 id="welcome-seats-title">
              <Armchair size={20} aria-hidden="true" />
              <span>{text('Find Your Table & Seat', 'ស្វែងរកតុ និងកៅអីរបស់លោកអ្នក')}</span>
            </h2>
            <p>
              {hub.seatLookupMode === 'NAME_ONLY'
                ? text('Enter your name to locate your assigned table.', 'សូមវាយបញ្ចូលឈ្មោះរបស់លោកអ្នក ដើម្បីស្វែងរកលេខតុ។')
                : text(
                    'Enter your name (and last 4 digits of your phone or invite code if prompted) to view your personal table safely.',
                    'សូមវាយឈ្មោះរបស់លោកអ្នក (និងលេខទូរស័ព្ទ ៤ ខ្ទង់ចុង ឬកូដអញ្ជើញ) ដើម្បីបង្ហាញតុអង្គុយផ្ទាល់ខ្លួនដោយសុវត្ថិភាព។'
                  )}
            </p>
          </div>

          <form className="seat-search-form" onSubmit={(e) => runSeatSearch(e)}>
            <input
              type="text"
              value={seatQuery}
              onChange={(e) => {
                setSeatQuery(e.target.value);
                setSelectedCandidateId(null);
              }}
              placeholder={text('Your full or partial name…', 'វាយឈ្មោះភ្ញៀវ (ឧ. សុខា)…')}
              aria-label={text('Guest name search', 'ស្វែងរកឈ្មោះភ្ញៀវ')}
            />
            {selectedCandidateId && (
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder={text('Last 4 digits of phone / code', 'លេខទូរស័ព្ទ ៤ ខ្ទង់ចុង')}
                aria-label={text('Verification code or phone digits', 'លេខផ្ទៀងផ្ទាត់')}
              />
            )}
            <button type="submit" className="welcome-btn-primary" disabled={searchingSeat}>
              <Search size={16} aria-hidden="true" />
              <span>{searchingSeat ? text('Searching…', 'កំពុងស្វែងរក…') : text('Find Table', 'ស្វែងរកតុ')}</span>
            </button>
          </form>

          {seatError && <p className="workspace-notice" role="alert">{seatError}</p>}

          {seatResult?.status === 'NOT_FOUND' && (
            <p role="status" style={{ margin: 0, color: '#6c5a37' }}>
              {text('No matching guest name was found. Please check spelling or ask the welcome desk.', 'រកមិនឃើញឈ្មោះភ្ញៀវនេះទេ។ សូមពិនិត្យអក្ខរាវិរុទ្ធ ឬសាកសួរតុស្វាគមន៍។')}
            </p>
          )}

          {(seatResult?.status === 'VERIFICATION_REQUIRED' || seatResult?.status === 'AMBIGUOUS_CANDIDATES') &&
            seatResult.candidates?.length > 0 && (
              <div className="seat-candidate-list">
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>
                  {text('Select your name below to verify:', 'សូមជ្រើសឈ្មោះរបស់លោកអ្នកដើម្បីបញ្ជាក់៖')}
                </p>
                {seatResult.candidates.map((cand) => (
                  <button
                    key={cand.candidateId}
                    type="button"
                    className={`seat-candidate-btn ${selectedCandidateId === cand.candidateId ? 'is-selected' : ''}`}
                    onClick={() => {
                      setSelectedCandidateId(cand.candidateId);
                      if (hub.seatLookupMode === 'NAME_ONLY') {
                        void runSeatSearch(null, cand.candidateId);
                      }
                    }}
                  >
                    <span>{cand.displayName}</span>
                    {cand.hint && <span style={{ fontSize: 12.5, opacity: 0.78 }}>{cand.hint}</span>}
                  </button>
                ))}
                {hub.seatLookupMode !== 'NAME_ONLY' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder={text('Enter phone last 4 digits or invite code', 'បញ្ចូលលេខទូរស័ព្ទ ៤ ខ្ទង់ចុង')}
                      style={{ flex: '1 1 200px', minHeight: 44, padding: '8px 12px', borderRadius: 10, border: '1px solid #d5cab5' }}
                    />
                    <button
                      type="button"
                      className="welcome-btn-primary"
                      disabled={searchingSeat || !verificationCode.trim()}
                      onClick={(e) => runSeatSearch(e, selectedCandidateId)}
                    >
                      <ShieldCheck size={15} aria-hidden="true" />
                      <span>{text('Verify & Reveal Seat', 'ផ្ទៀងផ្ទាត់ & មើលតុ')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

          {seatResult?.status === 'MATCHED' && seatResult.match && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="seat-match-banner" role="status">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, opacity: 0.9 }}>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{text('Welcome,', 'សូមស្វាគមន៍')} <strong>{seatResult.match.guestDisplayName}</strong></span>
                </div>
                {seatResult.match.assigned ? (
                  <>
                    <div className="seat-match-table-pill">
                      <Armchair size={18} aria-hidden="true" />
                      <span>
                        {seatResult.match.tableLabel || seatResult.match.tableName}
                        {seatResult.match.seatLabel ? ` · ${seatResult.match.seatLabel}` : ''}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13.5 }}>
                      {en ? seatResult.match.directionEn : seatResult.match.directionKm}
                      {seatResult.match.seatCount ? ` (${seatResult.match.seatCount} ${text('guests', 'នាក់')})` : ''}
                    </p>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: 14 }}>
                    {en ? seatResult.match.directionEn : seatResult.match.directionKm}
                  </p>
                )}
              </div>

              {seatResult.match.assigned && seatResult.floorPlan?.tables?.length > 0 && (
                <FloorPlanHighlight
                  floorPlan={seatResult.floorPlan}
                  matchedTableId={seatResult.match.tableId}
                  english={en}
                />
              )}
            </div>
          )}
        </section>

        {/* 2. Wedding Program */}
        <section id="welcome-program" className="welcome-section-card" aria-labelledby="welcome-program-title">
          <div className="welcome-section-head">
            <h2 id="welcome-program-title">
              <Clock size={20} aria-hidden="true" />
              <span>{text('Ceremony Schedule', 'កម្មវិធីពិធីមង្គលការ')}</span>
            </h2>
          </div>
          <ProgramTimeline content={{ ...parsedContent, eventDate: hub.eventDate, languageMode: en ? 'EN' : 'KH' }} english={en} naturalTime />
        </section>

        {/* 3. Food & Drink Menu */}
        {hasMenu && (
          <div id="welcome-menu">
            <InvitationMenuSection content={{ ...parsedContent, languageMode: en ? 'EN' : 'KH' }} english={en} />
          </div>
        )}

        {/* 4. Approved Memories Gallery */}
        {hub.memoriesEnabled && (
          <section id="welcome-memories" className="welcome-section-card" aria-labelledby="welcome-memories-title">
            <div className="welcome-section-head">
              <h2 id="welcome-memories-title">
                <Camera size={20} aria-hidden="true" />
                <span>{text('Wedding Memories Gallery', 'វិចិត្រសាលអនុស្សាវរីយ៍')}</span>
              </h2>
              <p>
                {text(
                  'Curated photos from the ceremony & celebration.',
                  'រូបភាពអនុស្សាវរីយ៍ដែលត្រូវបានជ្រើសរើស និងអនុញ្ញាតដោយម្ចាស់កម្មវិធី។'
                )}
              </p>
            </div>

            {hub.guestUploadsEnabled && (
              <div style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 14, background: '#f7f2e4', border: '1px dashed #c8b791' }}>
                <strong>{text('Share your celebration moments (host-approved)', 'ចែករំលែករូបភាពអនុស្សាវរីយ៍ (ម្ចាស់កម្មវិធីពិនិត្យអនុញ្ញាត)')}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <input
                    type="text"
                    placeholder={text('Your name (optional)', 'ឈ្មោះរបស់អ្នក (ជាជម្រើស)')}
                    value={guestName}
                    maxLength={80}
                    onChange={(e) => setGuestName(e.target.value)}
                    style={{ flex: '1 1 160px', minHeight: 42, padding: '6px 12px', borderRadius: 10, border: '1px solid #d5cab5' }}
                  />
                  <input
                    type="text"
                    placeholder={text('Short caption (optional)', 'ពាក្យជូនពរខ្លីៗ (ជាជម្រើស)')}
                    value={guestCaption}
                    maxLength={200}
                    onChange={(e) => setGuestCaption(e.target.value)}
                    style={{ flex: '2 1 200px', minHeight: 42, padding: '6px 12px', borderRadius: 10, border: '1px solid #d5cab5' }}
                  />
                  <label className="welcome-btn-primary" style={{ cursor: 'pointer' }}>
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
                {guestUploadStatus && <p role="status" style={{ margin: 0, fontSize: 13 }}>{guestUploadStatus}</p>}
              </div>
            )}

            {memoriesLoading ? (
              <p>{text('Loading memories…', 'កំពុងទាញយករូបភាព…')}</p>
            ) : memories.length === 0 ? (
              <p style={{ margin: 0, color: '#6b675c' }}>
                {text('Event photos will appear here soon.', 'រូបភាពអនុស្សាវរីយ៍នឹងបង្ហាញនៅទីនេះក្នុងពេលឆាប់ៗ។')}
              </p>
            ) : (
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
          <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
            <img
              src={lightboxMemory.src}
              alt={lightboxMemory.caption || ''}
              style={{ maxWidth: '100%', maxHeight: '72vh', borderRadius: 12, objectFit: 'contain' }}
            />
            {lightboxMemory.caption && <p style={{ margin: 0 }}>{lightboxMemory.caption}</p>}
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
