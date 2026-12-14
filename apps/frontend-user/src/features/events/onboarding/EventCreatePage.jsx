import { safeIntroMedia } from '@/features/templates/shared/cinematicIntro';
import { feedback } from "@/shared/feedback/feedback";
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link, useBeforeUnload, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Cake,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Heart,
  Home,
  MapPin,
  PartyPopper,
  Pencil,
  Sparkles,
  Users,
  Camera,
  RefreshCw
} from "lucide-react";
import { api } from "@/shared/api/httpClient";
import { unwrap } from "@/shared/api/helpers";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { mediaService } from "@/features/invitations/api/mediaApi";
import { templateCatalogService } from "@/features/templates/api/templateCatalogApi";
import { matchesTemplateSearch } from "@/features/templates/model/catalogPolicy";
import { getTemplateIntent, clearTemplateIntent, findMatchingTemplate, templateIntentFromParams } from "@/features/templates/model/templateIntent";
import { paymentService } from "@/features/payments/paymentService";
import { packagePrice } from "@/features/marketing/model/packagePresentation";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { eventPath } from "../workspace/eventRoutes";
import { EVENT_TYPES, STYLE_LABELS, eventPayload } from "./eventFields.js";
import { validateEventForm } from "./eventCreation.js";
import { fieldStep, validateWizardStep } from "./wizardSteps";
import { generateSecureUuid } from "@/shared/utils/uuid";
import EventFields from "./EventFields.jsx";
import EventPhotoUpload from "./EventPhotoUpload.jsx";
import TemplateFirstPageStage from "@/features/templates/components/TemplateFirstPageStage";
import "@/shared/styles/workspace-ui.css";
import "./EventCreatePage.css";
import './EventWizard.css';

const TYPE_ICONS = {
  WEDDING: Heart,
  ENGAGEMENT: Users,
  BIRTHDAY: Cake,
  HOUSEWARMING: Home,
  ANNIVERSARY: Sparkles,
  CORPORATE: BriefcaseBusiness,
  OTHER: PartyPopper
};

function readSetup(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key));
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const form = value.form && typeof value.form === "object" && !Array.isArray(value.form)
      ? Object.fromEntries(Object.entries(value.form).filter(([, item]) => typeof item === "string")) : {};
    return { ...value, form };
  } catch { return {}; }
}

function mergeSetupJson(raw, values) {
  const parsed = raw ? JSON.parse(raw) : {};
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Existing setup data cannot be safely updated. Open the saved event workspace.");
  return JSON.stringify({ ...parsed, ...values });
}

export default function EventCreatePage() {
  const { user, authStatus } = useAuth();
  const token = useAuthStore(state => state.accessToken);
  // A new authority gets a new component lifetime before its private UI can paint.
  if (user?.id == null) return null;
  return <EventCreateSession key={JSON.stringify([user.id, token, authStatus])} user={user} />;
}

function EventCreateSession({ user }) {
  const uiCopy = useUiCopy();
  const en = useLanguageStore(state => state.lang) === "en";
  const copy = (kh, english) => en ? english : kh;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const hasUrlTemplate = ["template", "templateCode", "templateId", "tpl"].some(name => searchParams.has(name));
  const urlTemplateKey = templateIntentFromParams(searchParams);
  const [initialRequestedKey] = useState(() => hasUrlTemplate ? (urlTemplateKey || "") : (getTemplateIntent() || ""));
  const initialIntentKey = useRef(initialRequestedKey);
  const intentConsumed = useRef(false);
  const intentTemplate = useRef(null);
  const clearUrlIntent = useCallback(() => {
    if (!hasUrlTemplate) return;
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      for (const name of ["template", "templateCode", "templateId", "tpl"]) next.delete(name);
      return next;
    }, { replace: true });
  }, [hasUrlTemplate, setSearchParams]);

  const storageKey = `koupreng.onboarding.${user?.id}`;
  const formId = useId();
  const [initial] = useState(() => readSetup(storageKey));
  const [type, setType] = useState(EVENT_TYPES.some(row => row[0] === initial.type) ? initial.type : "WEDDING");
  const [style, setStyle] = useState(initial.style || "");
  const [language, setLanguage] = useState(initial.language || (en ? "EN" : "KH"));
  const [price, setPrice] = useState(initial.price || "ALL");
  const [templateId, setTemplateId] = useState(initialRequestedKey || (hasUrlTemplate ? "" : initial.templateId) || "");
  const [form, setForm] = useState(initial.form || {});
  const [requestId] = useState(() => /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(initial.requestId || "") ? initial.requestId : generateSecureUuid());
  const [catalog, setCatalog] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [intentNotice, setIntentNotice] = useState(hasUrlTemplate && !urlTemplateKey ? "invalid" : "");
  const [recommendations, setRecommendations] = useState([]);
  const [browsingDesigns, setBrowsingDesigns] = useState(false);
  const [designSearch, setDesignSearch] = useState("");
  const [accessRetry, setAccessRetry] = useState(0);
  const [accessState, setAccessState] = useState(null);
  const access = accessState?.source === recommendations && accessState?.attempt === accessRetry ? accessState.values : {};
  const accessFailures = accessState?.source === recommendations && accessState?.attempt === accessRetry ? accessState.failures : [];
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [recommendationError, setRecommendationError] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);
  const [photoFocalPoint, setPhotoFocalPoint] = useState(["top", "center", "bottom"].includes(initial.photoFocalPoint) ? initial.photoFocalPoint : "center");
  const [photoError, setPhotoError] = useState("");
  const [upload, setUpload] = useState(null);
  const [pendingEventId, setPendingEventId] = useState(() => /^[1-9]\d*$/.test(String(initial.pendingEventId || "")) ? initial.pendingEventId : null);
  const [currentStep, setCurrentStep] = useState(() => [1, 2, 3, 4, 5].includes(initial.currentStep) ? initial.currentStep : 1);
  const [createAttempt, setCreateAttempt] = useState(initial.createAttempt && typeof initial.createAttempt === "object" && initial.createAttempt.clientRequestId === requestId ? initial.createAttempt : null);
  const [creationMode, setCreationMode] = useState(initial.creationMode === "draft" ? "draft" : "create");
  const [pendingVerified, setPendingVerified] = useState(false);
  const active = useRef(false);
  const requestController = useRef(null);
  const [authority] = useState(() => {
    const state = useAuthStore.getState();
    return { userId: state.user?.id, token: state.accessToken, status: state.authStatus };
  });
  const isCurrent = () => {
    const state = useAuthStore.getState();
    return active.current && state.user?.id === authority.userId && state.accessToken === authority.token && state.authStatus === authority.status;
  };
  useLayoutEffect(() => {
    active.current = true;
    const controller = new AbortController();
    requestController.current = controller;
    const unsubscribe = useAuthStore.subscribe(state => {
      if (state.user?.id !== authority.userId || state.accessToken !== authority.token || state.authStatus !== authority.status) {
        active.current = false;
        controller.abort();
      }
    });
    return () => { active.current = false; controller.abort(); unsubscribe(); };
  }, [authority]);
  const draftRestoredHasDetails = Boolean(initial.form && Object.keys(initial.form).length > 0);
  const needsCoverReselection = draftRestoredHasDetails && !photoFile && !pendingEventId;
  const coverReselectionNotice = copy(
    "រូបថតមិនត្រូវបានរក្សាទុកក្នុងព្រាងនៃកម្មវិធីរុករកទេ។ សូមជ្រើសរើសរូបថតគម្របមុនបង្កើតកម្មវិធី។",
    "Photos are not stored in browser session drafts. Please select a cover photo before creating."
  );

  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const submitting = useRef(false);
  const saved = useRef(false);
  const templateSection = useRef(null);
  const step1Ref = useRef(null);
  const step2Ref = useRef(null);
  const step3Ref = useRef(null);
  const step4Ref = useRef(null);
  const dirty = Object.values(form).some(value => !!value);
  const [focusRequest, setFocusRequest] = useState(null);
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const target = document.getElementById(focusRequest.id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ behavior: "instant", block: focusRequest.block });
  }, [focusRequest]);

  const scrollToStep = (stepNumber, id) => {
    setCurrentStep(stepNumber);
    setFocusRequest({
      id: id || ["step-1-type", "step-2-details", "step-3-schedule", "step-4-design", "step-5-review"][stepNumber - 1],
      block: id ? "center" : "start",
    });
  };

  useEffect(() => {
    if (hasUrlTemplate && !urlTemplateKey) { clearTemplateIntent(); clearUrlIntent(); }
  }, [hasUrlTemplate, urlTemplateKey, clearUrlIntent]);

  useBeforeUnload(event => { if (dirty && !saved.current) { event.preventDefault(); event.returnValue = ""; } });

  const persistSetup = (overrides = {}) => {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ type, style, language, price, templateId, form, requestId, pendingEventId, photoFocalPoint, createAttempt, creationMode, currentStep, ...overrides })
      );
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  };
  useEffect(() => {
    persistSetup();
    // Persist only this keyed session's state. Synchronous checkpoints precede network writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, type, style, language, price, templateId, form, requestId, pendingEventId, photoFocalPoint, createAttempt, creationMode, currentStep]);

  useEffect(() => {
    let active = true;
    templateCatalogService.list({ force: retry > 0 }).then(items => { if (active) { setCatalog(items); setCatalogLoaded(true); } }).catch(() => { /* Recommendations remain independently usable. */ });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (typeof templateCatalogService?.subscribe !== "function") return undefined;
    return templateCatalogService.subscribe(() => setRetry(value => value + 1));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true); setRecommendationError("");
    api.get("/v1/templates/recommendations", { skipAuth: true, params: { eventType: type, style: style || undefined, language, pricePreference: price } })
      .then(unwrap).then(rawItems => {
        if (!active) return;
        let items = (Array.isArray(rawItems) ? rawItems : [])
          .map(row => (row?.template ? row : row?.id ? { template: row, styleMatch: Boolean(row.styleMatch) } : null))
          .filter(Boolean);
        if (type !== "WEDDING") {
          const typeFiltered = items.filter(row => {
            const types = Array.isArray(row.template.supportedEventTypes) ? row.template.supportedEventTypes : [];
            const code = String(row.template.code || "").toLowerCase();
            if (types.length === 0 && code.includes("wedding")) return false;
            return true;
          });
          if (typeFiltered.length > 0) items = typeFiltered;
        }
        items = [...items].sort((a, b) => {
          const aMatch = a.styleMatch ? 1 : 0;
          const bMatch = b.styleMatch ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
          const aTypes = Array.isArray(a.template.supportedEventTypes) ? a.template.supportedEventTypes : [];
          const bTypes = Array.isArray(b.template.supportedEventTypes) ? b.template.supportedEventTypes : [];
          const aSpec = aTypes.includes(type) ? aTypes.length : Number.MAX_SAFE_INTEGER;
          const bSpec = bTypes.includes(type) ? bTypes.length : Number.MAX_SAFE_INTEGER;
          if (aSpec !== bSpec) return aSpec - bSpec;
          const aFeat = a.template.featured ? 1 : 0;
          const bFeat = b.template.featured ? 1 : 0;
          if (aFeat !== bFeat) return bFeat - aFeat;
          return (a.template.sortOrder ?? 999) - (b.template.sortOrder ?? 999);
        });
        const preferred = intentTemplate.current;
        if (preferred && preferred.supportedEventTypes?.includes(type)
            && (!preferred.supportedLanguages?.length || preferred.supportedLanguages.includes(language))
            && price === "ALL" && !items.some(row => String(row.template.id) === String(preferred.id))) {
          items = [{ template: preferred, styleMatch: true }, ...items];
        }
        setRecommendations(items);
        setTemplateId(current => {
          const target = current || (!intentConsumed.current ? initialIntentKey.current : "");
          if (!target) return "";
          const found = items.find(row => String(row.template.id) === String(target) || String(row.template.code || "").toLowerCase() === String(target).toLowerCase() || String(row.template.slug || "").toLowerCase() === String(target).toLowerCase());
          return found ? found.template.id : (items.some(row => String(row.template.id) === String(current)) ? current : "");
        });
      })
      .catch(err => { if (active) { setRecommendations([]); setRecommendationError(err.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [type, style, language, price, retry]);

  useEffect(() => {
    if (intentConsumed.current || !initialIntentKey.current) return;
    const all = [...recommendations.map(r => r.template), ...catalog].filter(Boolean);
    const match = findMatchingTemplate(all, initialIntentKey.current);
    if (match) {
      intentConsumed.current = true;
      intentTemplate.current = match;
      clearTemplateIntent();
      clearUrlIntent();
      setTemplateId(match.id);
      setPrice("ALL");
      setStyle("");
      if (Array.isArray(match.supportedEventTypes) && match.supportedEventTypes.length > 0 && !match.supportedEventTypes.includes(type)) {
        setType(match.supportedEventTypes[0]);
      }
      if (match.supportedLanguages?.length && !match.supportedLanguages.includes(language)) {
        setLanguage(match.supportedLanguages[0]);
      }
      setRecommendations(current => {
        if (current.some(r => String(r.template?.id) === String(match.id))) return current;
        return [{ template: match, styleMatch: true }, ...current];
      });
    } else if (catalogLoaded && !loading && !recommendationError) {
      intentConsumed.current = true;
      initialIntentKey.current = "";
      setTemplateId("");
      setIntentNotice("unavailable");
      clearTemplateIntent();
      clearUrlIntent();
    }
  }, [catalog, recommendations, type, language, catalogLoaded, loading, recommendationError, clearUrlIntent]);

  useEffect(() => {
    let active = true;
    const premium = recommendations.map(row => row.template).filter(template => template.premium || Number(template.price) > 0);
    Promise.allSettled(premium.map(template => paymentService.templateAccess(template.id).then(result => {
      if (typeof result?.hasAccess !== "boolean") throw new Error("Access could not be verified");
      return [template.id, result.hasAccess];
    })))
      .then(results => { if (active) setAccessState({ source: recommendations, attempt: accessRetry,
        values: Object.fromEntries(results.filter(result => result.status === "fulfilled").map(result => result.value)),
        failures: results.flatMap((result, index) => result.status === "rejected" ? [premium[index].id] : []) }); });
    return () => { active = false; };
  }, [recommendations, accessRetry]);

  const styles = [...new Set(catalog.filter(item => item.supportedEventTypes?.includes(type)).map(item => item.category))].filter(Boolean);
  const selectedTemplate = !loading && recommendations.find(row => String(row.template.id) === String(templateId))?.template;
  const allErrors = validateEventForm(form, type, { draft: submitted === "draft", en });
  const errors = Object.fromEntries(Object.entries(allErrors).filter(([key]) => submitted || touched[key]));

  const completedSteps = [];
  if (type) completedSteps.push(1);
  if (!Object.keys(validateWizardStep(form, type, 2, en)).length) completedSteps.push(2);
  if (!Object.keys(validateWizardStep(form, type, 3, en)).length) completedSteps.push(3);
  if (selectedTemplate && (!(selectedTemplate.premium || Number(selectedTemplate.price) > 0) || access[selectedTemplate.id] === true)) completedSteps.push(4);

  const getParticipantsSummary = () => {
    if (type === "WEDDING") {
      if (form.groomName && form.brideName) return `${form.groomName} & ${form.brideName}`;
      return form.groomName || form.brideName || copy("មិនទាន់បំពេញ", "Not added yet");
    }
    if (type === "ENGAGEMENT" || type === "ANNIVERSARY") {
      if (form.hostName && form.partnerName) return `${form.hostName} & ${form.partnerName}`;
      return form.hostName || form.partnerName || copy("មិនទាន់បំពេញ", "Not added yet");
    }
    return form.hostName || copy("មិនទាន់បំពេញ", "Not added yet");
  };

  const changeType = value => {
    if (pendingEventId || createAttempt) return;
    intentConsumed.current = true;
    intentTemplate.current = null;
    clearTemplateIntent();
    clearUrlIntent();
    setType(value); setTemplateId(""); setStyle(""); setTouched({}); setSubmitted(null); setError(""); setPhotoError("");
    setForm(current => {
      const next = { ...current };
      const isCoupleType = ["WEDDING", "ENGAGEMENT", "ANNIVERSARY"].includes(value);
      next.hostName = current.hostName || current.groomName || "";
      if (isCoupleType) {
        if (value === "WEDDING") {
          next.groomName = current.groomName || current.hostName || "";
          next.brideName = current.brideName || current.partnerName || "";
        } else {
          next.hostName = current.hostName || current.groomName || "";
          next.partnerName = current.partnerName || current.brideName || "";
        }
      } else {
        next.partnerName = "";
        next.groomName = "";
        next.brideName = "";
      }
      return next;
    });
  };

  const selectTemplate = id => {
    if (pendingEventId || createAttempt) return;
    intentConsumed.current = true;
    intentTemplate.current = null;
    clearTemplateIntent();
    clearUrlIntent();
    setIntentNotice("");
    setTemplateId(id);
    setBrowsingDesigns(false);
  };

  const save = async (mode, continueWithoutPhoto = false) => {
    if (submitting.current || !isCurrent()) return;
    if (pendingEventId || createAttempt) mode = creationMode;
    setSubmitted(mode); setError(""); setPhotoError("");
    const validation = pendingEventId || createAttempt ? {} : validateEventForm(form, type, { draft: mode === "draft", en });
    const firstError = Object.keys(validation)[0];
    if (firstError) {
      scrollToStep(fieldStep(firstError), `event-${firstError}`);
      return;
    }
    if (!pendingEventId && !createAttempt && selectedTemplate && (selectedTemplate.premium || Number(selectedTemplate.price) > 0) && access[selectedTemplate.id] !== true) {
      setError(copy("គំរូនេះត្រូវការសិទ្ធិប្រើប្រាស់។ សូមជ្រើសគំរូឥតគិតថ្លៃ ឬទិញសិទ្ធិជាមុន។", "This template requires access. Choose a free template or purchase access first."));
      scrollToStep(4);
      return;
    }
    if (!pendingEventId && !createAttempt && mode !== "draft" && !selectedTemplate) {
      setError(copy("សូមជ្រើសរើសគំរូសមស្របមុនបង្កើតកម្មវិធី។", "Choose a compatible template before creating your event."));
      scrollToStep(4);
      return;
    }
    submitting.current = true; setSaving(true);
    try {
      let eventId = pendingEventId;
      if (eventId && !pendingVerified) {
        const event = await invitationService.get(eventId, { signal: requestController.current.signal });
        if (!isCurrent()) return;
        if (String(event?.id) !== String(eventId) || String(event?.userId) !== String(user.id)) throw new Error(copy("មិនអាចផ្ទៀងផ្ទាត់ម្ចាស់កម្មវិធីបានទេ។ សូមបើកកម្មវិធីរបស់ខ្ញុំ។", "Event ownership could not be verified. Open My Events to recover."));
        setPendingVerified(true);
      }
      if (!eventId) {
        const details = { ...form, title: form.title.trim(), eventDate: form.eventDate || undefined, eventTime: form.eventTime || undefined };
        if (type !== "WEDDING") { details.groomName = ""; details.brideName = ""; }
        if (!["WEDDING", "ENGAGEMENT", "ANNIVERSARY"].includes(type)) details.partnerName = "";
        const designOverrides = {};
        if (photoFocalPoint && photoFocalPoint !== "center") {
          designOverrides.coverFocalPoint = photoFocalPoint;
        }
        if (selectedTemplate?.code === "event-essential" && form.storyText) details.contentJson = mergeSetupJson(details.contentJson, { messageText: form.storyText });
        if (Object.keys(designOverrides).length > 0) {
          details.designJson = mergeSetupJson(details.designJson, designOverrides);
        }
        const payload = { ...(createAttempt ? eventPayload(createAttempt, createAttempt.eventType) : { ...eventPayload(details, type), templateId: selectedTemplate?.id || undefined, languageMode: language }), visibility: "PRIVATE", clientRequestId: requestId };
        if (!EVENT_TYPES.some(row => row[0] === payload.eventType)) throw new Error(copy("សូមជ្រើសរើសប្រភេទកម្មវិធីត្រឹមត្រូវ។", "Choose a supported event type."));
        setCreateAttempt(payload); setCreationMode(mode);
        persistSetup({ createAttempt: payload, creationMode: mode });
        const event = await invitationService.create(payload, { signal: requestController.current.signal });
        if (!isCurrent()) return;
        if (!/^[1-9]\d*$/.test(String(event?.id || ""))) throw new Error(copy("ម៉ាស៊ីនមេមិនបានបញ្ជាក់កម្មវិធី។", "The server did not return an event ID. Retry safely."));
        if (event.userId != null && String(event.userId) !== String(user.id)) throw new Error(copy("មិនអាចផ្ទៀងផ្ទាត់ម្ចាស់កម្មវិធីបានទេ។", "The server returned a different event owner."));
        eventId = event.id;
        setPendingVerified(true);
        setPendingEventId(eventId);
        persistSetup({ pendingEventId: eventId, createAttempt: payload, creationMode: mode });
      }

      if (!continueWithoutPhoto && photoFile && eventId) {
        setUpload({ progress: null });
        try {
          await mediaService.uploadCover(eventId, photoFile, ({ loaded, total }) => {
            if (isCurrent() && total > 0) setUpload({ progress: Math.min(100, Math.round(loaded / total * 100)) });
          }, { signal: requestController.current.signal });
          if (!isCurrent()) return;
        } catch (uploadErr) {
          if (!isCurrent()) return;
          feedback.explain(uploadErr);
          setError(copy("បានបង្កើតកម្មវិធីរួចរាល់ ប៉ុន្តែការបញ្ចូលរូបថតមិនជោគជ័យ។ សូមចុច 'ព្យាយាមបញ្ចូលរូបថតម្ដងទៀត'។", "Event created successfully, but photo upload failed. Please click 'Retry photo upload'."));
          return;
        } finally {
          if (isCurrent()) setUpload(null);
        }
      }

      if (!isCurrent()) return;
      saved.current = true;
      clearTemplateIntent();
      try { sessionStorage.removeItem(storageKey); } catch { /* A successful backend save must still open its workspace. */ }
      feedback.success({ title: copy('បានបង្កើតកម្មវិធី', 'Event created'), description: copy('ពង្រាងឯកជនរបស់អ្នកត្រូវបានរក្សាទុក។ បន្តកែរចនាសំបុត្រអញ្ជើញ។', 'Your private draft is saved. Continue personalizing your invitation.') });
      navigate(mode === "draft" && !continueWithoutPhoto ? eventPath(eventId) : eventPath(eventId, "invitation"), { replace: true, state: { createdEvent: mode !== 'draft' } });
    } catch (err) { if (isCurrent()) {
      if (!pendingEventId && [400, 404, 422].includes(err.status)) {
        setCreateAttempt(null); persistSetup({ createAttempt: null });
        if (/template/i.test(String(err.message || ""))) {
          templateCatalogService.invalidate?.();
          setTemplateId("");
          setRetry(value => value + 1);
        }
      }
      feedback.explain(err); setError(err.message || copy("មិនអាចរក្សាទុកកម្មវិធីបានទេ។", "Could not save your event."));
    } }
    finally { if (isCurrent() && !saved.current) { submitting.current = false; setSaving(false); } }
  };

  const goToStep = target => {
    if (saving) return;
    if (target <= currentStep || pendingEventId || createAttempt) { scrollToStep(target); return; }
    for (const step of [2, 3, 4]) {
      if (step >= target) break;
      const validation = validateWizardStep(form, type, step, en);
      const first = Object.keys(validation)[0];
      if (first) {
        setTouched(current => ({ ...current, ...Object.fromEntries(Object.keys(validation).map(key => [key, true])) }));
        scrollToStep(step, `event-${first}`);
        return;
      }
      if (step === 4 && (!selectedTemplate || ((selectedTemplate.premium || Number(selectedTemplate.price) > 0) && access[selectedTemplate.id] !== true))) {
        setError(copy("សូមជ្រើសរើសគំរូដែលអ្នកមានសិទ្ធិប្រើប្រាស់។", "Choose a compatible design you have access to."));
        scrollToStep(4); return;
      }
    }
    setError(''); scrollToStep(target);
  };

  const stepsMeta = [
    { id: 1, label: copy("ប្រភេទកម្មវិធី", "Event Type"), short: copy("ប្រភេទ", "Type") },
    { id: 2, label: copy("ព័ត៌មានកម្មវិធី", "Event Essentials"), short: copy("ព័ត៌មាន", "Details") },
    { id: 3, label: copy("កាលវិភាគ និងទីកន្លែង", "Schedule & Venue"), short: copy("ទីកន្លែង", "Venue") },
    { id: 4, label: copy("គំរូសំបុត្រអញ្ជើញ", "Choose Design"), short: copy("គំរូ", "Design") },
    { id: 5, label: copy("ពិនិត្យ & បង្កើត", "Review & Create"), short: copy("ពិនិត្យ", "Review") },
  ];

  return (
    <main className="workspace-page event-create" lang={en ? "en" : "km"}>
      <Link className="event-create-back" to="/app/events">
        <ArrowLeft size={18} aria-hidden="true" />
        {copy("កម្មវិធីរបស់ខ្ញុំ", "My Events")}
      </Link>
      <header className="workspace-heading">
        <h1>{copy("បង្កើតកម្មវិធី", "Create an event")}</h1>
      </header>

      {/* Modern Accessible Multi-Step Progress Stepper */}
      <div className="event-wizard-stepper-wrap" role="region" aria-label={copy("ដំណើរការបង្កើតកម្មវិធី", "Creation progress")}>
        <div className="event-wizard-stepper-inner">
          <nav className="event-wizard-steps" aria-label={copy("ជំហានបង្កើតកម្មវិធី", "Event creation steps")}>
            {stepsMeta.map(step => {
              const isCompleted = completedSteps.includes(step.id);
              const isActive = currentStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`event-wizard-step-btn ${isActive ? "is-active" : ""} ${isCompleted ? "is-completed" : ""}`}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => goToStep(step.id)}
                  disabled={saving}
                >
                  <span className="event-wizard-step-num" aria-hidden="true">
                    {isCompleted && !isActive ? <Check size={14} strokeWidth={2.5} /> : step.id}
                  </span>
                  <span className="event-wizard-step-label" aria-hidden="true">{step.short}</span>
                  <span className="sr-only">{step.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {storageError && <p className="event-save-note" role="alert">
                {copy("កម្មវិធីរុករកមិនអាចរក្សាទុកព័ត៌មានបានទេ។ សូមកុំបិទផ្ទាំងនេះពេលរក្សាទុក។", "Keep this tab open. Refresh recovery is unavailable.")}
              </p>}

      {needsCoverReselection && currentStep > 2 && <div className="workspace-notice event-retry-banner">
        <p role="status">{coverReselectionNotice}</p>
        <button type="button" className="workspace-button" disabled={saving} onClick={() => scrollToStep(2, "event-photo-picker")}>
          {copy("ជ្រើសរើសរូបថតគម្រប", "Select cover photo")}
        </button>
      </div>}

              {pendingEventId && !saving && (
                <div className="event-retry-banner workspace-notice" role="alert">
                  <p>
                    {pendingVerified ? copy(
                      "កម្មវិធីរបស់អ្នកត្រូវបានបង្កើតរួចហើយ ប៉ុន្តែរូបថតមិនទាន់បញ្ចូលបានសម្រេច។",
                      "Your event was created, but the photo upload did not finish."
                    ) : copy("សូមផ្ទៀងផ្ទាត់កម្មវិធីដែលបានរក្សាទុក។ ជ្រើសរើសរូបថតគម្របឡើងវិញដើម្បីព្យាយាមម្ដងទៀត។", "A saved event ID needs verification. Reselect your cover photo to retry, or continue after ownership is checked.")}
                  </p>
                  <div className="event-retry-actions" style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="workspace-button primary"
                      disabled={saving}
                      onClick={() => save("create")}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>{copy("ព្យាយាមបញ្ចូលរូបថតម្ដងទៀត", "Retry photo upload")}</span>
                    </button>
                    <button
                      type="button"
                      className="workspace-button"
                      disabled={saving}
                      onClick={() => save(creationMode, true)}
                    >
                      <span>{copy("បន្តទៅកាន់សំបុត្រអញ្ជើញ", "Continue to invitation")}</span>
                    </button>
                  </div>
                </div>
              )}
              {error && (
                <div role="alert" className="workspace-notice">
                  <p>{error}</p>
                  <p>{copy("ព័ត៌មានរបស់អ្នកនៅតែរក្សាទុក។ អ្នកអាចព្យាយាមរក្សាទុកម្ដងទៀតបាន។", "Your details are retained. You can retry saving safely.")}</p>
                </div>
              )}
      {!saving && Boolean(createAttempt || pendingEventId) && <p className="workspace-notice" role="status">{copy("ការព្យាយាមម្ដងទៀត ប្រើព័ត៌មានដែលបានដាក់ស្នើដំបូង។ កែប្រែក្រោយពេលស្ដារកម្មវិធីរួច។", "Retry uses your original submitted details. Edit the saved event in its workspace after recovery.")}</p>}
      {submitted && Object.keys(allErrors).length > 0 && <div className="workspace-notice event-error-summary" role="alert" aria-label={copy("ពិនិត្យព័ត៌មានកម្មវិធី", "Check event details")}>
        <p>{copy("សូមពិនិត្យព័ត៌មានទាំងនេះ៖", "Check these event details:")}</p>
        <ul>{Object.entries(allErrors).map(([key, message]) => <li key={key}><button type="button" onClick={() => scrollToStep(fieldStep(key), `event-${key}`)}>{message}</button></li>)}</ul>
      </div>}
      <form id={formId} noValidate onSubmit={event => { event.preventDefault(); if (currentStep < 5) goToStep(currentStep + 1); else save("create"); }} aria-busy={saving} className="event-create-layout" data-review={currentStep === 5}>
        <fieldset disabled={saving} className="event-create-sections">
          
          {/* STEP 1: CHOOSE EVENT TYPE */}
          <section
            ref={step1Ref}
            id="step-1-type"
            tabIndex={-1}
            className={`workspace-section event-step-section step-1 ${currentStep === 1 ? "is-step-active" : "is-step-inactive"}`}
            aria-labelledby="event-type-title"
            hidden={currentStep !== 1}
          >
            <div className="event-step-header">
              <h2 id="event-type-title">{copy("ប្រភេទកម្មវិធី", "What are you celebrating?")}</h2>
            </div>
            <div className="event-type-grid">
              {EVENT_TYPES.map(([value, kh, english]) => {
                const Icon = TYPE_ICONS[value] || PartyPopper;
                return (
                  <button
                    type="button"
                    className="event-type-option"
                    key={value}
                    aria-pressed={type === value}
                    onClick={() => changeType(value)}
                    disabled={Boolean(pendingEventId || createAttempt)}
                  >
                    <Icon size={24} aria-hidden="true" />
                    <span>{en ? english : kh}</span>
                    {type === value && <Check size={16} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 2: EVENT ESSENTIALS */}
          <section
            ref={step2Ref}
            id="step-2-details"
            tabIndex={-1}
            className={`workspace-section event-step-section step-2 ${currentStep === 2 ? "is-step-active" : "is-step-inactive"}`}
            aria-labelledby="event-information-title"
            hidden={currentStep !== 2}
          >
            <div className="event-step-header">
              <h2 id="event-information-title">{copy("ព័ត៌មានកម្មវិធី", "Event essentials")}</h2>
            </div>
            {needsCoverReselection && currentStep === 2 && <div className="workspace-notice event-draft-photo-notice">
              <p role="status">{coverReselectionNotice}</p>
              <button type="button" className="workspace-button" onClick={() => document.getElementById('event-photo-picker')?.click()}>
                {copy('ជ្រើសរូបថតគម្រប', 'Select cover photo')}
              </button>
            </div>}
            <EventFields
              form={form}
              setForm={setForm}
              type={type}
              en={en}
              errors={errors}
              onBlur={key => setTouched(current => ({ ...current, [key]: true }))}
              draft={submitted === "draft"}
              scope="information"
              disabled={Boolean(pendingEventId || createAttempt)}
            />
            <EventPhotoUpload
              file={photoFile}
              previewUrl={photoPreviewUrl}
              focalPoint={photoFocalPoint}
              eventType={type}
              onFileChange={(file, url) => {
                setPhotoFile(file);
                setPhotoPreviewUrl(url);
                setPhotoError("");
              }}
              onFocalPointChange={setPhotoFocalPoint}
              onRemove={() => {
                setPhotoFile(null);
                setPhotoPreviewUrl(null);
              }}
              error={photoError}
              required={false}
              disabled={saving}
              focalDisabled={Boolean(pendingEventId || createAttempt)}
              en={en}
            />
            <details className="workspace-section event-additional">
              <summary>{copy("សារអញ្ជើញ", "Invitation message")}</summary>
              <label>
                {copy("សារជូនភ្ញៀវ", "Welcome message")}
                <textarea
                  rows={4}
                  maxLength={5000}
                  disabled={Boolean(pendingEventId || createAttempt)}
                  value={form.storyText || ""}
                  onChange={event => setForm(current => ({ ...current, storyText: event.target.value }))}
                  placeholder={copy("សរសេរសារជូនភ្ញៀវរបស់អ្នក…", "A few words to welcome your guests…")}
                />
              </label>
            </details>
          </section>

          <section id="step-3-schedule" tabIndex={-1} hidden={currentStep !== 3} className="workspace-section event-step-section" aria-labelledby="event-schedule-title">
            <div className="event-step-header">
              <h2 id="event-schedule-title">{copy("កាលបរិច្ឆេទ និងទីតាំង", "Date and venue")}</h2>
            </div>
            <EventFields form={form} setForm={setForm} type={type} en={en} scope="schedule" errors={errors} onBlur={key => setTouched(current => ({ ...current, [key]: true }))} disabled={Boolean(pendingEventId || createAttempt)} />
          </section>

          {/* STEP 3: CHOOSE INVITATION DESIGN */}
          <section
            ref={templateSection}
            id="step-4-design"
            tabIndex={-1}
            className={`workspace-section event-step-section event-template-section step-3 ${currentStep === 4 ? "is-step-active" : "is-step-inactive"}`}
            aria-labelledby="event-templates-title"
            aria-busy={loading}
            hidden={currentStep !== 4}
          >
            <div className="event-step-header" ref={step3Ref}>
              <h2 id="event-templates-title">{copy("ជ្រើសរើសគំរូសំបុត្រអញ្ជើញ", "Choose an invitation")}</h2>
            </div>

            <details className="event-preferences-disclosure">
              <summary>{copy("តម្រងគំរូ", "Filter invitations")}</summary>
              <div className="event-preferences">
                <label>
                  {copy("រចនាប័ទ្ម", "Design style")}
                  <select disabled={Boolean(pendingEventId || createAttempt)} value={style} onChange={event => { intentTemplate.current = null; setStyle(event.target.value); }}>
                    <option value="">{copy("គ្រប់រចនាប័ទ្ម", "All available styles")}</option>
                    {styles.map(value => <option key={value} value={value}>{STYLE_LABELS[value]?.[en ? 1 : 0] || value}</option>)}
                  </select>
                </label>
                <label>
                  {copy("ភាសាសំបុត្រអញ្ជើញ", "Invitation language")}
                  <select disabled={Boolean(pendingEventId || createAttempt)} value={language} onChange={event => { intentTemplate.current = null; setLanguage(event.target.value); }}>
                    <option value="KH">{uiCopy("ភាសាខ្មែរ", "Khmer")}</option>
                    <option value="EN">{uiCopy("ភាសាអង់គ្លេស", "English")}</option>
                    <option value="BOTH">{uiCopy("ភាសាខ្មែរ និងអង់គ្លេស", "Khmer and English")}</option>
                  </select>
                </label>
                <label>
                  {copy("តម្លៃគំរូ", "Template price")}
                  <select disabled={Boolean(pendingEventId || createAttempt)} value={price} onChange={event => { intentTemplate.current = null; setPrice(event.target.value); }}>
                    <option value="ALL">{copy("គ្រប់តម្លៃ", "All prices")}</option>
                    <option value="FREE">{copy("ឥតគិតថ្លៃ", "Free")}</option>
                    <option value="PREMIUM">{copy("គំរូបង់ប្រាក់", "Premium")}</option>
                  </select>
                </label>
              </div>
            </details>

            {intentNotice && (
              <p className="workspace-notice" role="status">
                {copy("គំរូដែលបានជ្រើសរើសមិនអាចប្រើបានទេ។ សូមជ្រើសរើសគំរូដែលគាំទ្រកម្មវិធីរបស់អ្នក។", "The selected design is unavailable. Choose a compatible design below; your event details are retained.")}
              </p>
            )}

            {loading ? (
              <div className="event-template-loading" role="status">
                {copy("កំពុងស្វែងរកគំរូសមស្រប…", "Finding compatible invitations…")}
                <div className="event-template-skeleton" aria-hidden="true" />
              </div>
            ) : recommendationError ? (
              <div className="workspace-notice" role="alert">
                <p>{recommendationError}</p>
                <button className="workspace-button" type="button" onClick={() => setRetry(value => value + 1)}>
                  {copy("ទាញយកម្ដងទៀត", "Retry templates")}
                </button>
              </div>
            ) : (
              <>
                {!recommendations.length && (
                  <div className="workspace-notice">
                    <p>{copy("មិនមានគំរូគាំទ្រជម្រើសទាំងនេះទេ។ សូមប្ដូរភាសា ឬតម្លៃ។ អ្នកអាចរក្សាទុកព្រាងដោយមិនជ្រើសគំរូ។", "No templates support these preferences. Try another language or price filter, or save a draft without a template.")}</p>
                    <button className="workspace-button" type="button" onClick={() => { setStyle(""); setPrice("ALL"); }}>
                      {copy("មើលគ្រប់តម្លៃ និងរចនាប័ទ្ម", "Show all prices and styles")}
                    </button>
                  </div>
                )}
                {!!recommendations.length && !recommendations.some(row => row.styleMatch) && (
                  <p className="workspace-notice">
                    {copy("មិនមានរចនាប័ទ្មត្រូវគ្នាទេ។ គំរូជំនួសទាំងនេះគាំទ្រកម្មវិធី និងភាសារបស់អ្នក។", "No exact style match. These alternatives support your event and language.")}
                  </p>
                )}
                {selectedTemplate && (
                  <button
                    className="workspace-button event-change-design"
                    type="button"
                    aria-expanded={browsingDesigns}
                    aria-controls="event-design-options"
                    onClick={() => setBrowsingDesigns(current => !current)}
                  >
                    {browsingDesigns ? copy("រក្សាគំរូដែលបានជ្រើសរើស", "Keep selected design") : copy("ប្ដូរគំរូ", "Change design")}
                  </button>
                )}
                <div
                  id="event-design-options"
                  className={`event-template-grid${selectedTemplate && !browsingDesigns ? " event-template-grid--selected" : ""}`}
                >
                  {(!selectedTemplate || browsingDesigns) && recommendations.length > 3 && (
                    <label className="event-design-search" style={{ gridColumn: "1 / -1", display: "grid", gap: "4px" }}>
                      <span>{copy("ស្វែងរកគំរូ", "Search designs")}</span>
                      <input
                        type="search"
                        value={designSearch}
                        onChange={event => setDesignSearch(event.target.value)}
                        placeholder={copy("ឈ្មោះ ឬលេខកូដគំរូ…", "Search template name or code…")}
                      />
                    </label>
                  )}
                  {recommendations
                    .filter(({ template }) => !selectedTemplate || browsingDesigns || String(template.id) === String(templateId))
                    .filter(({ template }) => !designSearch.trim() || String(template.id) === String(templateId) || matchesTemplateSearch(template, designSearch))
                    .map(({ template }) => (
                      <article
                        className={`event-template-card ${String(templateId) === String(template.id) ? "is-selected" : ""}`}
                        key={template.id}
                      >
                        <div className="event-template-stage">
                          <TemplateFirstPageStage
                            template={template}
                            lang={en ? "en" : "km"}
                            compact
                            framed={false}
                            label={`${template.name} — ${copy("ទំព័រដំបូងនៃសំបុត្រអញ្ជើញ", "First page preview")}`}
                          />
                        </div>
                        <div className="event-template-content">
                          <h3>{template.name}</h3>
                          <p>{STYLE_LABELS[template.category]?.[en ? 1 : 0] || template.category}</p>
                          <p>
                            {Number(template.price) > 0
                              ? `${packagePrice(template, en ? "en" : "km") || copy("តម្លៃមិនបានបញ្ជាក់", "Price not specified")} · Premium`
                              : (template.premium ? "Premium" : copy("ឥតគិតថ្លៃ", "Free"))}
                          </p>
                          {(template.premium || Number(template.price) > 0) && (
                            <small>{copy("សិទ្ធិប្រើប្រាស់នឹងត្រូវពិនិត្យពេលរក្សាទុក។", "Access is verified when you save.")}</small>
                          )}
                          {access[template.id] === true && (
                            <small className="event-access-highlight">{copy("មានសិទ្ធិប្រើប្រាស់", "Included in your access")}</small>
                          )}
                          <div className="event-template-actions">
                            <Link
                              to={`/templates/browse/${encodeURIComponent(template.code)}?returnTo=${encodeURIComponent("/app/events/new")}`}
                              aria-label={`${copy("មើលជាមុន", "Preview")} ${template.name}`}
                            >
                              {copy("មើលជាមុន", "Preview")}
                            </Link>
                            {(template.premium || Number(template.price) > 0) ? (
                              access[template.id] === true ? (
                                <button
                                  className="workspace-button"
                                  type="button"
                                  aria-pressed={String(templateId) === String(template.id)}
                                  aria-label={`${String(templateId) === String(template.id) ? copy("បានជ្រើសរើស", "Selected") : copy("ជ្រើសរើស", "Select")} ${template.name}`}
                                  onClick={() => selectTemplate(template.id)}
                                >
                                  {String(templateId) === String(template.id) ? (
                                    <>
                                      <Check size={16} aria-hidden="true" />
                                      {copy("បានជ្រើសរើស", "Selected")}
                                    </>
                                  ) : (
                                    copy("ជ្រើសរើស", "Select")
                                  )}
                                </button>
                              ) : access[template.id] === false ? (
                                <Link
                                  to={template.checkoutEligible === false ? "/pricing" : `/templates/${template.id}/checkout`}
                                  state={{ returnTo: "/app/events/new" }}
                                >
                                  {template.checkoutEligible === false
                                    ? copy("មើលកញ្ចប់ Premium", "View Premium plans")
                                    : copy("ទិញសិទ្ធិ", "Get access")}
                                </Link>
                              ) : accessFailures.includes(template.id) ? (
                                <button className="workspace-button" type="button" onClick={() => setAccessRetry(value => value + 1)}>
                                  {copy("មិនអាចផ្ទៀងផ្ទាត់សិទ្ធិ។ ព្យាយាមម្ដងទៀត", "Access unavailable. Retry access")}
                                </button>
                              ) : (
                                <button
                                  className="workspace-button"
                                  type="button"
                                  disabled
                                  aria-busy="true"
                                  aria-label={`${copy("កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ", "Verifying access for")} ${template.name}`}
                                >
                                  {copy("កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ…", "Verifying access…")}
                                </button>
                              )
                            ) : (
                              <button
                                className="workspace-button"
                                type="button"
                                aria-pressed={String(templateId) === String(template.id)}
                                aria-label={`${String(templateId) === String(template.id) ? copy("បានជ្រើសរើស", "Selected") : copy("ជ្រើសរើស", "Select")} ${template.name}`}
                                onClick={() => selectTemplate(template.id)}
                              >
                                {String(templateId) === String(template.id) ? (
                                  <>
                                    <Check size={16} aria-hidden="true" />
                                    {copy("បានជ្រើសរើស", "Selected")}
                                  </>
                                ) : (
                                  copy("ជ្រើសរើស", "Select")
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
              </>
            )}
          </section>

          {/* STEP 4: REVIEW & CREATE */}
          <section
            ref={step4Ref}
            id="step-5-review"
            tabIndex={-1}
            className={`workspace-section event-step-section event-review-section step-4 ${currentStep === 5 ? "is-step-active" : "is-step-inactive"}`}
            aria-labelledby="event-review-title"
            hidden={currentStep !== 5}
          >
            <div className="event-step-header">
              <h2 id="event-review-title">{copy("ពិនិត្យ និងបង្កើតកម្មវិធី", "Review and create your event")}</h2>
            </div>

            <div className="event-review-card">
              {/* Event Type Review */}
              <div className="event-review-group">
                <div className="event-review-group-head">
                  <div className="event-review-icon-wrap" aria-hidden="true">
                    {(() => {
                      const Icon = TYPE_ICONS[type] || PartyPopper;
                      return <Icon size={20} />;
                    })()}
                  </div>
                  <div className="event-review-group-info">
                    <span className="event-review-group-kicker">{copy("ប្រភេទកម្មវិធី", "Event Type")}</span>
                    <h3 className="event-review-group-title">{EVENT_TYPES.find(row => row[0] === type)?.[en ? 2 : 1]}</h3>
                  </div>
                  <button type="button" className="event-review-edit-btn" onClick={() => scrollToStep(1)} aria-label={copy("កែប្រែប្រភេទកម្មវិធី", "Edit event type")}>
                    <Pencil size={14} aria-hidden="true" />
                    <span>{copy("កែប្រែ", "Edit")}</span>
                  </button>
                </div>
              </div>

              {/* Event Essentials Review */}
              <div className="event-review-group">
                <div className="event-review-group-head">
                  <div className="event-review-icon-wrap" aria-hidden="true">
                    <Heart size={20} />
                  </div>
                  <div className="event-review-group-info">
                    <span className="event-review-group-kicker">{copy("ព័ត៌មានកម្មវិធី", "Event Essentials")}</span>
                    <h3 className="event-review-group-title">{form.title || copy("មិនទាន់បំពេញឈ្មោះ", "Untitled event")}</h3>
                  </div>
                  <button type="button" className="event-review-edit-btn" onClick={() => scrollToStep(2)} aria-label={copy("កែប្រែព័ត៌មានកម្មវិធី", "Edit event details")}>
                    <Pencil size={14} aria-hidden="true" />
                    <span>{copy("កែប្រែ", "Edit")}</span>
                  </button>
                </div>
                <div className="event-review-grid">
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("អ្នករៀបចំ / ម្ចាស់កម្មវិធី", "Celebrants / Hosts")}</span>
                    <strong className="event-review-val">{getParticipantsSummary()}</strong>
                  </div>
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("កាលបរិច្ឆេទ & ម៉ោង", "Date & Time")}</span>
                    <strong className="event-review-val">
                      <Calendar size={14} aria-hidden="true" />
                      <span>{(() => {
                        if (!form.eventDate) return copy("មិនទាន់កំណត់", "Not set");
                        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(form.eventDate).trim());
                        if (!m) return form.eventDate;
                        const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
                        return Number.isNaN(dt.getTime())
                          ? form.eventDate
                          : new Intl.DateTimeFormat(en ? "en-US" : "km-KH", { dateStyle: "medium", timeZone: "UTC" }).format(dt);
                      })()}</span>
                      {form.eventTime && (
                        <>
                          <Clock size={14} aria-hidden="true" style={{ marginLeft: "6px" }} />
                          <span>{form.eventTime}</span>
                        </>
                      )}
                    </strong>
                  </div>
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("ទីកន្លែង", "Venue")}</span>
                    <strong className="event-review-val">
                      <MapPin size={14} aria-hidden="true" />
                      <span>{form.venueName || copy("មិនទាន់កំណត់", "Not set")}</span>
                    </strong>
                  </div>
                  {form.venueAddress && (
                    <div className="event-review-item event-review-item--full">
                      <span className="event-review-label">{copy("អាសយដ្ឋាន", "Address")}</span>
                      <span className="event-review-val-text">{form.venueAddress}</span>
                    </div>
                  )}
                  {form.googleMapUrl && (
                    <div className="event-review-item event-review-item--full">
                      <span className="event-review-label">{copy("តំណ Google Maps", "Google Maps")}</span>
                      <a href={form.googleMapUrl} target="_blank" rel="noreferrer" className="event-review-map-link">
                        <span>{form.googleMapUrl}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Event Photo Review */}
              <div className="event-review-group">
                <div className="event-review-group-head">
                  <div className="event-review-icon-wrap" aria-hidden="true">
                    <Camera size={20} />
                  </div>
                  <div className="event-review-group-info">
                    <span className="event-review-group-kicker">{copy("រូបថតកម្មវិធី (ជាជម្រើស)", "Couple / Event Portrait (Optional)")}</span>
                    <h3 className="event-review-group-title">
                      {photoFile
                        ? photoFile.name || copy("រូបថតបានជ្រើសរើស", "Photo selected")
                        : copy("មិនទាន់ជ្រើសរើសរូបថត (អាចបន្ថែមពេលក្រោយ)", "Optional — add later in Studio")}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="event-review-edit-btn"
                    onClick={() => scrollToStep(2)}
                    aria-label={copy("កែប្រែរូបថតកម្មវិធី", "Edit event photo")}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    <span>{copy("កែប្រែ", "Edit")}</span>
                  </button>
                </div>
                {photoPreviewUrl ? (
                  <div className="event-review-photo-preview">
                    <img
                      src={safeIntroMedia(photoPreviewUrl) || undefined}
                      alt={copy("រូបថតកម្មវិធី", "Event photo")}
                      className="event-review-photo-thumb"
                      style={{ objectPosition: photoFocalPoint }}
                    />
                    <div className="event-review-photo-meta">
                      <span className="event-review-photo-focal">
                        {copy("តម្រង់៖ ", "Focus: ")}
                        {photoFocalPoint === "top"
                          ? copy("ផ្នែកលើ", "Top")
                          : photoFocalPoint === "bottom"
                          ? copy("ផ្នែកក្រោម", "Bottom")
                          : copy("កណ្ដាល", "Center")}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Template & Style Review */}
              <div className="event-review-group">
                <div className="event-review-group-head">
                  <div className="event-review-icon-wrap" aria-hidden="true">
                    <Sparkles size={20} />
                  </div>
                  <div className="event-review-group-info">
                    <span className="event-review-group-kicker">{copy("គំរូសំបុត្រអញ្ជើញ", "Invitation Design")}</span>
                    <h3 className="event-review-group-title">{selectedTemplate?.name || copy("មិនទាន់ជ្រើសរើស", "No design chosen")}</h3>
                  </div>
                  <button type="button" className="event-review-edit-btn" onClick={() => scrollToStep(4)} aria-label={copy("កែប្រែគំរូសំបុត្រ", "Edit design")}>
                    <Pencil size={14} aria-hidden="true" />
                    <span>{copy("កែប្រែ", "Edit")}</span>
                  </button>
                </div>
                <div className="event-review-grid">
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("រចនាប័ទ្ម", "Style")}</span>
                    <strong className="event-review-val">
                      {selectedTemplate ? (STYLE_LABELS[selectedTemplate.category]?.[en ? 1 : 0] || selectedTemplate.category) : copy("ស្វ័យប្រវត្តិ", "Automatic")}
                    </strong>
                  </div>
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("ភាសាសំបុត្រ", "Invitation Language")}</span>
                    <strong className="event-review-val">
                      {language === "KH" ? copy("ភាសាខ្មែរ", "Khmer") : language === "EN" ? copy("ភាសាអង់គ្លេស", "English") : copy("ភាសាខ្មែរ និងអង់គ្លេស", "Khmer & English")}
                    </strong>
                  </div>
                  <div className="event-review-item">
                    <span className="event-review-label">{copy("តម្លៃ & សិទ្ធិ", "Pricing & Access")}</span>
                    <strong className="event-review-val">
                      {selectedTemplate ? (
                        selectedTemplate.premium || Number(selectedTemplate.price) > 0 ? (
                          access[selectedTemplate.id] === true ? (
                            <span className="event-access-pill success"><Check size={12} /> {copy("មានសិទ្ធិប្រើប្រាស់", "Included")}</span>
                          ) : (
                            <span className="event-access-pill premium">{(Number(selectedTemplate.price) > 0 && packagePrice(selectedTemplate, en ? "en" : "km")) || "Premium"}</span>
                          )
                        ) : (
                          <span className="event-access-pill free">{copy("ឥតគិតថ្លៃ", "Free")}</span>
                        )
                      ) : copy("ជ្រើសរើសគំរូដើម្បីពិនិត្យ", "Select template")}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Story Message (if present) */}
              {form.storyText && (
                <div className="event-review-group">
                  <div className="event-review-quote">
                    <span className="event-review-label">{copy("សារអញ្ជើញផ្ទាល់ខ្លួន", "Personal Welcome Message")}</span>
                    <p>"{form.storyText}"</p>
                  </div>
                </div>
              )}
            </div>

            <div className="event-create-final">
              <p className="workspace-muted">
                {copy("កម្មវិធីនឹងត្រូវរក្សាទុកជាឯកជន។ បន្ថែមភ្ញៀវ និងផ្សព្វផ្សាយពីកន្លែងគ្រប់គ្រងកម្មវិធី។", "Your event starts as a private draft. Add guests and publish from its workspace.")}
              </p>
            </div>
          </section>
        </fieldset>

        {currentStep < 5 && <aside className="event-create-summary workspace-section" aria-label={copy("សង្ខេបកម្មវិធី", "Event summary")}>
          <div className="event-create-specimen">
            <div className="event-specimen-media" aria-hidden="true">
              {photoPreviewUrl ? <img src={safeIntroMedia(photoPreviewUrl) || undefined} alt="" style={{ objectPosition: photoFocalPoint }} />
                : selectedTemplate ? (
                  <TemplateFirstPageStage
                    template={selectedTemplate}
                    lang={en ? "en" : "km"}
                    compact
                    framed={false}
                    label={selectedTemplate.name}
                  />
                )
                : <div className="event-specimen-monogram"><Calendar size={44} strokeWidth={1} /></div>}
            </div>
            <div className="event-specimen-caption">
              <span>{EVENT_TYPES.find(row => row[0] === type)?.[en ? 2 : 1]}</span>
              {form.title && <strong>{form.title}</strong>}
              {(form.eventDate || form.venueName) && <span>{[form.eventDate, form.venueName].filter(Boolean).join(" · ")}</span>}
              {selectedTemplate && <span>{selectedTemplate.name}</span>}
            </div>
          </div>
        </aside>}
      </form>

      <footer className="event-wizard-navigation" aria-label={copy("ការរុករកជំហាន", "Wizard step navigation")}>
        {upload && <div className="event-cover-progress">
          <span>{upload.progress === 100 ? copy('កំពុងរង់ចាំការបញ្ជាក់ពីម៉ាស៊ីនមេ', 'Awaiting server confirmation') : copy('កំពុងបញ្ចូលរូបថតគម្រប', 'Uploading cover photo')}</span>
          <progress aria-label={copy('ការបញ្ចូលរូបថតគម្រប', 'Cover photo upload')} max={100} value={upload.progress ?? undefined} />
        </div>}
        <div className="event-wizard-position" role="status">{copy(`ជំហានទី ${currentStep} នៃ 5`, `Step ${currentStep} of 5`)}</div>
        <div className="event-wizard-buttons">
          <button type="button" className="workspace-button" disabled={saving || currentStep === 1} onClick={() => scrollToStep(currentStep - 1)}><ArrowLeft size={17} aria-hidden="true" />{copy("ថយក្រោយ", "Back")}</button>
          <button type="button" className="workspace-button" disabled={saving || Boolean((pendingEventId || createAttempt) && creationMode !== "draft")} onClick={() => save("draft")}>{saving && submitted === 'draft' ? copy("កំពុងរក្សាទុក…", "Saving…") : copy("រក្សាទុកព្រាង", "Save draft")}</button>
          <button type="submit" form={formId} className="workspace-button primary" disabled={saving || (currentStep === 5 && (loading || Boolean((pendingEventId || createAttempt) && creationMode === "draft")))}>
            {currentStep < 5 ? <>{copy("បន្ត", "Next")}<ArrowRight size={17} aria-hidden="true" /></> : saving ? copy("កំពុងបង្កើត…", "Creating…") : copy("បង្កើតកម្មវិធី", "Create event")}
          </button>
        </div>
      </footer>
    </main>
  );
}
