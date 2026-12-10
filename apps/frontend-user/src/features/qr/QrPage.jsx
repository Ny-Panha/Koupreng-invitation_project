import { LoadingRegion } from '@/shared/ui/LoadingState';
import AccessFailureState from '@/shared/access/AccessFailureState';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQrCode } from './hooks/useQrCode';
import { QrPreview } from './components/QrPreview';
import { QrDownloadButton } from './components/QrDownloadButton';
import { SkeletonCard } from '@/shared/ui';
import { useLanguageStore } from '@/stores/useLanguageStore';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { useEventWorkspace } from '@/features/events/workspace/EventContext';
import { guestService } from '@/features/guests/api/guestApi';
import { welcomeApi } from './api/welcomeApi';
import { feedback } from '@/shared/feedback/feedback';
import { toast } from '@/shared/ui/toast';
import MemoriesManager from '@/features/memories/MemoriesManager';
import './QrPage.css';

const TicketModal = lazy(() => import('@/features/tickets/TicketModal'));

export default function QrPage({ invitationId: propInvitationId, guestId: propGuestId }) {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const invitationId = propInvitationId || params.eventId || params.invitationId || params.id;
  const routeGuestId = propGuestId || params.guestId || searchParams.get('guestId');
  const en = useLanguageStore((s) => s.lang) === 'en';
  const text = useCallback((english, khmer) => (en ? english : khmer), [en]);
  const workspace = useEventWorkspace();

  const initialTab = routeGuestId
    ? 'guest'
    : ['public', 'guest', 'welcome'].includes(searchParams.get('purpose'))
      ? searchParams.get('purpose')
      : 'public';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Guest-specific QR state
  const [guests, setGuests] = useState([]);
  const [selectedGuestId, setSelectedGuestId] = useState(routeGuestId || '');
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const effectiveGuestId = activeTab === 'guest' ? selectedGuestId || null : routeGuestId || null;
  const { qrData, loading, downloading, error, failure, loadQr, downloadPng } = useQrCode(
    invitationId,
    effectiveGuestId
  );

  // Event Welcome / Entrance QR state
  const [welcomeQr, setWelcomeQr] = useState(null);
  const [welcomeLoading, setWelcomeLoading] = useState(false);
  const [welcomeError, setWelcomeError] = useState('');
  const [savingWelcome, setSavingWelcome] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState('');

  useEffect(() => {
    if (!invitationId) return undefined;
    let active = true;
    guestService
      .listByInvitation(invitationId)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.items || res?.content || [];
        setGuests(list);
        if (!routeGuestId && list.length > 0) {
          setSelectedGuestId((prev) => prev || String(list[0].id));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [invitationId, routeGuestId]);

  const loadWelcomeQr = useCallback(async () => {
    if (!invitationId) return;
    setWelcomeLoading(true);
    setWelcomeError('');
    try {
      const res = await welcomeApi.getWelcomeQr(invitationId);
      setWelcomeQr(res);
    } catch (err) {
      setWelcomeError(err.message || text('Could not load Event Welcome QR.', 'មិនអាចទាញយក Welcome QR បានទេ។'));
    } finally {
      setWelcomeLoading(false);
    }
  }, [invitationId, text]);

  useEffect(() => {
    if (activeTab === 'welcome' && !welcomeQr && !welcomeLoading) {
      void loadWelcomeQr();
    }
  }, [activeTab, welcomeQr, welcomeLoading, loadWelcomeQr]);

  const handleCopyLink = async (url, label = 'default') => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(label);
      toast.success(text('Link copied successfully', 'បានចម្លងតំណភ្ជាប់ជោគជ័យ'));
      setTimeout(() => setCopiedUrl(''), 2000);
    } catch {
      toast.error(text('Could not copy link', 'មិនអាចចម្លងតំណភ្ជាប់បានទេ'));
    }
  };

  async function handleRegenerateWelcome() {
    const ok = await feedback.confirm?.({
      message: text(
        'Generate a new Event Welcome QR token? Printed entrance boards using the old QR will stop working immediately.',
        'បង្កើតលេខកូដ Event Welcome QR ថ្មី? បដាស្វាគមន៍ដែលបានបោះពុម្ពជាមួយ QR ចាស់នឹងឈប់ដំណើរការភ្លាមៗ។'
      ),
      destructive: true,
    });
    if (ok === false) return;
    setSavingWelcome(true);
    setWelcomeError('');
    try {
      const next = await welcomeApi.regenerateWelcomeQr(invitationId);
      setWelcomeQr(next);
      toast.success(text('New Event Welcome QR issued.', 'បានបង្កើត Event Welcome QR ថ្មីរួចរាល់។'));
    } catch (err) {
      setWelcomeError(err.message);
    } finally {
      setSavingWelcome(false);
    }
  }

  async function patchWelcomeSettings(patch) {
    if (!welcomeQr || savingWelcome) return;
    setSavingWelcome(true);
    setWelcomeError('');
    try {
      const next = await welcomeApi.updateWelcomeSettings(invitationId, {
        seatLookupMode: patch.seatLookupMode ?? welcomeQr.seatLookupMode,
        memoriesEnabled: patch.memoriesEnabled ?? welcomeQr.memoriesEnabled,
        guestUploadsEnabled: patch.guestUploadsEnabled ?? welcomeQr.guestUploadsEnabled,
        autoApprovePhotographer: patch.autoApprovePhotographer ?? welcomeQr.autoApprovePhotographer,
        active: patch.active ?? welcomeQr.status === 'ACTIVE',
      });
      setWelcomeQr(next);
      toast.success(text('Welcome hub settings updated.', 'បានរក្សាទុកការកំណត់ Welcome Hub។'));
    } catch (err) {
      setWelcomeError(err.message);
    } finally {
      setSavingWelcome(false);
    }
  }

  function downloadWelcomePng() {
    if (!welcomeQr?.qrCodeDataUri) return;
    const anchor = document.createElement('a');
    anchor.href = welcomeQr.qrCodeDataUri;
    anchor.download = `qr-welcome-${welcomeQr.slug || invitationId}.png`;
    anchor.click();
  }

  const eventTitle = qrData?.title || workspace?.event?.title;

  return (
    <main className="dash-main qr-page workspace-page">
      <header className="dash-page-header qr-header">
        <div>
          <span className="dash-kicker">
            <QrCode size={14} className="inline mr-1" aria-hidden="true" />
            {text('QR Code Management', 'គ្រប់គ្រងកូដ QR')}
          </span>
          <h1>
            {activeTab === 'welcome'
              ? text('Event Welcome & Entrance QR', 'QR ស្វាគមន៍ភ្ញៀវនៅច្រកចូល')
              : activeTab === 'guest'
                ? text('Guest-Specific Ticket QR', 'QR កាតអញ្ជើញភ្ញៀវផ្ទាល់ខ្លួន')
                : text('Public Invitation QR Code', 'QR សំបុត្រអញ្ជើញសាធារណៈ')}
          </h1>
        </div>
      </header>

      {!routeGuestId && (
        <div className="qr-tabs" role="tablist" aria-label={text('QR Code Purposes', 'ប្រភេទកូដ QR')}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'public'}
            className={`qr-tab-btn ${activeTab === 'public' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('public')}
          >
            <QrCode size={16} aria-hidden="true" />
            <span>{text('1. Public Invitation QR', '១. QR ធៀបសាធារណៈ')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'guest'}
            className={`qr-tab-btn ${activeTab === 'guest' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('guest')}
          >
            <UserCheck size={16} aria-hidden="true" />
            <span>{text('2. Guest Ticket & Check-in QR', '២. QR កាតភ្ញៀវផ្ទាល់ខ្លួន')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'welcome'}
            className={`qr-tab-btn ${activeTab === 'welcome' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('welcome')}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>{text('3. Event Welcome QR & Memories', '៣. QR ស្វាគមន៍ច្រកចូល & រូបភាព')}</span>
          </button>
        </div>
      )}

      {activeTab === 'welcome' ? (
        <div className="qr-welcome-stack">
          {welcomeError && <p className="workspace-notice" role="alert">{welcomeError}</p>}
          {welcomeLoading ? (
            <div className="qr-skeleton-wrapper">
              <LoadingRegion><SkeletonCard height="360px" /></LoadingRegion>
            </div>
          ) : welcomeQr ? (
            <>
              <div className="qr-card">
                <div className="qr-frame">
                  {welcomeQr.qrCodeDataUri ? (
                    <img src={welcomeQr.qrCodeDataUri} alt={text('Event Welcome QR', 'QR ស្វាគមន៍ច្រកចូល')} className="qr-image" />
                  ) : (
                    <div className="qr-placeholder">
                      <QrCode size={64} strokeWidth={1.2} />
                    </div>
                  )}
                </div>

                <div className="qr-details">
                  <div className="qr-type-indicator">
                    <span className="qr-type-badge">
                      {text('Venue Entrance QR', 'QR ដាក់នៅច្រកចូល')} · {welcomeQr.status}
                    </span>
                    <p>
                      {text(
                        'Place at your wedding reception welcome stand. Scanning opens the Event Hub: Seat Finder, Program Schedule, Menu & Memories Gallery.',
                        'ដាក់តាំងនៅតុស្វាគមន៍មាត់រោងការ។ ភ្ញៀវស្កេនដើម្បីរកតុអង្គុយ កម្មវិធី មុខម្ហូប និងវិចិត្រសាលអនុស្សាវរីយ៍។'
                      )}
                    </p>
                  </div>

                  {eventTitle && <h2 className="qr-title">{eventTitle}</h2>}

                  {welcomeQr.welcomeUrl && (
                    <a
                      href={welcomeQr.welcomeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="qr-link"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      <span>{welcomeQr.welcomeUrl}</span>
                    </a>
                  )}

                  <div className="qr-actions">
                    <button
                      type="button"
                      className="workspace-button primary"
                      disabled={!welcomeQr.qrCodeDataUri}
                      onClick={downloadWelcomePng}
                    >
                      <Download size={16} aria-hidden="true" />
                      <span>{text('Download Entrance QR PNG', 'ទាញយក Entrance QR')}</span>
                    </button>
                    <button type="button" className="workspace-button" onClick={() => window.print?.()}>
                      <Printer size={16} aria-hidden="true" />
                      <span>{text('Print Welcome Poster', 'បោះពុម្ពផ្ទាំងស្វាគមន៍')}</span>
                    </button>
                    <button
                      type="button"
                      className="workspace-button"
                      onClick={() => handleCopyLink(welcomeQr.welcomeUrl, 'welcome')}
                    >
                      {copiedUrl === 'welcome' ? <Check size={16} /> : <Copy size={16} />}
                      <span>{copiedUrl === 'welcome' ? text('Copied', 'បានចម្លង') : text('Copy Hub Link', 'ចម្លងតំណ')}</span>
                    </button>
                    <button
                      type="button"
                      className="workspace-button"
                      disabled={savingWelcome}
                      onClick={handleRegenerateWelcome}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>{text('Regenerate Token', 'បង្កើត QR ថ្មី')}</span>
                    </button>
                  </div>
                </div>
              </div>

              <section className="qr-welcome-settings" aria-label={text('Entrance Hub Privacy & Gallery Controls', 'ការកំណត់សុវត្ថិភាព និងរូបភាព')}>
                <h2 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} aria-hidden="true" />
                  <span>{text('Entrance Hub Privacy & Features', 'ការកំណត់ឯកជនភាព និងមុខងារច្រកចូល')}</span>
                </h2>

                <div className="qr-settings-grid">
                  <label className="pe-label">
                    <span>{text('Guest Seat Finder Privacy Mode', 'របៀបស្វែងរកតុភ្ញៀវ')}</span>
                    <select
                      className="pe-input"
                      disabled={savingWelcome}
                      value={welcomeQr.seatLookupMode || 'VERIFIED'}
                      onChange={(e) => patchWelcomeSettings({ seatLookupMode: e.target.value })}
                    >
                      <option value="VERIFIED">
                        {text('Verified (Recommended: phone last 4 or code)', 'ផ្ទៀងផ្ទាត់សុវត្ថិភាព (លេខទូរស័ព្ទ ៤ខ្ទង់ចុង)')}
                      </option>
                      <option value="NAME_ONLY">
                        {text('Name search (faster walk-in convenience)', 'ស្វែងរកតាមឈ្មោះ (រហ័ស)')}
                      </option>
                    </select>
                  </label>

                  <label className="qr-toggle-row">
                    <input
                      type="checkbox"
                      disabled={savingWelcome}
                      checked={welcomeQr.status === 'ACTIVE'}
                      onChange={(e) => patchWelcomeSettings({ active: e.target.checked })}
                    />
                    <span>{text('Entrance QR active', 'បើកដំណើរការ Entrance QR')}</span>
                  </label>

                  <label className="qr-toggle-row">
                    <input
                      type="checkbox"
                      disabled={savingWelcome}
                      checked={Boolean(welcomeQr.memoriesEnabled)}
                      onChange={(e) => patchWelcomeSettings({ memoriesEnabled: e.target.checked })}
                    />
                    <span>{text('Enable Memories Gallery on Hub', 'បង្ហាញវិចិត្រសាលរូបភាព')}</span>
                  </label>

                  <label className="qr-toggle-row">
                    <input
                      type="checkbox"
                      disabled={savingWelcome}
                      checked={Boolean(welcomeQr.guestUploadsEnabled)}
                      onChange={(e) => patchWelcomeSettings({ guestUploadsEnabled: e.target.checked })}
                    />
                    <span>{text('Allow guests to submit photos (moderated)', 'អនុញ្ញាតឱ្យភ្ញៀវបង្ហោះរូបភាព (រង់ចាំអនុញ្ញាត)')}</span>
                  </label>

                  <label className="qr-toggle-row">
                    <input
                      type="checkbox"
                      disabled={savingWelcome}
                      checked={Boolean(welcomeQr.autoApprovePhotographer)}
                      onChange={(e) => patchWelcomeSettings({ autoApprovePhotographer: e.target.checked })}
                    />
                    <span>{text('Auto-approve Photographer Portal uploads', 'អនុញ្ញាតរូបពីអ្នកថតរូបដោយស្វ័យប្រវត្តិ')}</span>
                  </label>
                </div>
              </section>

              <MemoriesManager invitationId={invitationId} english={en} />
            </>
          ) : null}
        </div>
      ) : (
        <>
          {activeTab === 'guest' && !routeGuestId && (
            <div className="qr-guest-picker-bar">
              <label className="pe-label" style={{ margin: 0 }}>
                <span>{text('Select Guest for Personalized Ticket & Check-in QR', 'ជ្រើសរើសភ្ញៀវដើម្បីបង្ហាញ QR និងកាតអញ្ជើញ')}</span>
                <select
                  className="pe-input"
                  value={selectedGuestId}
                  onChange={(e) => setSelectedGuestId(e.target.value)}
                >
                  {guests.length === 0 ? (
                    <option value="">{text('No guests added yet — add guests first', 'មិនទាន់មានភ្ញៀវទេ — សូមបន្ថែមភ្ញៀវជាមុន')}</option>
                  ) : (
                    guests.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.guestName || g.name} {g.tableName ? `· ${g.tableName}` : ''}
                      </option>
                    ))
                  )}
                </select>
              </label>
            </div>
          )}

          {activeTab === 'guest' && !selectedGuestId && !routeGuestId ? (
            <p className="qr-empty">
              {text(
                'Add a guest in Guest Management to issue a personalized Guest Ticket QR.',
                'សូមបន្ថែមឈ្មោះភ្ញៀវក្នុងបញ្ជីភ្ញៀវ ដើម្បីទទួលបាន QR កាតភ្ញៀវផ្ទាល់ខ្លួន។'
              )}
            </p>
          ) : error ? (
            <AccessFailureState error={failure || error} feature="QR_INVITATIONS" permission="MANAGE_INVITATION" onRetry={loadQr} />
          ) : loading ? (
            <div className="qr-skeleton-wrapper">
              <LoadingRegion><SkeletonCard height="360px" /></LoadingRegion>
            </div>
          ) : (
            <div className="qr-page-content">
              <QrPreview
                qrData={qrData ? { ...qrData, title: qrData.title || workspace?.event?.title } : null}
                onRetry={loadQr}
                context={
                  <div className="qr-type-indicator">
                    <span className="qr-type-badge">
                      {effectiveGuestId ? text('Guest Check-in QR', 'QR ភ្ញៀវផ្ទាល់ខ្លួន') : text('General Public QR', 'QR ធៀបទូទៅ')}
                    </span>
                    <p>
                      {effectiveGuestId
                        ? text(
                            'Personal credential scoped to this guest for digital ticket access and reception check-in.',
                            'ភ្ជាប់ជាមួយទិន្នន័យភ្ញៀវជាក់លាក់ សម្រាប់បើកកាតឌីជីថល និងផ្ទៀងផ្ទាត់វត្តមាន។'
                          )
                        : text(
                            'Directs scanning guests to the official public invitation page.',
                            'នាំភ្ញៀវដែលស្កេនទៅកាន់ទំព័រសំបុត្រអញ្ជើញជាសាធារណៈផ្លូវការ។'
                          )}
                    </p>
                  </div>
                }
              >
                <QrDownloadButton onDownload={downloadPng} downloading={downloading} disabled={!qrData?.qrCodeDataUri} />
                {effectiveGuestId && (
                  <button
                    type="button"
                    className="workspace-button primary"
                    onClick={() => setTicketModalOpen(true)}
                  >
                    <Ticket size={16} aria-hidden="true" />
                    <span>{text('Open Guest Digital Ticket', 'បើកកាតអញ្ជើញឌីជីថល')}</span>
                  </button>
                )}
                {qrData?.qrCodeDataUri && (
                  <button type="button" className="workspace-button" onClick={() => window.print?.()}>
                    <Printer size={16} aria-hidden="true" />
                    <span>{text('Print QR', 'បោះពុម្ព QR')}</span>
                  </button>
                )}
                {qrData?.invitationUrl && (
                  <button
                    type="button"
                    className="workspace-button"
                    onClick={() => handleCopyLink(qrData.invitationUrl, 'primary')}
                  >
                    {copiedUrl === 'primary' ? <Check size={16} /> : <Copy size={16} />}
                    <span>{copiedUrl === 'primary' ? text('Copied', 'បានចម្លង') : text('Copy Link', 'ចម្លងតំណភ្ជាប់')}</span>
                  </button>
                )}
              </QrPreview>
            </div>
          )}
        </>
      )}

      {ticketModalOpen && (effectiveGuestId || routeGuestId) && (
        <Suspense fallback={null}>
          <TicketModal
            eventId={invitationId}
            guestId={effectiveGuestId || routeGuestId}
            onClose={() => setTicketModalOpen(false)}
          />
        </Suspense>
      )}
    </main>
  );
}
