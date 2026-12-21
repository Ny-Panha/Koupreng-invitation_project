import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Gift,
  Heart,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  Send,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { welcomeApi } from '@/features/qr/api/welcomeApi';
import { memoryApi } from '@/features/memories/api/memoryApi';
import ProgramTimeline from '@/features/templates/shared/ProgramTimeline';
import InvitationMenuSection from '@/features/templates/shared/menu/InvitationMenuSection';
import TemplateGift from '@/features/templates/experience/components/sections/TemplateGift';
import { MandatoryClosingSection } from '@/features/templates/shared/v10';
import { safeDirections } from '@/features/templates/shared/invitationFeatures';
import { safeJson } from '@/features/wedding-builder/utils/invitationDraftAdapter';
import { normalizeEventMenu } from '@/features/templates/shared/menu/menuModel';
import InvitationLightbox from '@/features/templates/shared/Gallery/InvitationLightbox';
import BrandLogo from '@/shared/branding/BrandLogo';
import { ceremonyTheme, ceremonyVariant } from '@/features/templates/shared/v10/ceremonyTheme';
import { formatEventDate } from '@/features/templates/shared/eventDateTime';
import InteractiveFloorPlan from './components/InteractiveFloorPlan';
import {
  buildDemoWelcomeHub,
  resolveDemoGuestByToken,
  searchDemoGuests,
} from './DemoWelcomeHubAdapter';
import './EventWelcomeHubPage.css';

const PORTAL_TABS = [
  { id: 'seat', km: 'កន្លែងអង្គុយ', en: 'Your Seat', Icon: Armchair },
  { id: 'program', km: 'កម្មវិធីមង្គលការ', en: 'Programme', Icon: Clock },
  { id: 'menu', km: 'មុខម្ហូប និងភេសជ្ជៈ', en: 'Menu', Icon: UtensilsCrossed },
  { id: 'gift', km: 'អំណោយ', en: 'Gift', Icon: Gift },
  { id: 'wishes', km: 'ពាក្យជូនពរ', en: 'Wishes', Icon: Heart },
  { id: 'memories', km: 'អនុស្សាវរីយ៍', en: 'Memories', Icon: Camera },
];

function countMeaningfulChars(value) {
  const cleaned = String(value || '')
    .replace(/(?:\u200B|\u200C|\u200D|\uFEFF|\u00AD|\s)+/g, '');
  return [...cleaned].length;
}

function rsvpStatusLabel(status, english) {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'ATTENDING') return english ? 'Attending' : 'ចូលរួម';
  if (s === 'MAYBE') return english ? 'Maybe Attending' : 'ប្រហែលជាចូលរួម';
  if (s === 'NOT_ATTENDING' || s === 'DECLINED') return english ? 'Unable to Attend' : 'មិនអាចចូលរួមបាន';
  return english ? 'Pending RSVP' : 'រង់ចាំការបញ្ជាក់';
}

export default function EventWelcomeHubPage({ demoMode = false }) {
  const { slug, id: templateId, guestToken } = useParams();
  const [searchParams] = useSearchParams();
  const welcomeToken = searchParams.get('w') || '';
  const initialTab = PORTAL_TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'seat';

  return (
    <WelcomeHub
      key={JSON.stringify([Boolean(demoMode), templateId || slug, welcomeToken, guestToken || ''])}
      demoMode={Boolean(demoMode || templateId)}
      templateId={templateId}
      slug={slug}
      welcomeToken={welcomeToken}
      guestToken={guestToken || ''}
      initialTab={initialTab}
    />
  );
}

function WelcomeHub({ demoMode, templateId, slug, welcomeToken, guestToken, initialTab }) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const initialDemoHub = useMemo(
    () => (demoMode ? buildDemoWelcomeHub(templateId || 'khmer-celestial') : null),
    [demoMode, templateId]
  );
  const initialDemoGuest = useMemo(
    () => (demoMode && guestToken ? resolveDemoGuestByToken(guestToken) : null),
    [demoMode, guestToken]
  );
  const [hub, setHub] = useState(initialDemoHub);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState('');
  const [lang, setLang] = useState(() => new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'km');
  const [selectedTab, setActiveTab] = useState(initialTab);

  // Seat finder & dedicated guest context state
  const [seatQuery, setSeatQuery] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [seatResult, setSeatResult] = useState(() => (
    initialDemoGuest
      ? { status: 'MATCHED', seatLookupMode: 'NAME_ONLY', candidates: [], match: initialDemoGuest.match, floorPlan: initialDemoGuest.floorPlan }
      : null
  ));
  const [guestRsvpStatus, setGuestRsvpStatus] = useState(() => initialDemoGuest?.rsvpStatus || null);
  const [pendingCandidate, setPendingCandidate] = useState(null);
  const [seatError, setSeatError] = useState('');
  const [searchingSeat, setSearchingSeat] = useState(false);
  const searchInputRef = useRef(null);
  const searchAbortRef = useRef(null);
  const searchGenerationRef = useRef(0);

  // Wishes state
  const [wishes, setWishes] = useState(() => (initialDemoHub?.demoWishes || []));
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
  const [memoryAlbum, setMemoryAlbum] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [guestName, setGuestName] = useState('');
  const [guestCaption, setGuestCaption] = useState('');
  const [guestUploading, setGuestUploading] = useState(false);
  const [guestUploadStatus, setGuestUploadStatus] = useState('');

  const en = lang === 'en';
  const text = useCallback((enText, kmText) => (en ? enText : kmText), [en]);

  // 1. Load Event Hub (Demo OR Live Public Hub)
  useEffect(() => {
    if (demoMode) {
      const demoHub = buildDemoWelcomeHub(templateId || 'khmer-celestial');
      setHub(demoHub);
      setWishes(Array.isArray(demoHub.demoWishes) ? demoHub.demoWishes : []);
      setLoading(false);
      setError('');
      return undefined;
    }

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
  }, [demoMode, templateId, slug, welcomeToken]);

  // 2. Load Guest-Specific Page if :guestToken route param is present
  useEffect(() => {
    if (!guestToken || !hub) return undefined;
    if (demoMode) {
      const demoGuest = resolveDemoGuestByToken(guestToken);
      if (demoGuest) {
        setSeatResult({ status: 'MATCHED', seatLookupMode: 'NAME_ONLY', candidates: [], match: demoGuest.match, floorPlan: demoGuest.floorPlan });
        setGuestRsvpStatus(demoGuest.rsvpStatus);
      } else {
        setSeatError(text('Guest pass not found in demo dataset.', 'រកមិនឃើញព័ត៌មានភ្ញៀវនៅក្នុងទិន្នន័យគំរូទេ។'));
      }
      return undefined;
    }
    if (!slug || !welcomeToken) return undefined;
    let active = true;
    setSearchingSeat(true);
    setSeatError('');
    welcomeApi
      .getPublicGuestPortal(slug, guestToken, welcomeToken)
      .then((res) => {
        if (!active || !res) return;
        setSeatResult({ status: 'MATCHED', seatLookupMode: hub.seatLookupMode, candidates: [], match: res.match, floorPlan: res.floorPlan });
        setGuestRsvpStatus(res.rsvpStatus || 'PENDING');
      })
      .catch(() => {
        if (active) {
          setSeatError(text('Invalid or expired personal guest link. Please search by your name.', 'តំណភ្ញៀវមិនត្រឹមត្រូវ ឬផុតកំណត់។ សូមស្វែងរកតាមឈ្មោះរបស់អ្នក។'));
        }
      })
      .finally(() => {
        if (active) setSearchingSeat(false);
      });
    return () => {
      active = false;
    };
  }, [guestToken, hub, demoMode, slug, welcomeToken, text]);

  const loadWishes = useCallback(async () => {
    if (demoMode || !slug || !welcomeToken || !hub) return;
    setWishesLoading(true);
    try {
      const items = await welcomeApi.listPublicWishes?.(slug, welcomeToken);
      setWishes(Array.isArray(items) ? items : []);
    } catch {
      setWishes([]);
    } finally {
      setWishesLoading(false);
    }
  }, [demoMode, slug, welcomeToken, hub]);

  useEffect(() => {
    void loadWishes();
  }, [loadWishes]);

  const loadMemories = useCallback(async (page = 0) => {
    if (demoMode || !slug || !welcomeToken || !hub?.memoriesEnabled) return;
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
  }, [demoMode, slug, welcomeToken, hub?.memoriesEnabled]);

  useEffect(() => {
    void loadMemories();
  }, [loadMemories]);

  useEffect(() => () => {
    searchAbortRef.current?.abort();
  }, []);

  const parsedContent = useMemo(() => {
    if (hub?.parsedContent) return hub.parsedContent;
    if (!hub || !hub.contentJson) return {};
    return safeJson(hub.contentJson) || {};
  }, [hub]);

  const menuState = useMemo(() => normalizeEventMenu(parsedContent.eventMenuV1), [parsedContent]);
  const hasMenu = menuState.enabled && menuState.items.some((item) => item.enabled !== false && (item.nameKm?.trim() || item.nameEn?.trim()));
  const hasSchedule = useMemo(() => {
    if (parsedContent.showSchedule === false || parsedContent.enabledSections?.schedule === false) return false;
    const hasFlat = Array.isArray(parsedContent.schedule) && parsedContent.schedule.some((row) => row?.enabled !== false);
    const hasDays = Array.isArray(parsedContent.programDays)
      && parsedContent.programDays.some((day) => day?.enabled !== false && (Array.isArray(day.items) ? day.items.some((i) => i?.enabled !== false) : true));
    return hasFlat || hasDays;
  }, [parsedContent]);
  const mapHref = safeDirections(hub?.googleMapUrl || parsedContent?.googleMapUrl);

  const giftAccounts = useMemo(() => {
    if (Array.isArray(parsedContent.gift) && parsedContent.gift.length > 0) return parsedContent.gift;
    const out = [];
    if (parsedContent.khqrDollar?.qrUrl || parsedContent.khqrDollar?.accountNumber) {
      out.push({
        id: 'khqr-dollar',
        currency: 'USD',
        bank: parsedContent.khqrDollar.bankName || 'KHQR USD',
        account: parsedContent.khqrDollar.accountName || '',
        number: parsedContent.khqrDollar.accountNumber || '',
        note: parsedContent.khqrDollar.note || 'USD ($)',
        qrImage: parsedContent.khqrDollar.qrUrl || '',
      });
    }
    if (parsedContent.khqrRiel?.qrUrl || parsedContent.khqrRiel?.accountNumber) {
      out.push({
        id: 'khqr-riel',
        currency: 'KHR',
        bank: parsedContent.khqrRiel.bankName || 'KHQR KHR',
        account: parsedContent.khqrRiel.accountName || '',
        number: parsedContent.khqrRiel.accountNumber || '',
        note: parsedContent.khqrRiel.note || 'KHR (៛)',
        qrImage: parsedContent.khqrRiel.qrUrl || '',
      });
    }
    if (!out.length && (parsedContent.qrGiftUrl || parsedContent.bankAccountNumber)) {
      out.push({
        id: 'gift-primary',
        bank: parsedContent.bankName || 'Bank Transfer',
        account: parsedContent.bankAccountName || '',
        number: parsedContent.bankAccountNumber || '',
        qrImage: parsedContent.qrGiftUrl || '',
      });
    }
    return out;
  }, [parsedContent]);

  const lookupMode = String(hub?.seatLookupMode || 'VERIFIED').toUpperCase();
  const isNameSearchMode = lookupMode === 'NAME_ONLY';
  const isSeatSearchDisabled = lookupMode === 'DISABLED';

  const visibleTabs = useMemo(() => (
    PORTAL_TABS.filter((tab) => {
      if (tab.id === 'program' && !hasSchedule) return false;
      if (tab.id === 'menu' && !hasMenu) return false;
      if (tab.id === 'memories' && hub && !hub.memoriesEnabled) return false;
      return true;
    })
  ), [hasSchedule, hasMenu, hub]);

  const activeTab = visibleTabs.some(tab => tab.id === selectedTab) ? selectedTab : 'seat';
  const memoryAlbums = [...new Set(memories.map(item => item.albumName).filter(Boolean))];
  const memoryPhotos = memories.filter(item => !memoryAlbum || item.albumName === memoryAlbum).map(item => ({
    ...item, src: memoryApi.publicContentUrl(slug, item.id, welcomeToken), alt: item.caption || '',
  }));

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('tab', tabId);
      nextUrl.searchParams.set('lang', lang);
      window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}`);
    }
  };

  // Navigate to dedicated guest-specific URL when a match yields a token
  const navigateToGuestMatch = useCallback((matchRes) => {
    const token = matchRes?.match?.guestPortalToken;
    if (!token) return;
    if (demoMode) {
      navigate(`/templates/${encodeURIComponent(templateId || 'khmer-celestial')}/welcome/guest/${encodeURIComponent(token)}?tab=${activeTab}&lang=${lang}`, { replace: true });
    } else if (slug && welcomeToken) {
      navigate(`/g/${encodeURIComponent(slug)}/guest/${encodeURIComponent(token)}?w=${encodeURIComponent(welcomeToken)}&tab=${activeTab}&lang=${lang}`, { replace: true });
    }
  }, [demoMode, templateId, slug, welcomeToken, activeTab, lang, navigate]);

  const performSmartSearch = useCallback(async (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (countMeaningfulChars(trimmed) < 2) {
      searchAbortRef.current?.abort();
      setSearchingSeat(false);
      setSeatError('');
      setSeatResult(null);
      return;
    }

    if (demoMode) {
      setSeatError('');
      setSeatResult(searchDemoGuests(trimmed));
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
      if (gen === searchGenerationRef.current) setSearchingSeat(false);
    }
  }, [demoMode, slug, welcomeToken, text]);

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
    }, demoMode ? 100 : 240);
    return () => clearTimeout(timer);
  }, [hub, demoMode, isNameSearchMode, seatQuery, seatResult?.status, pendingCandidate, performSmartSearch]);

  async function selectCandidate(candidate, proofCode = '') {
    if (!candidate?.candidateRef) return;
    if (demoMode) {
      const resolved = resolveDemoGuestByToken(candidate.candidateRef);
      if (resolved) {
        const res = { status: 'MATCHED', seatLookupMode: 'NAME_ONLY', candidates: [], match: resolved.match, floorPlan: resolved.floorPlan };
        setPendingCandidate(null);
        setSeatResult(res);
        setGuestRsvpStatus(resolved.rsvpStatus);
        navigateToGuestMatch(res);
      }
      return;
    }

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
        if (res.status === 'MATCHED') navigateToGuestMatch(res);
      }
    } catch {
      if (gen !== searchGenerationRef.current) return;
      setSeatError(text('Could not retrieve table assignment. Please try again.', 'មិនអាចទាញយកព័ត៌មានតុបានទេ។ សូមព្យាយាមម្ដងទៀត។'));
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
      if (res.status === 'MATCHED') {
        setVerificationCode('');
        navigateToGuestMatch(res);
      }
    } catch {
      setSeatError(text('Seat lookup is unavailable. Try again shortly or ask at the welcome desk.', 'មិនអាចស្វែងរកតុបានទេ។ សូមព្យាយាមម្ដងទៀត ឬសួរនៅតុស្វាគមន៍។'));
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
    setGuestRsvpStatus(null);
    setSeatError('');
    setSearchingSeat(false);
    if (guestToken) {
      if (demoMode) {
        navigate(`/templates/${encodeURIComponent(templateId || 'khmer-celestial')}/welcome?tab=seat&lang=${lang}`, { replace: true });
      } else if (slug && welcomeToken) {
        navigate(`/welcome/${encodeURIComponent(slug)}?w=${encodeURIComponent(welcomeToken)}&tab=seat&lang=${lang}`, { replace: true });
      }
    }
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }

  async function handleSubmitWish(event) {
    event.preventDefault();
    if (!wishName.trim() || !wishMessage.trim() || wishSubmitting) return;
    if (demoMode) {
      setWishes((prev) => [
        { id: `demo-${Date.now()}`, guestName: wishName.trim(), message: wishMessage.trim(), submittedAt: new Date().toISOString().slice(0, 10) },
        ...prev,
      ]);
      setWishName('');
      setWishMessage('');
      setWishFeedback(text('Demo wish preview added below!', 'បានបន្ថែមពាក្យជូនពរគំរូនៅខាងក្រោម!'));
      return;
    }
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
          text('Could not send wish right now. Please try again.', 'មិនអាចផ្ញើសារជូនពរបានទេនៅពេលនេះ។ សូមព្យាយាមម្ដងទៀត។')
      );
    } finally {
      setWishSubmitting(false);
    }
  }

  async function handleGuestMemoryUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length || demoMode) return;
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
            <p>{text('Opening Event Guest Portal…', 'កំពុងបើកទំព័រស្វាគមន៍ភ្ញៀវ…')}</p>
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

  const coupleNames = en
    ? [hub.groomNameEn || hub.groomName || hub.hostName, hub.brideNameEn || hub.brideName || hub.partnerName].filter(Boolean).join(' & ')
    : [hub.groomName || hub.hostName, hub.brideName || hub.partnerName].filter(Boolean).join(' & ');
  const candidates = seatResult?.status === 'CANDIDATES' ? seatResult.candidates || [] : [];

  const variant = ceremonyVariant(hub.templateId || parsedContent.templateCode || templateId);
  const matchingGuest = seatResult?.status === 'MATCHED' && Boolean(seatResult.match);
  const themeStyle = ceremonyTheme(variant);
  const serviceNavigation = (
    <nav className="welcome-tab-rail" role="tablist" aria-label={text('Guest Portal Sections', 'មុខងារទំព័រភ្ញៀវ')}
          onKeyDown={event => {
            const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
            if (!keys.includes(event.key)) return;
            event.preventDefault();
            const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
            const current = tabs.indexOf(document.activeElement);
            const delta = event.key === 'ArrowLeft' ? -1 : 1;
            const target = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 :
              (current + delta + tabs.length) % tabs.length;
            tabs[target]?.focus();
            tabs[target]?.click();
          }}>
          {visibleTabs.map((tab) => {
            const TabIcon = tab.Icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`welcome-tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                aria-controls={selected ? `welcome-panel-${tab.id}` : undefined}
                className={`welcome-tab-pill ${selected ? 'is-active' : ''}`}
                onClick={() => handleSelectTab(tab.id)}
              >
                <TabIcon size={16} aria-hidden="true" />
                <span>{en ? tab.en : tab.km}</span>
              </button>
            );
          })}
        </nav>
  );

  return (
    <main className="welcome-hub-page" lang={lang} data-ceremony={variant} data-personal={matchingGuest || undefined} style={themeStyle}>
      <div className="welcome-hub-shell">
        {demoMode && (
          <div className="welcome-demo-banner" role="note">
            <span>
              {text(
                `Demo Guest Portal (${hub.templateName}) — Try searching "សុខ" or "Sok Vanna"`,
                `ទំព័រគំរូភ្ញៀវ (${hub.templateName}) — សាកល្បងវាយ "សុខ" ឬ "Sok Vanna"`
              )}
            </span>
            <button type="button" onClick={() => navigate(`/templates/${encodeURIComponent(templateId || 'khmer-celestial')}/preview`)}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{text('Back to Template', 'ត្រឡប់ទៅធៀបការ')}</span>
            </button>
          </div>
        )}

        <motion.header
          id="welcome-top"
          className="welcome-hero-card"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="welcome-hero-topbar">
            <BrandLogo variant="invitation" className="welcome-brand" />
            <div className="welcome-lang-bar" role="group" aria-label="Language">
              <button type="button" aria-pressed={lang === 'km'} onClick={() => setLang('km')}>ខ្មែរ</button>
              <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            </div>
          </div>

          {hub.portraitUrl && !matchingGuest && (
            <div className="welcome-portrait-ring">
              <img src={hub.portraitUrl} alt="" width="160" height="180" />
            </div>
          )}

          <div className="welcome-heading">
            <p className="welcome-kicker">
              {matchingGuest ? text('Wedding Companion', 'ព័ត៌មានពិធីមង្គលការ') :
                text('Welcome to our wedding', 'សូមស្វាគមន៍មកកាន់ពិធីមង្គលការរបស់យើងខ្ញុំ')}
            </p>
            <h1 className="welcome-title">{coupleNames || hub.title}</h1>
            {coupleNames && hub.title && !demoMode && <p className="welcome-subtitle">{hub.title}</p>}
          </div>

          <div className="welcome-meta-row">
            {hub.eventDate && (
              <span className="welcome-meta-pill">
                <CalendarDays size={15} aria-hidden="true" />
                <time dateTime={hub.eventDate}>{formatEventDate(hub.eventDate, en)}</time>
              </span>
            )}
            {(en ? (hub.venueNameEn || hub.venueName) : hub.venueName) && (
              <span className="welcome-meta-pill">
                <MapPin size={15} aria-hidden="true" />
                <span>{en ? (hub.venueNameEn || hub.venueName) : hub.venueName}</span>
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

        {(matchingGuest || activeTab !== 'seat') && serviceNavigation}

        {/* TAB 1 — Your Seat & Smart Name Lookup */}
        {activeTab === 'seat' && (
          <section
            id="welcome-panel-seat"
            role="tabpanel"
            aria-labelledby="welcome-tab-seat"
            className="welcome-section-card welcome-section-card--featured"
          >
            {isSeatSearchDisabled ? (
              <div className="welcome-empty-muted">
                <p>{text('Public seat lookup is disabled for this event. Please check with the reception hosts.', 'ការស្វែងរកតុសាធារណៈត្រូវបានបិទ។ សូមសាកសួរក្រុមការងារទទួលភ្ញៀវ។')}</p>
              </div>
            ) : (
              <>
                <div className="welcome-section-head">
                  <h2 id="welcome-seats-title">
                    {seatResult?.status === 'MATCHED' && seatResult.match
                      ? text('Your Table & Seat', 'ទីតាំងអង្គុយរបស់អ្នក')
                      : text('Find Your Seat', 'ស្វែងរកកន្លែងអង្គុយ')}
                  </h2>
                  {seatResult?.status !== 'MATCHED' && (
                    <p>
                      {isNameSearchMode
                        ? text(
                            'Enter the name on your invitation to find your table and seat.',
                            'សូមបញ្ចូលឈ្មោះរបស់អ្នក ដើម្បីស្វែងរកតុ និងកៅអីដែលបានរៀបចំជូន។'
                          )
                        : text(
                            'Enter your full invitation name and the last 4 digits of your phone number or your invitation code.',
                            'សូមបញ្ចូលឈ្មោះពេញ និងលេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ឬកូដអញ្ជើញពេញ។'
                          )}
                    </p>
                  )}
                </div>

                {isNameSearchMode ? (
                  <div className="welcome-smart-search">
                    {seatResult?.status !== 'MATCHED' && !pendingCandidate && (
                      <form className="welcome-search-box" onSubmit={event => {
                        event.preventDefault();
                        void performSmartSearch(seatQuery);
                      }}>
                        <label className="welcome-search-label" htmlFor="welcome-smart-name-input">
                          {text('Guest name', 'ឈ្មោះភ្ញៀវ')}
                        </label>
                        <div className="welcome-search-input-wrap">
                          <Search size={18} className="welcome-search-icon" aria-hidden="true" />
                          <input
                            id="welcome-smart-name-input"
                            ref={searchInputRef}
                            type="search"
                            autoComplete="name"
                            maxLength={120}
                            value={seatQuery}
                            placeholder={text('Enter your name...', 'បញ្ចូលឈ្មោះរបស់អ្នក...')}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setSeatQuery(nextVal);
                              searchAbortRef.current?.abort();
                              searchGenerationRef.current += 1;
                              setSearchingSeat(false);
                              setSeatResult(null);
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
                        <button type="submit" className="welcome-btn-primary welcome-search-submit"
                          disabled={searchingSeat || countMeaningfulChars(seatQuery) < 2}>
                          {searchingSeat ? text('Searching…', 'កំពុងស្វែងរក…') : text('Find My Name', 'ស្វែងរកឈ្មោះរបស់ខ្ញុំ')}
                        </button>
                        {seatQuery.trim() && countMeaningfulChars(seatQuery.trim()) < 2 && (
                          <p className="welcome-search-hint">
                            {text('Enter at least 2 characters to search.', 'សូមវាយយ៉ាងតិច ២ តួអក្សរដើម្បីស្វែងរក។')}
                          </p>
                        )}
                      </form>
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
                          aria-label={text('Matching guests', 'បញ្ជីឈ្មោះភ្ញៀវដែលត្រូវគ្នា')}
                          className="welcome-candidates"
                          initial={reduced ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        >
                          {candidates.map((cand) => (
                            <li key={cand.candidateRef}>
                              <button
                                type="button"
                                className="welcome-candidate-btn"
                                onClick={() => void selectCandidate(cand)}
                              >
                                <div className="welcome-candidate-info">
                                  <strong>{cand.displayName}</strong>
                                  {cand.hint && <span>{cand.hint}</span>}
                                </div>
                                <ChevronRight size={17} className="welcome-candidate-arrow" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>

                    {seatResult?.status === 'NO_MATCH' && !pendingCandidate && (
                      <div className="welcome-empty-seat-state" role="status">
                        <p>{text('No matching guest found for your search.', 'រកមិនឃើញឈ្មោះរបស់អ្នកទេ។')}</p>
                        <small>{text('Try searching a shorter name, or check both Khmer and English spellings.', 'សូមសាកល្បងវាយឈ្មោះខ្លី ឬសាកល្បងទាំងភាសាខ្មែរ និងអង់គ្លេស។')}</small>
                      </div>
                    )}

                    {pendingCandidate && (
                      <form className="welcome-verify-panel" onSubmit={runVerifiedSeatSearch}>
                        <p>
                          <strong>{pendingCandidate.displayName}</strong> —{' '}
                          {text('Multiple guests share this name. Enter the last 4 digits of your phone number or invitation code:', 'មានភ្ញៀវឈ្មោះដូចគ្នា។ សូមបញ្ចូលលេខទូរស័ព្ទ ៤ ខ្ទង់ចុងក្រោយ ឬកូដអញ្ជើញ៖')}
                        </p>
                        <div className="welcome-verify-row">
                          <input
                            type="text"
                            required
                            value={verificationCode}
                            placeholder={text('Last 4 digits or invite code', 'លេខ ៤ ខ្ទង់ ឬកូដអញ្ជើញ')}
                            onChange={(e) => setVerificationCode(e.target.value)}
                          />
                          <button type="submit" className="welcome-btn-primary" disabled={searchingSeat}>
                            {text('Verify & Open Seat', 'ផ្ទៀងផ្ទាត់')}
                          </button>
                          <button type="button" className="welcome-btn-secondary" onClick={resetSeatSearch}>
                            {text('Back', 'ត្រឡប់')}
                          </button>
                        </div>
                        {seatResult?.status === 'VERIFICATION_FAILED' && (
                          <p className="welcome-error-copy" role="alert">
                            {text('Verification did not match. Please try again or ask the hosts.', 'ការផ្ទៀងផ្ទាត់មិនត្រឹមត្រូវទេ។')}
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                ) : (
                  seatResult?.status !== 'MATCHED' && (
                    <form className="welcome-verified-form" onSubmit={runVerifiedSeatSearch}>
                      <input
                        ref={searchInputRef}
                        type="text"
                        required
                        aria-label={text('Full guest name', 'ឈ្មោះភ្ញៀវពេញ')}
                        value={seatQuery}
                        placeholder={text('Enter your invitation name...', 'បញ្ចូលឈ្មោះក្នុងធៀបអញ្ជើញ...')}
                        onChange={(e) => setSeatQuery(e.target.value)}
                      />
                      <input
                        type="text"
                        required
                        aria-label={text('Phone last 4 digits or invitation code', 'លេខទូរស័ព្ទ ៤ ខ្ទង់ ឬកូដអញ្ជើញ')}
                        value={verificationCode}
                        placeholder={text('Phone last 4 digits or invite code', 'លេខទូរស័ព្ទ ៤ ខ្ទង់ ឬកូដអញ្ជើញ')}
                        onChange={(e) => setVerificationCode(e.target.value)}
                      />
                      <button type="submit" className="welcome-btn-primary" disabled={searchingSeat}>
                        <Search size={16} aria-hidden="true" />
                        <span>{searchingSeat ? text('Checking…', 'កំពុងស្វែងរក…') : text('Find My Seat', 'ស្វែងរកតុរបស់ខ្ញុំ')}</span>
                      </button>
                      {(seatResult?.status === 'VERIFICATION_FAILED' || seatResult?.status === 'VERIFICATION_REQUIRED') && (
                        <p className="welcome-error-copy" role="alert">
                          {text('Please verify your exact invitation name and phone/code.', 'សូមពិនិត្យឈ្មោះ និងលេខទូរស័ព្ទ ៤ ខ្ទង់ឱ្យបានត្រឹមត្រូវ។')}
                        </p>
                      )}
                    </form>
                  )
                )}

                {seatResult?.status === 'MATCHED' && seatResult.match && (
                  <motion.div
                    className="welcome-match-container"
                    initial={reduced ? false : { opacity: 0, y: 10, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={reduced ? { duration: 0 } : { duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                  >
                    <div className="seat-match-banner" role="status">
                      <div className="seat-match-header-row">
                        <div className="seat-match-greeting">
                          <CheckCircle2 size={18} aria-hidden="true" />
                          <span>
                            {text('Welcome,', 'សូមស្វាគមន៍')} <strong>{en ? seatResult.match.guestDisplayNameEn || seatResult.match.guestDisplayName : seatResult.match.guestDisplayName}</strong>
                          </span>
                        </div>
                        {guestRsvpStatus && (
                          <span className="seat-rsvp-pill">
                            {text('RSVP:', 'ការចូលរួម៖')} {rsvpStatusLabel(guestRsvpStatus, en)}
                          </span>
                        )}
                      </div>

                      {seatResult.match.assigned ? (
                        <div className="seat-card-grid">
                          <div className="seat-card-metric">
                            <small>{text('Table', 'តុ')}</small>
                            <strong>{seatResult.match.tableLabel || seatResult.match.tableName}</strong>
                          </div>
                          {seatResult.match.seatLabel && (
                            <div className="seat-card-metric">
                              <small>{text('Seat', 'កៅអី')}</small>
                              <strong>{seatResult.match.seatLabel}</strong>
                            </div>
                          )}
                          {(en ? (seatResult.match.zoneEn || seatResult.match.directionEn) : (seatResult.match.zoneKm || seatResult.match.directionKm)) && (
                            <div className="seat-card-metric seat-card-metric--wide">
                              <small>{text('Location', 'ទីតាំង')}</small>
                              <strong>{en ? (seatResult.match.zoneEn || seatResult.match.directionEn) : (seatResult.match.zoneKm || seatResult.match.directionKm)}</strong>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="seat-match-unassigned">
                          {text(
                            'Your table has not been assigned yet. Please check with our hosts at the reception desk.',
                            'មិនទាន់មានការរៀបចំតុសម្រាប់លោកអ្នកនៅឡើយទេ។ សូមសាកសួរក្រុមការងារនៅតុទទួលភ្ញៀវ។'
                          )}
                        </p>
                      )}

                      {seatResult.match.assigned && (en ? seatResult.match.directionEn : seatResult.match.directionKm) && (
                        <p className="seat-direction-line">
                          <MapPin size={15} aria-hidden="true" />
                          <span>{en ? seatResult.match.directionEn : seatResult.match.directionKm}</span>
                        </p>
                      )}

                      <div className="seat-match-actions">
                        <button type="button" className="welcome-btn-match-ghost" onClick={resetSeatSearch}>
                          <RotateCcw size={15} aria-hidden="true" />
                          <span>{text('Search another name', 'ស្វែងរកឈ្មោះផ្សេង')}</span>
                        </button>
                      </div>
                    </div>

                    {seatResult.match.assigned && seatResult.floorPlan?.tables?.length > 0 && (
                      <InteractiveFloorPlan
                        floorPlan={seatResult.floorPlan}
                        matchedTableId={seatResult.match.tableId}
                        matchedTableName={seatResult.match.tableName}
                        guestSeatLabel={seatResult.match.seatLabel}
                        english={en}
                      />
                    )}
                  </motion.div>
                )}
              </>
            )}
          </section>
        )}

        {!matchingGuest && activeTab === 'seat' && serviceNavigation}

        {/* TAB 2 — Two-Day Wedding Programme */}
        {activeTab === 'program' && hasSchedule && (
          <section
            id="welcome-panel-program"
            role="tabpanel"
            aria-labelledby="welcome-tab-program"
            className="welcome-section-card"
          >
            <div className="welcome-section-head">
              <h2>{text('Wedding Programme', 'កម្មវិធីមង្គលការ')}</h2>
            </div>
            <ProgramTimeline
              content={{ ...parsedContent, eventDate: hub.eventDate, languageMode: en ? 'EN' : 'KH' }}
              english={en}
              naturalTime
              dayPicker
            />
          </section>
        )}

        {/* TAB 3 — Food & Drinks Menu */}
        {activeTab === 'menu' && hasMenu && (
          <section
            id="welcome-panel-menu"
            role="tabpanel"
            aria-labelledby="welcome-tab-menu"
            className="welcome-section-card welcome-menu-card"
          >
            <InvitationMenuSection
              content={{ ...parsedContent, languageMode: en ? 'EN' : 'KH' }}
              english={en}
              variant="editorial"
            />
          </section>
        )}

        {/* TAB 4 — Gift / KHQR (Strictly Type B, never mixed with Event Access QR) */}
        {activeTab === 'gift' && (
          <section
            id="welcome-panel-gift"
            role="tabpanel"
            aria-labelledby="welcome-tab-gift"
            className="welcome-section-card"
          >
            <div className="welcome-section-head">
              <span className="welcome-section-eyebrow">
                <Gift size={15} aria-hidden="true" />
                <span>{text('Wedding Gift / KHQR', 'ចងដៃ / អំណោយ')}</span>
              </span>
              <h2>{text('Send a Wedding Gift', 'ចងដៃ / អំណោយ')}</h2>
              <p>
                {parsedContent.giftNote ||
                  text(
                    'Your presence and blessings are our greatest gift. If you wish to send a blessing gift, please scan the official bank QR below.',
                    'វត្តមាន និងពរជ័យដ៏មានតម្លៃរបស់លោកអ្នក គឺជាអំណោយដ៏ថ្លៃថ្លាបំផុត។'
                  )}
              </p>
            </div>

            {giftAccounts.length > 0 ? (
              <TemplateGift content={{ ...parsedContent, gift: giftAccounts, languageMode: en ? 'en' : 'km' }} />
            ) : (
              <div className="welcome-gift-cards">
                <div className="welcome-gift-placeholder">
                  <Gift size={28} aria-hidden="true" />
                  <p>
                    {text(
                      'The hosts have not uploaded a bank KHQR code yet. Gifts can be presented directly at the reception.',
                      'ម្ចាស់កម្មវិធីមិនទាន់បានបញ្ចូលកូដ KHQR ធនាគារនៅឡើយទេ។'
                    )}
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 5 — Wedding Wishes */}
        {activeTab === 'wishes' && (
          <section
            id="welcome-panel-wishes"
            role="tabpanel"
            aria-labelledby="welcome-tab-wishes"
            className="welcome-section-card"
          >
            <div className="welcome-section-head">
              <span className="welcome-section-eyebrow">
                <Heart size={15} aria-hidden="true" />
                <span>{text('Guest Blessings', 'ពាក្យជូនពរ')}</span>
              </span>
              <h2>{text('Wedding Wishes', 'ពាក្យជូនពរ')}</h2>
              <p>
                {text(
                  'Leave a blessing for the couple or read approved messages from family and friends.',
                  'ផ្ញើពាក្យជូនពរជូនគូស្វាមីភរិយាថ្មី ឬអានពាក្យជូនពរពីភ្ញៀវកិត្តិយស។'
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
                  <span>{wishSubmitting ? text('Sending…', 'កំពុងផ្ញើ…') : text('Send Wish', 'ផ្ញើពាក្យជូនពរ')}</span>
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
        )}

        {/* TAB 6 (FINAL) — Wedding Memories Gallery */}
        {activeTab === 'memories' && hub.memoriesEnabled && (
          <section
            id="welcome-panel-memories"
            role="tabpanel"
            aria-labelledby="welcome-tab-memories"
            className="welcome-section-card"
          >
            {demoMode ? (
              <div className="welcome-memories-empty">
                <Camera size={32} aria-hidden="true" />
                <h2>{text('Wedding Memories', 'អនុស្សាវរីយ៍')}</h2>
                <p>{text('Photos will appear here when the couple shares an album.', 'រូបថតនឹងបង្ហាញនៅទីនេះ ពេលគូស្វាមីភរិយាចែករំលែកអាល់ប៊ុម។')}</p>
              </div>
            ) : (
              <>
                <div className="welcome-section-head">
                  <span className="welcome-section-eyebrow">
                    <Camera size={15} aria-hidden="true" />
                    <span>{text('Photo Moments', 'កម្រងរូបភាព')}</span>
                  </span>
                  <h2>{text('Our Wedding Memories', 'អនុស្សាវរីយ៍នៃថ្ងៃពិសេស')}</h2>
                  <p>
                    {text(
                      'Curated photographs from the ceremony & celebration.',
                      'រូបភាពអនុស្សាវរីយ៍ដែលត្រូវបានជ្រើសរើស និងអនុញ្ញាតដោយគូស្វាមីភរិយា។'
                    )}
                  </p>
                </div>

                {hub.guestUploadsEnabled && (
                  <div className="welcome-upload-box">
                    <strong>{text('Share your celebration photos (host-approved)', 'ចែករំលែករូបភាពអនុស្សាវរីយ៍ (រង់ចាំការអនុញ្ញាត)')}</strong>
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
                        placeholder={text('Short caption (optional)', 'ចំណងជើងខ្លី (ជាជម្រើស)')}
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
                {memoriesError && <p role="alert">{text('Could not load photos. Try again shortly.', 'មិនអាចទាញយករូបភាពបានទេ។')}</p>}
                {!memoriesLoading && !memoriesError && memories.length === 0 && (
                  <p className="welcome-empty-muted">
                    {text('Wedding memories will appear here once uploaded by the couple.', 'រូបភាពអនុស្សាវរីយ៍នឹងបង្ហាញនៅទីនេះបន្ទាប់ពីគូស្វាមីភរិយាបង្ហោះរួច។')}
                  </p>
                )}
                {memories.length > 0 && (
                  <>
                    {memoryAlbums.length > 0 && <div className="welcome-memory-albums" role="group" aria-label={text('Albums', 'អាល់ប៊ុម')}>
                      {['', ...memoryAlbums].map(album => <button key={album} type="button" aria-pressed={album === memoryAlbum}
                        onClick={() => setMemoryAlbum(album)}>{album || text('All photos', 'រូបថតទាំងអស់')}</button>)}
                    </div>}
                    <div className="welcome-memories-grid">
                    {memoryPhotos.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          className="welcome-memory-tile"
                          onClick={() => setLightboxIndex(index)}
                          aria-label={item.caption || text('View wedding memory', 'មើលរូបភាពអនុស្សាវរីយ៍')}
                        >
                          <img src={item.src} alt="" loading="lazy" decoding="async" />
                          {item.caption && <span>{item.caption}</span>}
                        </button>
                    ))}
                    </div>
                  </>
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
              </>
            )}
          </section>
        )}

        {/* Mandatory Protected Closing Section */}
        <MandatoryClosingSection
          content={{
            ...parsedContent,
            groom: hub.groomName,
            bride: hub.brideName,
            groomEn: hub.groomNameEn,
            brideEn: hub.brideNameEn,
            hasHostContent: !demoMode,
            isTemplateDemo: demoMode,
          }}
          english={en}
          variant={variant}
        />
      </div>

      <InvitationLightbox images={memoryPhotos} index={lightboxIndex} animatePhotos
        onIndexChange={setLightboxIndex} onClose={() => setLightboxIndex(null)} />
    </main>
  );
}
