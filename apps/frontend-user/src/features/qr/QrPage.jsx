import { LoadingRegion } from '@/shared/ui/LoadingState';
import { SearchInput } from '@/shared/ui';
import AccessFailureState from '@/shared/access/AccessFailureState';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { QRCode } from 'react-qr-code';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Armchair,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Lock,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Share2,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useQrCode } from './hooks/useQrCode';
import { QrPreview } from './components/QrPreview';
import { QrDownloadButton } from './components/QrDownloadButton';
import { SkeletonCard } from '@/shared/ui';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { useEventWorkspace } from '@/features/events/workspace/EventContext';
import { guestService } from '@/features/guests/api/guestApi';
import { welcomeApi } from './api/welcomeApi';
import { feedback } from '@/shared/feedback/feedback';
import { toast } from '@/shared/ui/toast';
import MemoriesManager from '@/features/memories/MemoriesManager';
import './QrPage.css';

const TicketModal = lazy(() => import('@/features/tickets/TicketModal'));

const QR_TABS = ['public', 'guest', 'welcome'];

export default function QrPage({ invitationId: propInvitationId, guestId: propGuestId }) {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const invitationId = propInvitationId || params.eventId || params.invitationId || params.id;
  const routeGuestId = propGuestId || params.guestId || searchParams.get('guestId');
  const en = useLanguageStore((s) => s.lang) === 'en';
  const reduced = useReducedMotion();
  const text = useCallback((english, khmer) => (en ? english : khmer), [en]);
  const workspace = useEventWorkspace();

  const initialTab = routeGuestId
    ? 'guest'
    : QR_TABS.includes(searchParams.get('purpose'))
      ? searchParams.get('purpose')
      : 'public';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Guest-specific QR state
  const [guests, setGuests] = useState([]);
  const [guestsLoading, setGuestsLoading] = useState(false);
  const [guestFilter, setGuestFilter] = useState('');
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
    setGuestsLoading(true);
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
      .catch(() => {})
      .finally(() => {
        if (active) setGuestsLoading(false);
      });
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
    if (activeTab === 'welcome') {
      void loadWelcomeQr();
    }
  }, [activeTab, loadWelcomeQr]);

  const filteredGuests = useMemo(() => {
    const q = guestFilter.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter((g) => {
      const name = String(g.guestName || g.name || '').toLowerCase();
      const table = String(g.tableName || g.tableNumber || '').toLowerCase();
      return name.includes(q) || table.includes(q);
    });
  }, [guests, guestFilter]);

  const selectedGuest = useMemo(
    () => guests.find((g) => String(g.id) === String(effectiveGuestId)) || null,
    [guests, effectiveGuestId]
  );

  const handleCopyLink = async (url, label = 'default') => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(label);
      toast.success(text('Link copied to clipboard', 'បានចម្លងតំណភ្ជាប់ជោគជ័យ'));
      setTimeout(() => setCopiedUrl((curr) => (curr === label ? '' : curr)), 2200);
    } catch {
      toast.error(text('Could not copy link', 'មិនអាចចម្លងតំណភ្ជាប់បានទេ'));
    }
  };

  const handleDownloadPrimaryPng = async () => {
    try {
      await downloadPng();
      toast.success(text('QR PNG downloaded', 'បានទាញយករូបភាព QR PNG រួចរាល់'));
    } catch {
      toast.error(text('Could not download QR PNG', 'មិនអាចទាញយក QR PNG បានទេ'));
    }
  };

  const shareUrl = async (url, title, key) => {
    if (!url) return;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url, title });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopyLink(url, key);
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

  const welcomeSvgRef = useRef(null);

  function downloadWelcomePng() {
    if (!welcomeQr?.qrCodeDataUri) return;
    const anchor = document.createElement('a');
    anchor.href = welcomeQr.qrCodeDataUri;
    anchor.download = `qr-welcome-${welcomeQr.slug || invitationId}.png`;
    anchor.click();
    toast.success(text('Entrance QR PNG downloaded', 'បានទាញយករូបភាព Entrance QR PNG រួចរាល់'));
  }

  function downloadWelcomeSvg() {
    const svgEl = welcomeSvgRef.current?.querySelector('svg');
    if (!svgEl) return;
    const graphic = svgEl.cloneNode(true);
    const [, , size] = graphic.getAttribute('viewBox').split(/\s+/).map(Number);
    const width = size + 8;
    graphic.setAttribute('viewBox', `-4 -4 ${width} ${width}`);
    const paper = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    paper.setAttribute('x', '-4');
    paper.setAttribute('y', '-4');
    paper.setAttribute('width', String(width));
    paper.setAttribute('height', String(width));
    paper.setAttribute('fill', '#fff');
    graphic.prepend(paper);
    const serializer = new XMLSerializer();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(graphic)}`;
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `qr-welcome-${welcomeQr?.slug || invitationId}.svg`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(text('Entrance QR SVG downloaded (print-ready vector)', 'បានទាញយកឯកសារ Entrance QR SVG រួចរាល់'));
  }

  const handleTabKeyDown = (event, index) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + QR_TABS.length) % QR_TABS.length;
    setActiveTab(QR_TABS[nextIdx]);
  };

  const eventTitle = qrData?.title || workspace?.event?.title;
  const eventStatus = String(workspace?.event?.status || '').toUpperCase();
  const isPublished = eventStatus === 'PUBLISHED';

  const tabMeta = [
    {
      id: 'public',
      icon: QrCode,
      title: text('1. Public Invitation QR', '១. QR ធៀបសាធារណៈ'),
      hint: text('Share on cards & social', 'ដាក់លើធៀប និងចែករំលែក'),
    },
    {
      id: 'guest',
      icon: UserCheck,
      title: text('2. Guest Ticket & Check-in QR', '២. QR កាតភ្ញៀវផ្ទាល់ខ្លួន'),
      hint: text('Personal pass & gate scan', 'កាតភ្ញៀវ និងស្កេនចូលពិធី'),
    },
    {
      id: 'welcome',
      icon: Sparkles,
      title: text('3. Event Welcome QR & Memories', '៣. QR ស្វាគមន៍ច្រកចូល & រូបភាព'),
      hint: text('Table finder, menu & photos', 'រកតុ មុខម្ហូប និងវិចិត្រសាល'),
    },
  ];

  const renderPublicationPill = () => {
    if (!eventStatus) return null;
    return (
      <span className={`qr-status-pill ${isPublished ? 'is-published' : 'is-draft'}`}>
        {isPublished
          ? text('Published · Live for guests', 'បានផ្សព្វផ្សាយ · ភ្ញៀវអាចបើកមើលបាន')
          : text('Unpublished draft · Guests cannot open yet', 'ព្រាង · មិនទាន់ផ្សព្វផ្សាយ')}
      </span>
    );
  };

  const rsvpBadgeLabel = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'ATTENDING') return text('Attending', 'ចូលរួម');
    if (s === 'NOT_ATTENDING' || s === 'DECLINED') return text('Declined', 'មិនចូលរួម');
    if (s === 'MAYBE') return text('Maybe', 'ប្រហែល');
    return text('Pending RSVP', 'រង់ចាំការឆ្លើយតប');
  };

  return (
    <main className="dash-main qr-page workspace-page" data-purpose={activeTab}>
      <header className="dash-page-header qr-header">
        <div className="qr-header-copy">
          <span className="dash-kicker">
            <QrCode size={14} className="inline mr-1" aria-hidden="true" />
            {text('QR Code Management', 'គ្រប់គ្រងកូដ QR')}
          </span>
          <h1>
            {activeTab === 'welcome'
              ? text('Event Welcome & Entrance QR', 'QR ស្វាគមន៍ភ្ញៀវនៅច្រកចូល')
              : activeTab === 'guest'
                ? text('Guest Ticket & Check-in QR', 'QR កាតអញ្ជើញ និងស្កេនចូលពិធី')
                : text('Public Invitation QR Code', 'QR សំបុត្រអញ្ជើញសាធារណៈ')}
          </h1>
          <p className="qr-header-subtitle">
            {activeTab === 'welcome'
              ? text(
                  'Print this high-contrast QR for your reception welcome stand so guests can find their table, browse the banquet menu, follow the program, and view memories.',
                  'បោះពុម្ពកូដ QR នេះដាក់នៅច្រកចូលពិធី ដើម្បីឱ្យភ្ញៀវស្កេនស្វែងរកតុអង្គុយ មើលមុខម្ហូប កម្មវិធីពិធី និងវិចិត្រសាលអនុស្សាវរីយ៍។'
                )
              : activeTab === 'guest'
                ? text(
                    'Generate an individual scannable pass for each invited guest while keeping organizer gate check-in protected.',
                    'បង្កើតកាតអញ្ជើញផ្ទាល់ខ្លួនសម្រាប់ភ្ញៀវម្នាក់ៗ និងគ្រប់គ្រងការស្កេនចូលរួមដោយមានសុវត្ថិភាពសម្រាប់អ្នករៀបចំ។'
                  )
                : text(
                    'Share one scannable destination for your official invitation, RSVP, ceremony schedule, and Google Maps directions.',
                    'ចែករំលែកតំណភ្ជាប់តែមួយគត់ទៅកាន់ធៀបអញ្ជើញផ្លូវការ ការឆ្លើយតប RSVP កាលវិភាគពិធី និងផែនទីទីតាំង។'
                  )}
          </p>
        </div>
        {eventStatus && !isPublished && (
          <Link to={`/app/events/${invitationId}/invitation`} className="workspace-button qr-publish-cta">
            <Eye size={15} aria-hidden="true" />
            <span>{text('Open Studio to Publish', 'បើកស្ទូឌីយ៉ូដើម្បីផ្សព្វផ្សាយ')}</span>
          </Link>
        )}
      </header>

      {!routeGuestId && (
        <nav className="qr-nav-wrap" aria-label={text('QR experiences', 'ប្រភេទបទពិសោធន៍ QR')}>
          <div className="qr-tabs" role="tablist" aria-label={text('QR Code Purposes', 'ប្រភេទកូដ QR')}>
            {tabMeta.map((tab, index) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  className={`qr-tab-btn ${isSelected ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                >
                  {isSelected && !reduced && (
                    <motion.span
                      layoutId="qr-active-tab-pill"
                      className="qr-tab-active-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="qr-tab-icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <span className="qr-tab-text">
                    <span className="qr-tab-title">{tab.title}</span>
                    <span className="qr-tab-hint">{tab.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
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
              <div className="qr-card qr-card--welcome">
                <div className="qr-matrix-column">
                  <div className="qr-frame">
                    {welcomeQr.qrCodeDataUri ? (
                      <img src={welcomeQr.qrCodeDataUri} alt={text('Event Welcome QR', 'QR ស្វាគមន៍ច្រកចូល')} className="qr-image" />
                    ) : (
                      <div className="qr-placeholder">
                        <QrCode size={64} strokeWidth={1.2} aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  {eventTitle && <p className="qr-print-caption" aria-hidden="true">{eventTitle}</p>}
                </div>

                <div className="qr-details">
                  <div className="qr-details-head">
                    <span className="qr-type-badge">
                      {text('QR Type A · Event Access QR (Not Payment)', 'ប្រភេទ A · QR ចូលទំព័រភ្ញៀវ (មិនមែន KHQR ទូទាត់)')}
                    </span>
                    <span className={`qr-status-pill ${welcomeQr.status === 'ACTIVE' ? 'is-published' : 'is-draft'}`}>
                      {welcomeQr.status === 'ACTIVE' ? text('Active', 'កំពុងដំណើរការ') : text('Paused', 'បានផ្អាក')}
                    </span>
                  </div>

                  {eventTitle && <h2 className="qr-title">{eventTitle}</h2>}

                  <ul className="qr-welcome-capabilities" aria-label={text('What guests experience after scanning', 'អ្វីដែលភ្ញៀវទទួលបានពេលស្កេន')}>
                    <li>
                      <Armchair size={15} aria-hidden="true" />
                      <span>{text('Find their assigned reception table', 'ស្វែងរកតុអង្គុយរបស់ពួកគេ')}</span>
                    </li>
                    <li>
                      <UtensilsCrossed size={15} aria-hidden="true" />
                      <span>{text('View the published banquet menu & ceremony program', 'មើលមុខម្ហូប និងកម្មវិធីពិធី')}</span>
                    </li>
                    <li>
                      <Sparkles size={15} aria-hidden="true" />
                      <span>{text('Send wedding wishes & browse the memories gallery', 'ផ្ញើសារជូនពរ និងមើលវិចិត្រសាលអនុស្សាវរីយ៍')}</span>
                    </li>
                  </ul>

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
                      <span>{text('Download PNG', 'ទាញយក PNG')}</span>
                    </button>
                    <button
                      type="button"
                      className="workspace-button"
                      disabled={!welcomeQr.welcomeUrl}
                      onClick={downloadWelcomeSvg}
                    >
                      <Download size={16} aria-hidden="true" />
                      <span>{text('Download SVG', 'ទាញយក SVG')}</span>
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
                      {copiedUrl === 'welcome' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                      <span>{copiedUrl === 'welcome' ? text('Copied', 'បានចម្លង') : text('Copy Hub Link', 'ចម្លងតំណ')}</span>
                    </button>
                    {welcomeQr.welcomeUrl && (
                      <a
                        href={welcomeQr.welcomeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="workspace-button"
                      >
                        <Eye size={16} aria-hidden="true" />
                        <span>{text('Preview Guest Hub', 'មើលទំព័រភ្ញៀវ')}</span>
                      </a>
                    )}
                    {welcomeQr.welcomeUrl && typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        className="workspace-button"
                        onClick={() => shareUrl(welcomeQr.welcomeUrl, text('Event Welcome Hub', 'ទំព័រស្វាគមន៍'), 'welcome')}
                      >
                        <Share2 size={16} aria-hidden="true" />
                        <span>{text('Share Welcome link', 'ចែករំលែកតំណស្វាគមន៍')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="workspace-button qr-btn-caution"
                      disabled={savingWelcome}
                      onClick={handleRegenerateWelcome}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>{text('Regenerate Token', 'បង្កើត QR ថ្មី')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {welcomeQr.welcomeUrl && <section className="qr-print-card qr-entrance-sign" aria-label={text('Print-Ready Entrance & Programme QR Card', 'គំរូកាត QR សម្រាប់បោះពុម្ពដាក់នៅច្រកចូល ឬកម្មវិធី')}>
                <div className="qr-print-card-frame">
                  <p className="qr-print-kicker" lang="km">សូមស្វាគមន៍</p>
                  {eventTitle && <h3 className="qr-print-title">{eventTitle}</h3>}
                  <div ref={welcomeSvgRef} className="qr-print-svg-box">
                    {welcomeQr.welcomeUrl && (
                      <QRCode value={welcomeQr.welcomeUrl} size={208} level="Q" bgColor="#FFFFFF" fgColor="#111111"
                        title={text('Event Welcome QR', 'QR ស្វាគមន៍ច្រកចូល')} />
                    )}
                  </div>
                  <p className="qr-print-caption-sub" lang="km">ស្កេនដើម្បីរកកន្លែងអង្គុយ និងមើលកម្មវិធី</p>
                  <p className="qr-print-caption-sub" lang="en">Scan to find your seat and view the programme</p>
                </div>
              </section>}

              <section className="qr-welcome-settings" aria-label={text('Entrance Hub Privacy & Gallery Controls', 'ការកំណត់សុវត្ថិភាព និងរូបភាព')}>
                <div className="qr-settings-header">
                  <h2>
                    <ShieldCheck size={18} aria-hidden="true" />
                    <span>{text('Entrance Hub Privacy & Features', 'ការកំណត់ឯកជនភាព និងមុខងារច្រកចូល')}</span>
                  </h2>
                  <p>
                    {text(
                      'Choose how guests look up their table at the venue and control which features appear on the public hub.',
                      'កំណត់របៀបដែលភ្ញៀវស្វែងរកតុនៅកន្លែងពិធី និងគ្រប់គ្រងមុខងារដែលបង្ហាញលើទំព័រស្វាគមន៍។'
                    )}
                  </p>
                </div>

                <div className="qr-lookup-mode-group" role="radiogroup" aria-label={text('Public table lookup mode', 'របៀបស្វែងរកតុសាធារណៈ')}>
                  {[
                    {
                      value: 'NAME_ONLY',
                      title: text('Smart Khmer Name Search', 'ស្វែងរកតាមឈ្មោះភ្ញៀវងាយស្រួល'),
                      desc: text(
                        'Guests type part of their Khmer or English name, select their suggestion, and see their table immediately without phone digits.',
                        'ភ្ញៀវវាយឈ្មោះខ្លីៗ ជ្រើសរើសឈ្មោះខ្លួនឯង រួចមើលលេខតុភ្លាមៗ ដោយមិនចាំបាច់បញ្ចូលលេខទូរស័ព្ទ។'
                      ),
                    },
                    {
                      value: 'VERIFIED',
                      title: text('Verified Lookup (Phone / Code)', 'ផ្ទៀងផ្ទាត់លេខទូរស័ព្ទ ឬកូដ'),
                      desc: text(
                        'Requires exact name plus last 4 digits of phone or full invitation code before revealing table details.',
                        'តម្រូវឱ្យបញ្ចូលឈ្មោះពេញ និងលេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ឬកូដអញ្ជើញពេញ មុនបង្ហាញតុ។'
                      ),
                    },
                    {
                      value: 'DISABLED',
                      title: text('Disabled Public Lookup', 'បិទការស្វែងរកតុសាធារណៈ'),
                      desc: text(
                        'Hides table lookup on the Welcome Hub. Guests check in with hosts at the reception desk.',
                        'លាក់មុខងារស្វែងរកតុពីទំព័រស្វាគមន៍។ ភ្ញៀវសាកសួរតុនៅតុទទួលភ្ញៀវ។'
                      ),
                    },
                  ].map((mode) => {
                    const checked = String(welcomeQr.seatLookupMode || 'VERIFIED') === mode.value;
                    return (
                      <label key={mode.value} className={`qr-mode-card ${checked ? 'is-selected' : ''}`}>
                        <input
                          type="radio"
                          name="seatLookupMode"
                          value={mode.value}
                          checked={checked}
                          disabled={savingWelcome}
                          onChange={() => patchWelcomeSettings({ seatLookupMode: mode.value })}
                        />
                        <div>
                          <strong>{mode.title}</strong>
                          <span>{mode.desc}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {String(welcomeQr.seatLookupMode) === 'NAME_ONLY' && (
                  <p className="qr-privacy-advisory" role="note">
                    <Lock size={15} aria-hidden="true" />
                    <span>
                      {text(
                        'Privacy note: Smart Name Search never exposes phone numbers, emails, gift amounts, or private notes, and caps/rate-limits suggestions. However, visitors with the Entrance QR can test partial names to match guests.',
                        'កំណត់សម្គាល់ឯកជនភាព៖ ការស្វែងរកតាមឈ្មោះមិនបង្ហាញលេខទូរស័ព្ទ អ៊ីមែល ចំណងដៃ ឬកំណត់ចំណាំឯកជនឡើយ និងមានការកម្រិតចំនួនស្វែងរក ប៉ុន្តែអ្នកមាន QR ច្រកចូលអាចសាកល្បងវាយឈ្មោះភ្ញៀវបាន។'
                      )}
                    </span>
                  </p>
                )}

                <div className="qr-settings-grid">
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
        <div className="qr-main-stack">
          {activeTab === 'guest' && !routeGuestId && (
            <section className="qr-guest-picker-bar" aria-label={text('Select guest ticket', 'ជ្រើសរើសកាតភ្ញៀវ')}>
              <div className="qr-guest-picker-grid">
                <label className="qr-picker-field">
                  <span>{text('Filter guest list', 'ស្វែងរកក្នុងបញ្ជីភ្ញៀវ')}</span>
                  <SearchInput
                    value={guestFilter}
                    onChange={(e) => setGuestFilter(e.target.value)}
                    onClear={() => setGuestFilter('')}
                    placeholder={text('Search by name or table…', 'ស្វែងរកតាមឈ្មោះ ឬតុ…')}
                    ariaLabel={text('Filter guest list', 'ស្វែងរកក្នុងបញ្ជីភ្ញៀវ')}
                    resultCount={filteredGuests.length}
                  />
                </label>

                <label className="qr-picker-field">
                  <span>{text('Select Guest for Personalized Ticket & Check-in QR', 'ជ្រើសរើសភ្ញៀវដើម្បីបង្ហាញ QR និងកាតអញ្ជើញ')}</span>
                  <select
                    className="pe-input"
                    value={selectedGuestId}
                    disabled={guestsLoading}
                    onChange={(e) => setSelectedGuestId(e.target.value)}
                  >
                    {filteredGuests.length === 0 ? (
                      <option value="">
                        {guests.length === 0
                          ? text('No guests added yet — add guests first', 'មិនទាន់មានភ្ញៀវទេ — សូមបន្ថែមភ្ញៀវជាមុន')
                          : text('No guests match your search', 'រកមិនឃើញភ្ញៀវតាមពាក្យស្វែងរក')}
                      </option>
                    ) : (
                      filteredGuests.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.guestName || g.name} {g.tableName || g.tableNumber ? `· ${g.tableName || g.tableNumber}` : ''}
                        </option>
                      ))
                    )}
                  </select>
                </label>
              </div>
            </section>
          )}

          {activeTab === 'guest' && !selectedGuestId && !routeGuestId ? (
            <div className="qr-empty-card">
              <Users size={34} aria-hidden="true" />
              <h2>{text('No Guest Selected Yet', 'មិនទាន់មានភ្ញៀវត្រូវបានជ្រើសរើស')}</h2>
              <p className="qr-empty">
                {text(
                  'Add guests in Guest Management to issue personalized Guest Ticket & Check-in QR codes.',
                  'សូមបន្ថែមឈ្មោះភ្ញៀវក្នុងបញ្ជីភ្ញៀវ ដើម្បីទទួលបាន QR កាតភ្ញៀវផ្ទាល់ខ្លួន និងស្កេនចូលពិធី។'
                )}
              </p>
              <Link to={`/app/events/${invitationId}/guests`} className="workspace-button primary">
                <Users size={16} aria-hidden="true" />
                <span>{text('Go to Guest Management', 'ទៅកាន់បញ្ជីភ្ញៀវ')}</span>
              </Link>
            </div>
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
                statusBadge={activeTab === 'public' ? renderPublicationPill() : null}
                guestMeta={
                  effectiveGuestId && selectedGuest ? (
                    <div className="qr-guest-meta-pills">
                      <span className="qr-meta-pill">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>{rsvpBadgeLabel(selectedGuest.rsvpStatus)}</span>
                      </span>
                      <span className={`qr-meta-pill ${selectedGuest.checkedIn ? 'is-checked-in' : ''}`}>
                        <ScanLine size={13} aria-hidden="true" />
                        <span>
                          {selectedGuest.checkedIn
                            ? text('Checked in', 'បានចូលរួមរួច')
                            : text('Not checked in yet', 'មិនទាន់ស្កេនចូល')}
                        </span>
                      </span>
                      {(selectedGuest.tableName || selectedGuest.tableNumber) && (
                        <span className="qr-meta-pill">
                          <Armchair size={13} aria-hidden="true" />
                          <span>{selectedGuest.tableName || selectedGuest.tableNumber}</span>
                        </span>
                      )}
                    </div>
                  ) : null
                }
                destinationSummary={
                  effectiveGuestId
                    ? text(
                        'Guests open their personalized digital ticket and use this QR at reception check-in. Token validation prevents duplicate scans.',
                        'ភ្ញៀវបើកកាតឌីជីថលផ្ទាល់ខ្លួន និងប្រើ QR នេះសម្រាប់ស្កេនចូលពិធី។ ប្រព័ន្ធការពារការស្កេនស្ទួនដោយស្វ័យប្រវត្តិ។'
                      )
                    : text(
                        'Guests scanning this QR view your official invitation card, RSVP form, schedule, and venue map.',
                        'ភ្ញៀវដែលស្កេន QR នេះនឹងបើកមើលធៀបអញ្ជើញផ្លូវការ ទម្រង់ RSVP កម្មវិធីពិធី និងផែនទីទីតាំង។'
                      )
                }
                context={
                  <span className="qr-type-badge">
                    {effectiveGuestId ? text('Guest Ticket Credential', 'QR កាតភ្ញៀវផ្ទាល់ខ្លួន') : text('Public Invitation QR', 'QR ធៀបសាធារណៈ')}
                  </span>
                }
              >
                <QrDownloadButton onDownload={handleDownloadPrimaryPng} downloading={downloading} disabled={!qrData?.qrCodeDataUri} />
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
                    <span>{text('Print signage', 'បោះពុម្ពស្លាកស្វាគមន៍')}</span>
                  </button>
                )}
                {qrData?.invitationUrl && (
                  <button
                    type="button"
                    className="workspace-button"
                    onClick={() => handleCopyLink(qrData.invitationUrl, 'primary')}
                  >
                    {copiedUrl === 'primary' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copiedUrl === 'primary' ? text('Copied', 'បានចម្លង') : text('Copy Link', 'ចម្លងតំណភ្ជាប់')}</span>
                  </button>
                )}
                {qrData?.invitationUrl && typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    className="workspace-button"
                    onClick={() => shareUrl(qrData.invitationUrl, eventTitle || text('Wedding Invitation', 'ធៀបអញ្ជើញ'), 'primary')}
                  >
                    <Share2 size={16} aria-hidden="true" />
                    <span>{text('Share', 'ចែករំលែក')}</span>
                  </button>
                )}
              </QrPreview>

              {activeTab === 'guest' && (
                <section className="qr-organizer-ops-card" aria-label={text('Organizer Check-in Operations', 'ប្រតិបត្តិការស្កេនចូលសម្រាប់អ្នករៀបចំ')}>
                  <div className="qr-organizer-ops-copy">
                    <span className="qr-ops-badge">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>{text('Organizer Check-in Operations · Restricted', 'សម្រាប់អ្នករៀបចំកម្មវិធីប៉ុណ្ណោះ')}</span>
                    </span>
                    <h3>{text('Door Check-in Scanner & Attendance Roster', 'ម៉ាស៊ីនស្កេនចូលពិធី និងបញ្ជីវត្តមានភ្ញៀវ')}</h3>
                    <p>
                      {text(
                        'Only authorized event organizers can scan and verify guest tickets at the door. Duplicate check-in protection and event-scoped token validation are enforced.',
                        'មានតែអ្នករៀបចំកម្មវិធីដែលមានសិទ្ធិប៉ុណ្ណោះទើបអាចស្កេនផ្ទៀងផ្ទាត់សំបុត្រភ្ញៀវបាន។ ប្រព័ន្ធការពារការស្កេនស្ទួន និងត្រួតពិនិត្យសុពលភាពកូដ។'
                      )}
                    </p>
                  </div>
                  <Link to={`/app/events/${invitationId}/check-in`} className="workspace-button primary">
                    <ScanLine size={16} aria-hidden="true" />
                    <span>{text('Open Check-in Scanner', 'បើកម៉ាស៊ីនស្កេនចូល')}</span>
                  </Link>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {ticketModalOpen && (effectiveGuestId || routeGuestId) && (
        <Suspense fallback={null}>
          <TicketModal
            eventId={invitationId}
            guestId={effectiveGuestId || routeGuestId}
            guestName={guests.find((g) => String(g.id) === String(effectiveGuestId || routeGuestId))?.guestName}
            displayContent={workspace?.event}
            onClose={() => setTicketModalOpen(false)}
          />
        </Suspense>
      )}
    </main>
  );
}
