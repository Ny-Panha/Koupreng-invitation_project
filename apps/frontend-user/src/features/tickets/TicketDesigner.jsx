import { PageSkeleton } from '@/shared/ui/LoadingState';
import { feedback } from '@/shared/feedback/feedback';
import AccessFailureState from '@/shared/access/AccessFailureState';
import { useContext, useEffect, useMemo, useState } from 'react';
import { UNSAFE_NavigationContext, useParams } from 'react-router-dom';
import { registerUnsavedHistoryGuard } from '@/shared/navigation/unsavedHistoryGuard';
import { guestService } from '@/features/guests/api/guestApi';
import { mediaService } from '@/features/invitations/api/mediaApi';
import { ticketService } from './ticketApi';
import TicketPreview from './TicketPreview';
import TicketActions from './TicketActions';
import { useLanguageStore } from '@/stores/useLanguageStore';
import {
  TICKET_CORNER_ORNAMENTS,
  TICKET_FONTS,
  TICKET_FRAMES,
  TICKET_LAYOUTS,
  TICKET_PATTERNS,
  TICKET_QR_POSITIONS,
  TICKET_SCALE_TIERS,
} from './ticketCatalog';
import { Save, Ticket, Eye, Palette, Type, ImagePlus, UsersRound, Check, Sparkles } from 'lucide-react';

export default function TicketDesigner() {
  const { eventId } = useParams();
  return <Designer key={eventId} eventId={eventId} />;
}

function Designer({ eventId }) {
  const en = useLanguageStore((state) => state.lang) === 'en';
  const text = (english, khmer) => (en ? english : khmer);
  const leaveMessage = text(
    'The ticket design has unsaved changes. Leave this page?',
    'រចនាកាតមានការកែប្រែមិនទាន់រក្សាទុក។ តើអ្នកចង់ចាកចេញពីទំព័រនេះឬ?'
  );
  const navigation = useContext(UNSAFE_NavigationContext);
  const [state, setState] = useState({ loading: true });
  const [design, setDesign] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [guestId, setGuestId] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mobilePanel, setMobilePanel] = useState('edit');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState(0);
  const [baseline, setBaseline] = useState('');
  const serial = JSON.stringify(design);
  const dirty = design !== null && serial !== baseline;

  const items = useMemo(
    () => [
      ...new Map(
        [
          ...(state.media?.all || []),
          state.media?.coverImage,
          ...(state.media?.gallery || state.media?.galleryImages || []),
        ]
          .filter((item) => item?.id && item?.mimeType?.startsWith('image/'))
          .map((item) => [item.id, item])
      ).values(),
    ],
    [state.media]
  );

  const guestOptions = useMemo(() => {
    const raw = state.guests;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.content)) return raw.content;
    return [];
  }, [state.guests]);

  const preview = useMemo(() => {
    if (!ticket || !design) return null;
    const mediaUrl = (id) => items.find((item) => String(item.id) === String(id))?.fileUrl || null;
    const customCover = mediaUrl(design.coverMediaId);
    const eventPortraitFallback =
      !design.coverMediaId && design.useEventPortrait !== false
        ? state.media?.coverImage?.fileUrl || ticket.appearance?.coverUrl || null
        : null;
    return {
      ...ticket,
      group: design.showGroup ? ticket.group : null,
      tableName: design.showTable ? ticket.tableName : null,
      seatNumber: design.showTable ? ticket.seatNumber : null,
      seatCount: design.showSeatCount ? ticket.seatCount : null,
      appearance: {
        schemaVersion: 1,
        design,
        backgroundUrl: mediaUrl(design.backgroundMediaId),
        coverUrl: customCover || eventPortraitFallback,
      },
    };
  }, [ticket, design, items, state.media]);

  useEffect(() => {
    let active = true;
    Promise.all([
      ticketService.design(eventId),
      ticketService.ticket(eventId),
      guestService.listByInvitation(eventId),
      mediaService.list(eventId),
    ])
      .then(([appearance, initial, guests, media]) => {
        if (!active) return;
        if (!appearance?.design || !initial) {
          throw new Error('The ticket designer is unavailable for this event or package.');
        }
        setBaseline(JSON.stringify(appearance.design));
        setDesign(appearance.design);
        setTicket(initial);
        setState({ guests, media, appearance });
      })
      .catch((err) => {
        if (active) setState({ error: err.message || 'The ticket designer is unavailable for this event or package.', failure: err });
      });
    return () => { active = false; };
  }, [eventId, retry]);

  useEffect(() => {
    if (!state.appearance) return undefined;
    let active = true;
    setReady(false);
    ticketService
      .ticket(eventId, guestId || null)
      .then((value) => {
        if (active) {
          setTicket(value);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setTicket(null);
          setError(err.message);
        }
      });
    return () => { active = false; };
  }, [guestId, eventId, state.appearance]);

  useEffect(() => {
    if (!dirty) return undefined;
    const navigator = navigation?.navigator;
    const mayLeave = () => window.confirm(leaveMessage);
    const guard = registerUnsavedHistoryGuard(mayLeave);
    const original = {};
    if (navigator) {
      for (const method of ['push', 'replace']) {
        original[method] = navigator[method];
        navigator[method] = function (...args) {
          if (mayLeave()) return original[method].apply(navigator, args);
        };
      }
    }
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      guard.release();
      if (navigator) Object.keys(original).forEach((method) => { navigator[method] = original[method]; });
    };
  }, [dirty, navigation, leaveMessage]);

  if (state.loading) {
    return (
      <section role="main" className="ticket-studio workspace-page" aria-label={text('Loading ticket designer', 'កំពុងទាញយកឧបករណ៍រចនាកាត')}>
        <PageSkeleton layout="ticket" />
      </section>
    );
  }
  if (state.error) {
    return (
      <section role="main" className="ticket-studio workspace-page">
        <AccessFailureState
          error={state.failure || state.error}
          feature="QR_INVITATIONS"
          permission="MANAGE_INVITATION"
          ownerOnly
          onRetry={() => {
            setState({ loading: true });
            setRetry((n) => n + 1);
          }}
        />
      </section>
    );
  }

  const update = (key, value) => {
    setNotice('');
    setDesign((current) => ({ ...current, [key]: value }));
  };

  function applyPreset(preset) {
    setNotice('');
    setDesign((current) => ({
      ...current,
      layout: preset.id,
      accent: preset.accent,
      primaryColor: preset.primary,
    }));
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    setSaving(true);
    setError('');
    try {
      const saved = await ticketService.save(eventId, design);
      setBaseline(JSON.stringify(saved.design));
      setDesign(saved.design);
      setNotice(text('Ticket design saved for this event', 'បានរក្សាទុករចនាកាតសម្រាប់កម្មវិធីនេះ'));
      setState((value) => ({ ...value, appearance: saved }));
    } catch (err) {
      setError(err.message || 'Save failed. Retry. If the design changed elsewhere, reload first.');
    } finally {
      setBusy(false);
      setSaving(false);
    }
  }

  async function upload(event, key) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      setError(text('Choose a JPEG, PNG or WebP under 5 MB.', 'សូមជ្រើសរើសរូបភាព JPEG, PNG ឬ WebP ទំហំក្រោម 5 MB។'));
      return;
    }
    setBusy(true);
    setUploading(true);
    setUploadProgress(0);
    setError('');
    try {
      const image = await mediaService.uploadTicketImage(eventId, file, (progress) => {
        if (progress.total) setUploadProgress(Math.round((progress.loaded / progress.total) * 100));
      });
      if (!image?.id) throw new Error('The server did not return the uploaded image.');
      setState((value) => ({ ...value, media: { ...value.media, all: [...(value.media?.all || []), image] } }));
      update(key, image.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setUploading(false);
    }
  }

  return (
    <section role="main" className="ticket-studio workspace-page" data-mobile-panel={mobilePanel}>
      <header className="dash-page-header ticket-designer-header">
        <div>
          <h1>
            <Ticket size={27} strokeWidth={1.5} aria-hidden="true" />
            {text('Ticket designer', 'រចនាកាតអញ្ជើញ')}
          </h1>
          <p>{ticket?.title}</p>
        </div>
        <div className="ticket-header-actions">
          <p className="ticket-save-status" role="status" data-dirty={dirty}>
            {!dirty && <Check size={14} aria-hidden="true" />}
            {notice ? text('Saved', 'បានរក្សាទុក') : dirty ? text('Unsaved design', 'ការកែប្រែមិនទាន់រក្សាទុក') : text('Saved design', 'បានរក្សាទុករចនា')}
          </p>
          <button className="ticket-save-button" disabled={busy || !dirty} onClick={save}>
            <Save size={18} aria-hidden="true" />
            {uploading ? text('Uploading…', 'កំពុងបញ្ចូល…') : saving ? text('Saving…', 'កំពុងរក្សាទុក…') : text('Save design', 'រក្សាទុករចនា')}
          </button>
        </div>
      </header>

      {uploading && (
        <div className="ticket-upload-status" role="status">
          {uploadProgress}%
          <progress aria-label={text('Image upload progress', 'ដំណើរការបញ្ចូលរូបភាព')} value={uploadProgress} max="100" />
        </div>
      )}

      <div className="ticket-mobile-switch" role="group" aria-label={text('Ticket workspace', 'ផ្ទាំងរចនាកាត')}>
        <button type="button" aria-pressed={mobilePanel === 'edit'} onClick={() => setMobilePanel('edit')}>
          {text('Edit', 'កែសម្រួល')}
        </button>
        <button type="button" aria-pressed={mobilePanel === 'preview'} onClick={() => setMobilePanel('preview')}>
          {text('Preview & export', 'មើល និងទាញយក')}
        </button>
      </div>

      {error && <p className="ticket-error-banner" role="alert">{error}</p>}

      <div className="ticket-designer-grid">
        <fieldset disabled={busy} className="ticket-design-controls">
          <legend>{text('Customize your ticket', 'កែសម្រួលកាតរបស់អ្នក')}</legend>

          <section className="ticket-control-section">
            <h2><Palette size={18} aria-hidden="true" />{text('Style', 'រចនាប័ទ្ម')}</h2>

            <div className="ticket-preset-swatches" role="group" aria-label={text('Khmer & modern ticket presets', 'គំរូរចនាកាត')}>
              {TICKET_LAYOUTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`ticket-swatch-btn ${design.layout === preset.id ? 'is-active' : ''}`}
                  aria-pressed={design.layout === preset.id}
                  onClick={() => applyPreset(preset)}
                >
                  <span className="ticket-swatch-dot" style={{ background: preset.paper, borderColor: preset.accent }} aria-hidden="true" />
                  <span>{en ? preset.nameEn : preset.nameKm}</span>
                </button>
              ))}
            </div>

            <label>
              {text('Layout', 'រចនាប័ទ្ម')}
              <select value={design.layout} onChange={(e) => update('layout', e.target.value)}>
                {TICKET_LAYOUTS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {en ? preset.nameEn : `${preset.nameKm} (${preset.nameEn})`}
                  </option>
                ))}
              </select>
            </label>

            <div className="ticket-control-pair">
              <label>
                {text('Accent', 'ពណ៌លម្អ')}
                <input type="color" value={design.accent || '#967037'} onChange={(e) => update('accent', e.target.value)} />
              </label>
              <label>
                {text('Primary text color', 'ពណ៌អក្សរចម្បង')}
                <input type="color" value={design.primaryColor || '#17372d'} onChange={(e) => update('primaryColor', e.target.value)} />
              </label>
            </div>

            <div className="ticket-control-pair">
              <label>
                {text('Frame', 'ស៊ុម')}
                <select value={design.frame} onChange={(e) => update('frame', e.target.value)}>
                  {TICKET_FRAMES.map((item) => (
                    <option value={item.id} key={item.id}>{text(item.en, item.km)}</option>
                  ))}
                </select>
              </label>
              <label>
                {text('Corner ornament', 'ក្បាច់ជ្រុង')}
                <select value={design.cornerOrnament || 'KBACH_CLASSIC'} onChange={(e) => update('cornerOrnament', e.target.value)}>
                  {TICKET_CORNER_ORNAMENTS.map((item) => (
                    <option value={item.id} key={item.id}>{text(item.en, item.km)}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="ticket-control-pair">
              <label>
                {text('Background pattern', 'ក្រឡាផ្ទៃខាងក្រោយ')}
                <select value={design.backgroundPattern || 'NONE'} onChange={(e) => update('backgroundPattern', e.target.value)}>
                  {TICKET_PATTERNS.map((item) => (
                    <option value={item.id} key={item.id}>{text(item.en, item.km)}</option>
                  ))}
                </select>
              </label>
              <label>
                {text('Heading font', 'អក្សរចំណងជើង')}
                <select value={design.font} onChange={(e) => update('font', e.target.value)}>
                  {TICKET_FONTS.map((font) => (
                    <option key={font.id} value={font.id}>{font.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="ticket-control-pair">
              <label>
                {text('Font scale', 'ទំហំអក្សរ')}
                <select value={design.fontScale || 'MD'} onChange={(e) => update('fontScale', e.target.value)}>
                  {TICKET_SCALE_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>{text(tier.en, tier.km)}</option>
                  ))}
                </select>
              </label>
              <label>
                {text('QR size', 'ទំហំ QR')}
                <select value={design.qrSize || 'MD'} onChange={(e) => update('qrSize', e.target.value)}>
                  {TICKET_SCALE_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>{text(tier.en, tier.km)}</option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              {text('QR alignment', 'ទីតាំង QR លើកាត')}
              <select value={design.qrPosition || 'BOTTOM'} onChange={(e) => update('qrPosition', e.target.value)}>
                {TICKET_QR_POSITIONS.map((pos) => (
                  <option key={pos.id} value={pos.id}>{text(pos.en, pos.km)}</option>
                ))}
              </select>
            </label>
          </section>

          <section className="ticket-control-section">
            <h2><Type size={18} aria-hidden="true" />{text('Wording', 'អត្ថបទ')}</h2>
            <label>
              {text('Header', 'សារខាងលើ')}
              <input maxLength={100} value={design.header || ''} onChange={(e) => update('header', e.target.value)} />
            </label>
            <label>
              {text('Ceremony label override', 'ស្លាកពិធី (ជាជម្រើស)')}
              <input
                maxLength={80}
                value={design.ceremonyLabel || ''}
                placeholder={text('e.g. សិរីមង្គលអាពាហ៍ពិពាហ៍ / Evening Reception', 'ឧ. ពិធីមង្គលការពេលល្ងាច')}
                onChange={(e) => update('ceremonyLabel', e.target.value)}
              />
            </label>
            <label>
              {text('Footer', 'សារខាងក្រោម')}
              <textarea maxLength={200} value={design.footer || ''} onChange={(e) => update('footer', e.target.value)} />
            </label>
          </section>

          <section className="ticket-control-section">
            <h2><ImagePlus size={18} aria-hidden="true" />{text('Artwork', 'រូបភាព')}</h2>
            <label className="ticket-checkbox" style={{ marginBottom: 14 }}>
              <input
                type="checkbox"
                checked={design.useEventPortrait !== false}
                onChange={(e) => update('useEventPortrait', e.target.checked)}
              />
              <span>
                <Sparkles size={14} aria-hidden="true" style={{ display: 'inline-block', marginInlineEnd: 6, verticalAlign: '-2px' }} />
                {text('Use event couple portrait automatically when custom cover is empty', 'ប្រើរូបថតគូស្វាមីភរិយាពីកម្មវិធីស្វ័យប្រវត្តិ (ពេលមិនជ្រើសរូបថ្មី)')}
              </span>
            </label>

            {[
              ['coverMediaId', text('Cover image', 'រូបក្រប')],
              ['backgroundMediaId', text('Background', 'ផ្ទៃខាងក្រោយ')],
            ].map(([key, label]) => (
              <div className="ticket-media-control" key={key}>
                <label>
                  {label}
                  <select value={design[key] || ''} onChange={(e) => update(key, Number(e.target.value) || null)}>
                    <option value="">{text('None', 'គ្មានរូបភាព')}</option>
                    {items.map((item) => (
                      <option value={item.id} key={item.id}>{item.originalFilename || `Image ${item.id}`}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {text('Upload or replace', 'បញ្ចូល ឬប្ដូររូប')}
                  <input type="file" aria-label={`${text('Upload', 'បញ្ចូលរូបភាព')} ${label}`} accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e, key)} />
                </label>
                <button type="button" disabled={!design[key]} onClick={() => update(key, null)}>
                  {text('Remove', 'ដករូបចេញ')} · {label}
                </button>
              </div>
            ))}

            {items
              .filter(
                (item) =>
                  item.mediaType === 'TICKET_IMAGE' &&
                  ![design.coverMediaId, design.backgroundMediaId, state.appearance?.design?.coverMediaId, state.appearance?.design?.backgroundMediaId].includes(item.id)
              )
              .map((item) => (
                <div className="ticket-unused-asset" key={item.id}>
                  <span>{item.originalFilename}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (!await feedback.confirm({ message: text('Delete this unused ticket image?', 'លុបរូបកាតដែលមិនប្រើនេះឬ?'), destructive: true })) return;
                      setBusy(true);
                      setError('');
                      try {
                        await mediaService.remove(eventId, item.id);
                        setState((current) => ({ ...current, media: { ...current.media, all: current.media.all.filter((asset) => asset.id !== item.id) } }));
                      } catch (err) {
                        setError(err.message);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    {text('Delete unused image', 'លុបរូបមិនប្រើ')}
                  </button>
                </div>
              ))}

            <label>
              {text('Cover fit', 'របៀបដាក់រូបក្រប')}
              <select value={design.coverFit || 'COVER'} onChange={(e) => update('coverFit', e.target.value)}>
                <option value="COVER">{text('Fill frame', 'បំពេញស៊ុម')}</option>
                <option value="CONTAIN">{text('Show entire image', 'បង្ហាញរូបទាំងមូល')}</option>
              </select>
            </label>
            <label>
              {text('Horizontal focal point', 'ចំណុចរូបផ្ដេក')}
              <input type="range" min="0" max="100" value={design.coverFocusX ?? 50} onChange={(e) => update('coverFocusX', Number(e.target.value))} />
            </label>
            <label>
              {text('Vertical focal point', 'ចំណុចរូបបញ្ឈរ')}
              <input type="range" min="0" max="100" value={design.coverFocusY ?? 50} onChange={(e) => update('coverFocusY', Number(e.target.value))} />
            </label>
            <label>
              {text('Background opacity', 'កម្រិតច្បាស់ផ្ទៃខាងក្រោយ')}
              <input type="range" min="0" max="0.4" step="0.01" value={design.backgroundOpacity ?? 0.12} onChange={(e) => update('backgroundOpacity', Number(e.target.value))} />
            </label>
          </section>

          <section className="ticket-control-section">
            <h2><UsersRound size={18} aria-hidden="true" />{text('Guest details', 'ព័ត៌មានភ្ញៀវ')}</h2>
            {[
              ['showTable', text('Table & seat', 'តុ និងកៅអី')],
              ['showSeatCount', text('Guest count', 'ចំនួនភ្ញៀវ')],
              ['showGroup', text('Guest group', 'ក្រុមភ្ញៀវ')],
              ['showDate', text('Event date & time', 'ថ្ងៃខែ និងម៉ោងពិធី')],
              ['showVenue', text('Venue name', 'ឈ្មោះទីតាំង')],
              ['showCeremonyLabel', text('Ceremony header label', 'ស្លាកក្បាលពិធី')],
            ].map(([key, label]) => (
              <label className="ticket-checkbox" key={key}>
                <input type="checkbox" checked={design[key] !== false} onChange={(e) => update(key, e.target.checked)} />
                {label}
              </label>
            ))}
          </section>

          <button
            type="button"
            className="ticket-reset-button"
            disabled={!dirty}
            onClick={async () => {
              if (await feedback.confirm({ message: text('Discard unsaved ticket design changes?', 'បោះបង់ការកែប្រែរចនាកាតដែលមិនទាន់រក្សាទុកឬ?'), destructive: true })) {
                setDesign(JSON.parse(baseline));
              }
            }}
          >
            {text('Reset changes', 'កំណត់ឡើងវិញ')}
          </button>
        </fieldset>

        <div className="ticket-preview-panel">
          <h2><Eye size={20} aria-hidden="true" />{text('Live preview', 'មើលជាមុន')}</h2>
          <label className="ticket-guest-select">
            {text('Preview recipient', 'ភ្ញៀវសម្រាប់មើលជាមុន')}
            <select value={guestId} onChange={(e) => setGuestId(e.target.value)}>
              <option value="">{text('General invitation · no guest check-in', 'សំបុត្រអញ្ជើញទូទៅ · គ្មានការកត់ត្រាវត្តមានភ្ញៀវ')}</option>
              {guestOptions.map((guest) => (
                <option key={guest.id} value={guest.id}>{guest.guestName}</option>
              ))}
            </select>
          </label>
          {preview && (
            <>
              <div className="ticket-preview-stage">
                <TicketPreview ticket={preview} onReady={setReady} />
              </div>
              <TicketActions ticket={preview} ready={ready && !dirty} />
              {dirty && <p className="workspace-notice">{text('Save the design before downloading or sharing.', 'រក្សាទុករចនាមុនទាញយក ឬចែករំលែក។')}</p>}
              <p className="ticket-print-note">
                {text(
                  'The ticket downloads as a 1173 × 2016 PNG for print. Keep the white area around the QR clear so guests can scan it easily.',
                  'សំបុត្រទាញយកជា PNG ទំហំ 1173 × 2016 សម្រាប់បោះពុម្ព។ រក្សាផ្ទៃពណ៌សជុំវិញ QR ដើម្បីងាយស្រួលស្កេន។'
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
