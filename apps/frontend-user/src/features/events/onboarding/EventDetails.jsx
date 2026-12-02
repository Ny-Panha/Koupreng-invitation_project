import { feedback } from "@/shared/feedback/feedback";
import { LOCALIZED_FIELDS, editLocalizedField, projectLocale } from '../../templates/shared/localizedContent';
import LocalizedEventEditor from './LocalizedEventEditor';
import { eventLocaleModel } from './localizedEventModel';
import { invitationFeatureFields } from '../../templates/shared/invitationFeatures';
import IllustratedMapEditor from '../../invitations/studio/IllustratedMapEditor';
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useEventWorkspace } from "../workspace/EventContext";
import { useLanguageStore } from "@/stores/useLanguageStore";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { eventPath } from "../workspace/eventRoutes";
import { eventPayload } from "./eventFields";
import { generateSecureUuid } from "@/shared/utils/uuid";
import EventFields from "./EventFields.jsx";
import StudioSharing from '@/features/invitations/studio/StudioSharing';
import Modal from '@/shared/ui/Modal';
import LivePhoneSimulator from '@/features/invitations/LivePhoneSimulator';
import SaveTheDateEditor from '@/features/invitations/studio/SaveTheDateEditor';
const InvitationStyleEditor = lazy(() => import('@/features/invitations/studio/InvitationStyleEditor'));
import WeddingProgramEditor from '@/features/invitations/studio/WeddingProgramEditor';
import PreWeddingVideoEditor from '@/features/invitations/studio/PreWeddingVideoEditor';
import { eventPresentationFields } from '@/features/templates/shared/eventPresentation';
import PublishReview from '@/features/invitations/studio/PublishReview';
import { publishReadiness } from '@/features/invitations/studio/publishReadiness';
import { recoveryDownloadValue } from '@/features/invitations/studio/studioRecovery';
import { useStudioPersistence } from '@/features/invitations/studio/useStudioPersistence';
import CreativeAppearance from '@/features/invitations/studio/CreativeAppearance';
import { creativeComponents, readCreativeDocument } from '@/features/templates/creative/creativeDocument';
import '@/features/invitations/studio/InvitationStudio.css';
import './EventDetails.css';

function readContent(value) {
  try { const parsed = JSON.parse(value || "{}"); return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}; }
  catch { return {}; }
}

export default function EventDetails() {
  const uiCopy = useUiCopy();
  const { event, eventId, updateEvent, isOwner } = useEventWorkspace();
  const workspace = useEventWorkspace(), navigate = useNavigate(), [params] = useSearchParams();
  const location = useLocation();
  const inStudio = location.pathname.endsWith('/invitation');
  const [review, setReview] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [widePreview, setWidePreview] = useState(() => window.matchMedia('(min-width: 1180px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1180px)');
    const change = event => setWidePreview(event.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const [publishing, setPublishing] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [attemptedPublish, setAttemptedPublish] = useState(false);
  useEffect(() => {
    if (!params.has('mode')) return;
    const query = new URLSearchParams(params);
    query.delete('mode');
    navigate({ pathname: location.pathname, search: query.toString(), hash: location.hash }, { replace: true, state: location.state });
  }, [location.hash, location.pathname, location.state, navigate, params]);
  const revision = useRef(event.updatedAt);
  const savedVisibility = useRef(event.visibility);
  const settingsForm = useRef(null);
  const [form, setForm] = useState(() => {
    const content = readContent(event.contentJson);
    return { ...event, storyText: event.storyText ?? content.messageText ?? "", localizedContentV1: content.localizedContentV1, ...invitationFeatureFields(content), ...eventPresentationFields(content), preWeddingVideo: content.preWeddingVideo, saveTheDate: content.saveTheDate || { enabled: false }, creativeOverrides: content.creativeOverrides, venueAddress: event.venueAddress ?? content.venueAddress ?? content.event?.venueAddress ?? '',
      googleMapUrl: event.googleMapUrl ?? content.googleMapUrl ?? content.event?.mapLink ?? '',
      accessPassword: '' };
  });
  const [hasSavedPassword, setHasSavedPassword] = useState(() => Boolean(
    event?.visibility === 'PASSWORD_PROTECTED' &&
    (event?.accessPasswordRequired || event?.hasAccessPassword || Boolean(event?.id))
  ));
  const [authorLocale, setAuthorLocale] = useState(() => form.languageMode === "EN" ? "en" : "km");
  const [content] = useState(() => readContent(event.contentJson));
  const [contact, setContact] = useState(content.contact || {});
  const [schedule, setSchedule] = useState(Array.isArray(content.schedule) ? content.schedule : []);
  const generic = event.templateCode === "event-essential";
  const creative = useMemo(() => event.creativeVersionId != null ? readCreativeDocument(event.creativeDocument) : null,
    [event.creativeDocument, event.creativeVersionId]);
  const hasCreativeSchedule = Boolean(creative && creativeComponents(creative.components).some(node => node.type === "SCHEDULE"));
  const [advancedFor, setAdvancedFor] = useState(null);
  const templateId = event.templateId;
  const premium = event.creativePremium === true;
  useEffect(() => {
    if (!creative || !premium || !inStudio) return;
    let current = true;
    invitationService.templateAccess(eventId, templateId).then(result => {
      if (current) setAdvancedFor(result?.hasAccess ? templateId : null);
    }).catch(() => { if (current) setAdvancedFor(null); });
    return () => { current = false; };
  }, [creative, eventId, inStudio, premium, templateId]);
  const advanced = Boolean(creative && premium && advancedFor === templateId);
  const supportsLivePreview = generic || Boolean(creative);
  const inlinePreview = inStudio && supportsLivePreview && widePreview && !previewOpen;
  const previewData = useDeferredValue(useMemo(() => {
    const localized = projectLocale(eventLocaleModel(form, schedule), authorLocale);
    return {
      ...invitationFeatureFields(form),
      ...eventPresentationFields(form),
      templateCode: event.templateCode,
      ...(form.creativeVersionId != null ? {
        creativeVersionId: form.creativeVersionId, creativeDocument: form.creativeDocument,
        creativePremium: form.creativePremium, creativeOverrides: form.creativeOverrides,
      } : {}),
      eventType: event.eventType,
      title: localized.title,
      hostName: localized.hostName,
      partnerName: localized.partnerName,
      groomName: localized.groomName,
      brideName: localized.brideName,
      venueName: localized.venueName,
      venueAddress: localized.venueAddress,
      googleMapUrl: form.googleMapUrl,
      eventDate: form.eventDate,
      eventTime: form.eventTime,
      languageMode: authorLocale === 'en' ? 'EN' : 'KH',
      coverImage: event.coverUrl,
      messageText: localized.messageText,
      contact,
      schedule: localized.schedule,
      preWeddingVideo: form.preWeddingVideo,
      saveTheDate: form.saveTheDate,
      showSchedule: form.showSchedule,
    };
  }, [authorLocale, contact, event.coverUrl, event.eventType, event.templateCode, form, schedule]));
  const [error, setError] = useState("");
  const en = useLanguageStore(s => s.lang) === "en";
  const persistence = useStudioPersistence({ value: { form, contact, schedule }, enabled: false, english: en,
    onRestore: value => { setForm(value.form); setContact(value.contact); setSchedule(value.schedule); },
    persist: async () => {
      if (form.visibility !== savedVisibility.current && !await feedback.confirm({ message: en ? 'Change who can access this invitation?' : 'ប្ដូរសិទ្ធិមើលសំបុត្រអញ្ជើញនេះឬ?', destructive: true })) {
        return { synced: false, error: en ? 'Access change cancelled. Your edits are still here.' : 'បានបោះបង់ការប្ដូរសិទ្ធិមើល។ ការកែប្រែរបស់អ្នកនៅទីនេះ។' };
      }
      const rawPassword = form.accessPassword || '';
      const payload = { ...eventPayload(form, event.eventType), expectedUpdatedAt: revision.current };
      if (form.visibility !== 'PASSWORD_PROTECTED' || !String(rawPassword).trim()) {
        delete payload.accessPassword;
      } else {
        payload.accessPassword = String(rawPassword).trim();
      }
      const localized = form.localizedContentV1 ? { localizedContentV1: eventLocaleModel(form, schedule).localizedContentV1 } : {};
      if (form.localizedContentV1) payload.contentJson = JSON.stringify({ ...readContent(payload.contentJson), ...localized });
      if (creative) payload.contentJson = JSON.stringify({
        ...readContent(payload.contentJson), ...(hasCreativeSchedule ? { schedule } : {}),
        ...(form.creativeOverrides ? { creativeOverrides: form.creativeOverrides } : {}),
      });
      if (generic) payload.contentJson = JSON.stringify({ ...readContent(payload.contentJson), ...localized, ...invitationFeatureFields(form), ...eventPresentationFields(form), ...(form.preWeddingVideo ? { preWeddingVideo: form.preWeddingVideo } : {}), eventDate: form.eventDate, eventTime: form.eventTime || '', messageText: form.storyText || "", contact, schedule });
      if (generic) payload.enabledSections = JSON.stringify({ ...readContent(payload.enabledSections), countdown: form.saveTheDate?.enabled !== false, schedule: form.showSchedule !== false });
      const saved = await invitationService.update(eventId, payload, { suppressAuthRedirect: true });
      revision.current = saved.updatedAt;
      const nextSavedVisibility = saved?.visibility || form.visibility;
      savedVisibility.current = nextSavedVisibility;
      if (nextSavedVisibility === 'PASSWORD_PROTECTED' && String(rawPassword).trim()) {
        setHasSavedPassword(true);
      } else if (nextSavedVisibility && nextSavedVisibility !== 'PASSWORD_PROTECTED') {
        setHasSavedPassword(false);
      }
      if (rawPassword) {
        setForm(current => (current.accessPassword || '') === rawPassword ? { ...current, accessPassword: '' } : current);
      }
      updateEvent(saved);
      return {
        synced: true,
        ...(rawPassword ? { acknowledge: snap => ({ ...snap, form: { ...snap.form, accessPassword: '' } }) } : {}),
      };
    },
  });
  const saving = persistence.phase === 'saving', saved = persistence.phase === 'saved' && !persistence.dirty && persistence.version > 0;
  const checks = publishReadiness({ ...eventPayload(form, event.eventType), hasSavedPassword }, event.eventType);
  const published = event.status === 'PUBLISHED';
  const publishedUrl = published && event.slug ? `${window.location.origin}/i/${encodeURIComponent(event.slug)}` : '';
  const previewUrl = publishedUrl || (event?.slug ? `${window.location.origin}/i/${encodeURIComponent(event.slug)}` : '');
  const blocked = ['conflict','expired'].includes(persistence.phase);
  const go = async module => { if (await persistence.flush()) navigate(eventPath(eventId,module)); };
  const publishErrors = attemptedPublish ? Object.fromEntries(checks.filter(check => !check.complete && check.key !== 'accessPassword').map(check => [
    event.eventType === 'ENGAGEMENT' && check.key === 'groomName' ? 'hostName' : event.eventType === 'ENGAGEMENT' && check.key === 'brideName' ? 'partnerName' : check.key,
    check[en ? 'errorEn' : 'errorKm'],
  ])) : {};
  function reviewPublication() {
    setError('');
    setAttemptedPublish(!published);
    const missing = checks.find(check => !check.complete && check.key !== 'accessPassword');
    if (!published && missing) {
      const key = event.eventType === 'ENGAGEMENT' && missing.key === 'groomName' ? 'hostName' : event.eventType === 'ENGAGEMENT' && missing.key === 'brideName' ? 'partnerName' : missing.key;
      requestAnimationFrame(() => document.getElementById(`event-${key}`)?.focus());
      return;
    }
    setShareOpen(false);
    setReview(true);
  }
  async function unpublish() {
    if (isOwner === false || unpublishing) return;
    if (!await feedback.confirm({ title: uiCopy('ផ្អាកការផ្សព្វផ្សាយសំបុត្រអញ្ជើញ', 'Unpublish invitation'), message: uiCopy('តំណសាធារណៈនឹងបិទរហូតដល់អ្នកផ្សព្វផ្សាយម្ដងទៀត។', 'The public link will be unavailable until you publish again.'), destructive: true })) return;
    setUnpublishing(true);
    try {
      const result = await invitationService.unpublish(eventId);
      revision.current = result.updatedAt;
      updateEvent(result);
      setShareOpen(false);
    } catch (err) { setError(err.message); }
    finally { setUnpublishing(false); }
  }
  async function publish() {
    if (publishing || isOwner === false) return;
    if (form.visibility === 'PASSWORD_PROTECTED' && !hasSavedPassword && !String(form.accessPassword || '').trim()) {
      setReview(true);
      setError(en ? 'Set an access password before publishing in Password Protected mode.' : 'សូមកំណត់ពាក្យសម្ងាត់មុនពេលផ្សព្វផ្សាយក្នុងរបៀបការពារដោយពាក្យសម្ងាត់។');
      requestAnimationFrame(() => document.getElementById('publish-review-password')?.focus());
      return;
    }
    setPublishing(true); setError('');
    try {
      if (!await persistence.flush()) return;
      const result = await invitationService.publish(eventId);
      if (result.status !== 'PUBLISHED' || !result.slug) throw new Error(en ? 'Publication could not be confirmed. Check its status.' : 'មិនអាចបញ្ជាក់ការផ្សព្វផ្សាយ។ សូមពិនិត្យស្ថានភាព។');
      revision.current = result.updatedAt; updateEvent(result); setReview(false); setAttemptedPublish(false); setShareOpen(true);
    } catch (err) {
      if (/Publish requirements missing:.*\baccessPassword\b/.test(err?.message || '')) {
        setHasSavedPassword(false);
        setReview(true);
        setError(en ? 'No access password is saved on the server yet. Enter a password before publishing.' : 'ម៉ាស៊ីនមេមិនទាន់មានពាក្យសម្ងាត់ការពារទេ។ សូមបញ្ចូលពាក្យសម្ងាត់មុនពេលផ្សព្វផ្សាយ។');
        requestAnimationFrame(() => document.getElementById('publish-review-password')?.focus());
      } else {
        setError(err?.message || (en ? 'Publication could not be confirmed. Check its status.' : 'មិនអាចបញ្ជាក់ការផ្សព្វផ្សាយ។ សូមពិនិត្យស្ថានភាព។'));
      }
    }
    finally { setPublishing(false); }
  }
  async function updatePublishedAccess() {
    if (publishing || isOwner === false) return;
    if (form.visibility === 'PASSWORD_PROTECTED' && !hasSavedPassword && !String(form.accessPassword || '').trim()) {
      setError(en ? 'Enter an access password for password-protected invitations.' : 'សូមបញ្ចូលពាក្យសម្ងាត់ការពារសំបុត្រអញ្ជើញ។');
      requestAnimationFrame(() => document.getElementById('publish-review-password')?.focus());
      return;
    }
    setPublishing(true); setError('');
    try {
      if (!await persistence.flush()) return;
      setReview(false);
      feedback.success({
        id: 'event-settings-access-updated',
        title: en ? 'Visibility & access updated' : 'បានធ្វើបច្ចុប្បន្នភាពការកំណត់សិទ្ធិ',
        description: en ? 'Your published invitation access rules are saved.' : 'ការកំណត់ភាពមើលឃើញត្រូវបានរក្សាទុក។',
      });
    } catch (err) {
      setError(err?.message || (en ? 'Could not save visibility settings.' : 'មិនទាន់អាចរក្សាទុកការកំណត់សិទ្ធិបានទេ។'));
    } finally {
      setPublishing(false);
    }
  }
  async function checkPublication() {
    try { const result = await invitationService.get(eventId); if (result.status === 'PUBLISHED') { revision.current=result.updatedAt; updateEvent(result); setReview(false); setAttemptedPublish(false); setShareOpen(true); } else setError(en ? 'The server has not confirmed publication. Review before trying again.' : 'ម៉ាស៊ីនមេមិនទាន់បញ្ជាក់ការផ្សព្វផ្សាយ។ សូមពិនិត្យមុនព្យាយាមម្ដងទៀត។'); }
    catch (err) { setError(err.message); }
  }
  function downloadEdits() {
    const blob = new Blob([recoveryDownloadValue({ ...eventPayload(form, event.eventType), contact, schedule })], { type: 'application/json' });
    const url=URL.createObjectURL(blob), link=document.createElement('a'); link.href=url; link.download=`event-${eventId}-unsaved-private.json`; link.click(); URL.revokeObjectURL(url);
  }
  const save = async e => {
    e.preventDefault(); setError('');
    if (!settingsForm.current?.reportValidity()) return;
    await persistence.save();
  };
  return <main className={`event-wizard event-settings workspace-page${inStudio ? " event-settings--studio" : ""}`}>
    <header className="workspace-page-heading">
      <div><h1>{inStudio ? uiCopy('ស្ទូឌីយោសំបុត្រអញ្ជើញ', 'Invitation Studio') : uiCopy('ការកំណត់កម្មវិធី', 'Event settings')}</h1>
        {inStudio && creative && <p>{advanced ? uiCopy('របៀបកម្រិតខ្ពស់', 'Advanced Mode') : uiCopy('របៀបសាមញ្ញ', 'Simple Mode')}</p>}</div>
      {inStudio ? <div className="workspace-actions">
        <button ref={node => workspace.registerNavigationTrigger?.(node)} type="button" className="workspace-button" onClick={() => workspace.openNavigation?.()} aria-haspopup="dialog" aria-expanded={workspace.navigationOpen}>{uiCopy('ឧបករណ៍កម្មវិធី', 'Event tools')}</button>
        <button type="button" className="workspace-button" disabled={saving || blocked} onClick={() => supportsLivePreview ? setPreviewOpen(true) : go('preview')}>{uiCopy('មើលជាមុន', 'Preview')}</button>

      </div> : <Link className="workspace-button" to={eventPath(eventId, 'invitation')}>{uiCopy('បើករចនាសំបុត្រអញ្ជើញ', 'Open invitation Studio')}</Link>}
    </header>
    {inStudio && location.state?.createdEvent && <p className="workspace-notice" role="status">{uiCopy('បានបង្កើតកម្មវិធី។ រក្សាទុកជាពង្រាងឯកជន។', 'Event created. Private draft saved.')}</p>}
    {published && <button type="button" className="workspace-button" onClick={() => setShareOpen(true)}>{uiCopy('ចែករំលែក', 'Share')}</button>}
    {published && <StudioSharing open={shareOpen} onClose={() => setShareOpen(false)} english={en} visibility={event.visibility} publishedUrl={publishedUrl}
      canPublish={isOwner !== false} saving={saving || publishing || blocked} unpublishing={unpublishing} onPublish={reviewPublication} onUnpublish={unpublish} />}
    {(error || persistence.error) && <div role="alert"><p>{error || persistence.error}</p>{persistence.dirty && <button type="button" className="workspace-button" onClick={downloadEdits}>{en ? 'Download private unsaved edits' : 'ទាញយកការកែប្រែមិនទាន់រក្សាទុក'}</button>}{blocked && <button type="button" className="workspace-button" onClick={() => window.location.reload()}>{en ? 'Reload latest event' : 'ផ្ទុកកម្មវិធីចុងក្រោយឡើងវិញ'}</button>}</div>}
    <nav className="event-settings-nav" aria-label={en ? 'Settings sections' : 'ផ្នែកការកំណត់'}>
      <a href="#settings-general">{en ? 'General' : 'ព័ត៌មានទូទៅ'}</a><a href="#settings-access">{en ? 'Privacy & access' : 'ឯកជនភាព និងសិទ្ធិ'}</a><a href="#settings-rsvp">{en ? 'RSVP & guests' : 'ការឆ្លើយតប និងភ្ញៀវ'}</a><a href="#settings-team">{en ? 'Team' : 'ក្រុមការងារ'}</a>
    </nav>
    <div className="event-settings-workspace" data-inline-preview={inlinePreview}>
    <form ref={settingsForm} onSubmit={save} aria-busy={saving} noValidate>
    <div id="settings-general"><EventFields grouped draft form={form.localizedContentV1 ? projectLocale(form, 'km') : form} setForm={updater => setForm(previous => {
      if (!previous.localizedContentV1) return typeof updater === 'function' ? updater(previous) : updater;
      const current = projectLocale(previous, 'km'), next = typeof updater === 'function' ? updater(current) : updater;
      let result = { ...previous };
      for (const key of Object.keys(next)) if (next[key] !== current[key]) result = LOCALIZED_FIELDS.includes(key) ? editLocalizedField(result, 'km', key, next[key]) : { ...result, [key]: next[key] };
      return result;
    })} type={event.eventType} en={en} errors={publishErrors} /></div>
    {generic && <LocalizedEventEditor form={form} schedule={schedule} setForm={setForm} locale={authorLocale} setLocale={setAuthorLocale} isOwner={isOwner} />}
    {inStudio && advanced && Object.values(creative.host || {}).includes(true) && <CreativeAppearance
      document={creative} value={form.creativeOverrides ?? {}} english={en}
      onChange={creativeOverrides => setForm(current => ({ ...current, creativeOverrides }))} />}
    {inStudio && hasCreativeSchedule && <fieldset className="event-settings-section"><legend>{uiCopy('កម្មវិធី', 'Schedule')}</legend>
      {schedule.map((item, index) => <div className="event-wizard-card" key={item.id || index}>
        <label>{uiCopy('ម៉ោង', 'Time')}<input type="time" value={item.time || ""}
          onChange={e => { const time = e.target.value; setSchedule(rows => rows.map((row, i) => i === index ? { ...row, time } : row)); }} /></label>
        <label>{uiCopy('សកម្មភាព', 'Activity')}<input required maxLength={255} value={item.title || ""}
          onChange={e => { const title = e.target.value; setSchedule(rows => rows.map((row, i) => i === index ? { ...row, title } : row)); }} /></label>
        <button type="button" onClick={() => setSchedule(rows => rows.filter((_, i) => i !== index))}>{uiCopy('លុបសកម្មភាព', 'Remove activity')}</button>
      </div>)}
      <button type="button" disabled={schedule.length >= 20}
        onClick={() => setSchedule(rows => [...rows, { id: generateSecureUuid(), time: "", title: "" }])}>{uiCopy('បន្ថែមសកម្មភាព', 'Add activity')}</button>
    </fieldset>}
    {/https?:\/\//i.test(form.venueAddress || '') && <p className="workspace-notice">{en ? 'The saved address contains a link. Review the address and Maps link separately before changing them.' : 'អាសយដ្ឋានដែលរក្សាទុកមានតំណភ្ជាប់។ សូមពិនិត្យអាសយដ្ឋាន និងតំណផែនទីដោយឡែកមុនកែប្រែ។'}</p>}
    <div>{generic && <>
      <IllustratedMapEditor value={form.illustratedMap} onChange={value => setForm(current => ({ ...current, illustratedMap: value }))} entitled={workspace.access?.ownerFeatures?.includes('ILLUSTRATED_VENUE_MAP') === true} locale={authorLocale} onUndo={persistence.undo} onRedo={persistence.redo} />
      <SaveTheDateEditor form={form} english={en} showEventFields={false} onChange={patch => setForm(current => ({ ...current, ...patch }))} />
      <Suspense fallback={<p role="status">{en ? 'Loading invitation styles…' : 'កំពុងផ្ទុករចនាប័ទ្មសំបុត្រអញ្ជើញ…'}</p>}><InvitationStyleEditor form={{ ...form, schedule }} english={en} eventId={eventId} capabilities={{ dateStyles: true, programStyles: true }} update={(key, value) => setForm(current => ({ ...current, [key]: value }))} /></Suspense>
      <label>{en ? "Invitation message" : "សារអញ្ជើញ"}<textarea maxLength={5000} value={form.localizedContentV1 ? projectLocale(form, "km").messageText : form.storyText || ""} onChange={e => setForm(current => ({ ...editLocalizedField(current, "km", "messageText", e.target.value), storyText: e.target.value }))} /></label>
      <label>{en ? "Invitation language" : "ភាសាសំបុត្រអញ្ជើញ"}<select value={form.languageMode || "KH"} onChange={e => setForm(current => ({ ...current, languageMode: e.target.value }))}><option value="KH">{uiCopy("ភាសាខ្មែរ", "Khmer")}</option><option value="EN">{uiCopy("ភាសាអង់គ្លេស", "English")}</option><option value="BOTH">{uiCopy("ភាសាខ្មែរ និងអង់គ្លេស", "Khmer and English")}</option></select></label>
      <fieldset><legend>{en ? "Contact" : "ទំនាក់ទំនង"}</legend>
        {[["name", "ឈ្មោះទំនាក់ទំនង", "Contact name", "text"], ["phone", "លេខទូរស័ព្ទ", "Phone", "tel"], ["email", "អ៊ីមែល", "Email", "email"]].map(([key, kh, english, type]) =>
          <label key={key}>{en ? english : kh}<input type={type} maxLength={key === "phone" ? 30 : 255} value={contact[key] || ""} onChange={e => setContact(current => ({ ...current, [key]: e.target.value }))} /></label>)}
      </fieldset>
      {event.eventType === 'WEDDING' ? <WeddingProgramEditor english={en} value={schedule} programDays={form.programDays} masterDate={form.eventDate}
        enabled={form.showSchedule !== false} onEnabled={value => setForm(current => ({ ...current, showSchedule: value }))}
        onChange={(rows, days) => { setSchedule(rows); setForm(current => ({ ...current, programDays: days })); }} /> : <fieldset><legend>{en ? "Schedule" : "កាលវិភាគ"}</legend>
        {schedule.map((item, index) => <div className="event-wizard-card" key={index}>
          <label>{en ? "Time" : "ម៉ោង"}<input type="time" value={item.time || ""} onChange={e => setSchedule(current => current.map((row, i) => i === index ? { ...row, time: e.target.value } : row))} /></label>
          <label>{en ? "Activity" : "សកម្មភាព"}<input required maxLength={255} value={item.title || ""} onChange={e => setSchedule(current => current.map((row, i) => i === index ? { ...row, title: e.target.value } : row))} /></label>
          <label>Activity in English<input maxLength={255} value={item.titleEn || ''} onChange={e => setSchedule(current => current.map((row, i) => i === index ? { ...row, titleEn: e.target.value } : row))} /></label>
          <button type="button" onClick={() => setSchedule(current => current.filter((_, i) => i !== index))}>{en ? "Remove activity" : "លុបសកម្មភាព"}</button>
        </div>)}
        <button type="button" disabled={schedule.length >= 20} onClick={() => setSchedule(current => [...current, { id: generateSecureUuid(), time: "", title: "", titleEn: "" }])}>{en ? "Add activity" : "បន្ថែមសកម្មភាព"}</button>
      </fieldset>}
      <section className="studio-flat-group" aria-label={en ? 'Media & Opening' : 'មេឌៀ និងការបើកសំបុត្រអញ្ជើញ'}><header className="studio-flat-group-head"><h2 className="studio-flat-group-title">{en ? 'Media & Opening' : 'មេឌៀ និងការបើកសំបុត្រអញ្ជើញ'}</h2></header><div className="studio-flat-group-body"><PreWeddingVideoEditor eventId={eventId} value={form.preWeddingVideo} english={en} onChange={value => setForm(current => ({ ...current, preWeddingVideo: value }))} /></div></section>
    </>}<Link className="workspace-button" to={eventPath(eventId,'media')}>{en ? 'Media tools' : 'ឧបករណ៍រូបភាព'}</Link></div>
    <fieldset id="settings-access" disabled={isOwner === false} className="event-settings-section"><legend>{en ? 'Privacy & access' : 'ឯកជនភាព និងសិទ្ធិ'}</legend><p>{isOwner === false ? (en ? 'Only the event owner can change access settings.' : 'មានតែម្ចាស់កម្មវិធីអាចប្ដូរសិទ្ធិមើលបាន។') : (en ? 'Private invitations require their access link. Public invitations become discoverable after publication. Changes apply when you save.' : 'ការប្ដូរសិទ្ធិមើលមានប្រសិទ្ធភាពពេលរក្សាទុក។')}</p><label>{en ? "Invitation visibility" : "ការមើលសំបុត្រអញ្ជើញ"}<select value={form.visibility || "PRIVATE"} onChange={e => {
      const nextVis = e.target.value;
      setError('');
      setForm(current => ({ ...current, visibility: nextVis, accessPassword: nextVis === "PASSWORD_PROTECTED" ? current.accessPassword : "" }));
    }}>
      <option value="PRIVATE">{en ? "Private" : "ឯកជន"}</option><option value="PUBLIC">{en ? "Public when published" : "សាធារណៈពេលផ្សាយ"}</option><option value="PASSWORD_PROTECTED">{en ? "Password protected" : "ការពារដោយពាក្យសម្ងាត់"}</option>
    </select></label>
    {form.visibility === "PASSWORD_PROTECTED" && <label>{en ? "Invitation password (leave blank to keep the current password)" : "ពាក្យសម្ងាត់សំបុត្រអញ្ជើញ (ទុកទទេដើម្បីរក្សាពាក្យសម្ងាត់ចាស់)"}<input type="password" autoComplete="new-password" value={form.accessPassword || ""} onChange={e => { setError(''); setForm(current => ({ ...current, accessPassword: e.target.value })); }} /></label>}
    </fieldset>
    <fieldset id="settings-rsvp" disabled={isOwner === false} className="event-settings-section"><legend>{en ? 'RSVP & guests' : 'ការឆ្លើយតប និងភ្ញៀវ'}</legend><label htmlFor="settings-rsvp-deadline">{en ? 'RSVP deadline' : 'ថ្ងៃផុតកំណត់ឆ្លើយតប'}<input id="settings-rsvp-deadline" type="date" max={form.eventDate || undefined} value={form.rsvpDeadline || ''} onChange={e => setForm(current => ({ ...current, rsvpDeadline: e.target.value || null }))} /></label></fieldset>
    <section id="settings-team" className="event-settings-section"><h2>{en ? 'Team & permissions' : 'ក្រុមការងារ និងសិទ្ធិ'}</h2><Link className="workspace-button" to={eventPath(eventId, 'team')}>{en ? 'Open event team' : 'បើកក្រុមការងារ'}</Link></section>
    <div className="event-settings-save"><button className="workspace-button primary" disabled={saving || blocked} type="submit">{saving ? en ? "Saving…" : "កំពុងរក្សាទុក…" : en ? "Save details" : "រក្សាទុក"}</button><span role="status">{saved ? en ? 'Saved to event' : 'បានរក្សាទុកទៅកម្មវិធី' : persistence.dirty ? en ? 'Unsaved changes' : 'មិនទាន់រក្សាទុកការកែប្រែ' : ''}</span>{isOwner !== false && !published && <button type="button" className="workspace-button" onClick={reviewPublication} disabled={saving || blocked}>{en ? 'Review publication' : 'ពិនិត្យមុនផ្សព្វផ្សាយ'}</button>}</div></form>
    {inlinePreview && <div className="invitation-studio essential-live-preview">
      <LivePhoneSimulator data={previewData} eventId={eventId} />
    </div>}
    </div>
    {previewOpen && <Modal isOpen onClose={() => setPreviewOpen(false)} className="studio-preview-sheet" size="full"
      title={uiCopy('មើលសំបុត្រអញ្ជើញជាមុន', 'Invitation preview')} closeLabel={uiCopy('ត្រឡប់ទៅកែសម្រួល', 'Return to editing')}>
      <div className="pe-mobile-preview-drawer"><div className="pe-mobile-preview-drawer-body">
        <LivePhoneSimulator data={previewData} eventId={eventId} onRequestClose={() => setPreviewOpen(false)} />
      </div></div>
    </Modal>}
    <PublishReview open={review} onClose={() => setReview(false)} onConfirm={published ? updatePublishedAccess : publish} onCheck={checkPublication} english={en} publishing={publishing} error={error || persistence.error} visibility={form.visibility} onVisibilityChange={nextVis => { setError(''); setForm(current => ({ ...current, visibility: nextVis, accessPassword: nextVis === 'PASSWORD_PROTECTED' ? current.accessPassword : '' })); }} accessPassword={form.accessPassword} onPasswordChange={nextPass => { setError(''); setForm(current => ({ ...current, accessPassword: nextPass })); }} hasSavedPassword={hasSavedPassword} previewUrl={previewUrl} published={published} />
  </main>;
}
