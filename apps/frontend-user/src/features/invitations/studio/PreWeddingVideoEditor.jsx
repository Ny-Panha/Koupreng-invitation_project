import FeatureAccessCard from '@/shared/access/FeatureAccessCard';
import { feedback } from '@/shared/feedback/feedback';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Play, Sparkles, Trash2, UploadCloud, X } from 'lucide-react';
import { useEventWorkspace } from '@/features/events/workspace/EventContext';
import { mediaService } from '../api/mediaApi';
import { validateLibraryFile } from '../mediaLibraryModel';
import CinematicVideoOpening from '@/features/templates/shared/Openings/CinematicVideoOpening';
import './PreWeddingVideoEditor.css';

function friendlyVideoLabel(item, index, english) {
  if (!item) return english ? 'Pre-wedding film' : 'វីដេអូមុនអាពាហ៍ពិពាហ៍';
  const raw = String(item.originalFilename || '').trim();
  if (!raw || /^[a-f0-9-]{20,}|^(?:video|vid|img|dsc|mov|pxl|whatsapp|screen)[_-]?\d+/i.test(raw)) {
    return english ? `Pre-wedding film #${index + 1}` : `វីដេអូអនុស្សាវរីយ៍ #${index + 1}`;
  }
  return raw;
}

function friendlySize(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(num / 1024)} KB`;
}

export default function PreWeddingVideoEditor({ eventId, value, onChange, english, presentation, onPresentationChange }) {
  const workspace = useEventWorkspace();
  const entitled = workspace?.access?.ownerFeatures?.includes('PRE_WEDDING_VIDEO') === true;
  const text = (en, kh) => (english ? en : kh);
  const uploadInputId = useId();
  const fileInputRef = useRef(null);
  const currentEvent = useRef(eventId);
  useEffect(() => {
    currentEvent.current = eventId;
    return () => { currentEvent.current = null; };
  }, [eventId]);

  const [libraryResult, setLibraryResult] = useState(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const library = libraryResult && libraryResult.eventId === eventId ? libraryResult.media : null;
  const setLibrary = (update) =>
    setLibraryResult((current) => ({
      eventId,
      media: typeof update === 'function' ? update(current && current.eventId === eventId ? current.media : null) : update,
    }));

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(false);
  const config = value || { enabled: false, videoMediaId: null, posterMediaId: null };

  useEffect(() => {
    if (!entitled || !/^[1-9]\d*$/.test(String(eventId))) return undefined;
    let active = true;
    mediaService
      .list(eventId)
      .then((media) => {
        if (active) {
          setLibraryResult({ eventId, media });
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [eventId, entitled]);

  const loadVideo = useCallback(
    (signal) => mediaService.ownerCinematicContent(eventId, config.videoMediaId, signal),
    [eventId, config.videoMediaId]
  );

  const videos = (library?.all || []).filter((item) => item.mediaType === 'PRE_WEDDING_VIDEO');
  const posters = [library?.coverImage, ...(library?.galleryImages || [])].filter(
    (item) => item?.id && /^image\//.test(item.mimeType)
  );
  const selectedVideo = videos.find((item) => item.id === config.videoMediaId) || null;
  const selectedPoster = posters.find((item) => item.id === config.posterMediaId) || null;

  async function processFile(file) {
    if (!file || busy || !library) return;
    const invalid = validateLibraryFile(file, 'video');
    if (invalid) {
      setError(text('Choose an MP4 or WebM video up to 50 MB.', 'សូមជ្រើសរើសវីដេអូ MP4 ឬ WebM ទំហំមិនលើស 50 MB។'));
      return;
    }
    setBusy(true);
    setError('');
    setProgress(0);
    setPreview(false);
    try {
      const uploaded = await mediaService.uploadPreWeddingVideo(eventId, file, (event) => {
        if (event.total) setProgress(Math.round((event.loaded / event.total) * 100));
      });
      if (currentEvent.current !== eventId) return;
      const refreshed = await mediaService.list(eventId).catch(() => null);
      if (currentEvent.current !== eventId) return;
      setLibrary((current) => refreshed || { ...current, all: [...(current?.all || []), uploaded] });
      onChange({ ...config, enabled: true, videoMediaId: uploaded.id });
    } catch (err) {
      setError(err.message || text('Upload failed. Try again.', 'មិនអាចបញ្ចូលបាន។ សូមព្យាយាមម្ដងទៀត។'));
      feedback.explain(err, { event: workspace, feature: 'PRE_WEDDING_VIDEO', permission: 'MANAGE_INVITATION' });
    } finally {
      setBusy(false);
    }
  }

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    void processFile(file);
  }

  async function handleRemoveSelected() {
    const ok = await feedback.confirm?.({
      message: text(
        'Detach this pre-wedding video from your invitation opening?',
        'ដកវីដេអូមុនអាពាហ៍ពិពាហ៍ចេញពីការបើកសំបុត្រអញ្ជើញ?'
      ),
      destructive: true,
    });
    if (ok === false) return;
    setPreview(false);
    onChange({ enabled: false, videoMediaId: null, posterMediaId: config.posterMediaId });
  }

  async function handleDeleteUnused(asset) {
    const ok = await feedback.confirm?.({
      message: text(
        'Permanently delete this unused video file?',
        'លុបឯកសារវីដេអូដែលមិនប្រើនេះជាអចិន្ត្រៃយ៍?'
      ),
      destructive: true,
    });
    if (ok === false) return;
    setBusy(true);
    setError('');
    try {
      await mediaService.remove(eventId, asset.id);
      setLibrary((current) => ({ ...current, all: (current?.all || []).filter((a) => a.id !== asset.id) }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="studio-video-editor" aria-label={text('Premium cinematic opening', 'ការបើកវីដេអូ Premium')}>
      <div className="studio-video-header-card">
        <div className="studio-video-header-copy">
          <h3 className="studio-video-header-title">
            <Sparkles size={16} aria-hidden="true" />
            <span>{text('Cinematic Pre-Wedding Film', 'វីដេអូមុនអាពាហ៍ពិពាហ៍')}</span>
          </h3>
          <p className="studio-video-header-desc">
            {text(
              'Optional muted film shown right after opening your cover. Guests can skip anytime while your wedding music keeps playing.',
              'វីដេអូជាជម្រើស (បិទសំឡេងស្វ័យប្រវត្តិ) បង្ហាញបន្ទាប់ពីបើកក្របសំបុត្រអញ្ជើញ ហើយភ្ញៀវអាចរំលងបានភ្លាមៗ។'
            )}
          </p>
        </div>

        <label className="studio-video-toggle-pill">
          <input
            type="checkbox"
            checked={config.enabled === true}
            disabled={busy || (!entitled && !config.enabled) || (entitled && !config.videoMediaId && !config.enabled)}
            onChange={(event) => onChange({ ...config, enabled: event.target.checked })}
          />
          <span>{text('Enable pre-wedding video', 'បើកវីដេអូមុនអាពាហ៍ពិពាហ៍')}</span>
        </label>
      </div>

      {!entitled && <FeatureAccessCard feature="PRE_WEDDING_VIDEO" permission="MANAGE_INVITATION" />}
      {error && <p className="workspace-notice" role="alert">{error}</p>}

      {presentation && (
        <fieldset className="studio-royal-video" disabled={!entitled || busy}>
          <legend>{text('Video scene presentation', 'ទិដ្ឋភាពបង្ហាញវីដេអូ')}</legend>
          <div className="pe-grid-2">
            <label className="pe-label">
              {text('Video fit', 'ទំហំវីដេអូ')}
              <select className="pe-input" value={presentation.fit || 'cover'} onChange={(e) => onPresentationChange({ ...presentation, fit: e.target.value })}>
                <option value="contain">{text('Show full video', 'បង្ហាញវីដេអូពេញ')}</option>
                <option value="cover">{text('Fill frame', 'បំពេញស៊ុម')}</option>
              </select>
            </label>
            <label className="pe-label">
              {text('Video transition', 'ចលនាប្ដូរវីដេអូ')}
              <select className="pe-input" value={presentation.transition || 'fade'} onChange={(e) => onPresentationChange({ ...presentation, transition: e.target.value })}>
                <option value="fade">{text('Soft fade', 'ប្ដូរស្រាល')}</option>
                <option value="none">{text('Immediate', 'ភ្លាមៗ')}</option>
              </select>
            </label>
            <label className="pe-label">
              {text('After the video', 'ក្រោយវីដេអូ')}
              <select className="pe-input" value={presentation.endBehavior || 'collapse'} onChange={(e) => onPresentationChange({ ...presentation, endBehavior: e.target.value })}>
                <option value="collapse">{text('Continue into wedding information', 'បន្តទៅព័ត៌មានមង្គលការ')}</option>
                <option value="poster">{text('Keep a poster and replay link', 'រក្សារូបមុខ និងចាក់ឡើងវិញ')}</option>
              </select>
            </label>
          </div>
          <div className="studio-video-check-grid">
            {[
              ['footer', 'Show royal footer', 'បង្ហាញលម្អខាងក្រោម'],
              ['replay', 'Allow video replay', 'អនុញ្ញាតចាក់ឡើងវិញ'],
              ['followUpPhotos', 'Show portraits after video', 'បង្ហាញរូបថតក្រោយវីដេអូ'],
            ].map(([key, en, kh]) => (
              <label className="studio-inline-check" key={key}>
                <input
                  type="checkbox"
                  checked={key === 'followUpPhotos' ? presentation[key] === true : presentation[key] !== false}
                  onChange={(e) => onPresentationChange({ ...presentation, [key]: e.target.checked })}
                />
                <span>{text(en, kh)}</span>
              </label>
            ))}
          </div>
          <div className="pe-grid-2">
            {['positionX', 'positionY'].map((key, index) => (
              <label key={key} className="pe-label">
                <span>{text(index ? 'Video vertical focus' : 'Video horizontal focus', index ? 'ទីតាំងវីដេអូបញ្ឈរ' : 'ទីតាំងវីដេអូផ្ដេក')} ({presentation[key] ?? (index ? 40 : 50)}%)</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={presentation[key] ?? (index ? 40 : 50)}
                  onChange={(e) => onPresentationChange({ ...presentation, [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {entitled && (
        <>
          <div
            className={`studio-video-dropzone ${dragOver ? 'is-dragover' : ''} ${busy || !library ? 'is-disabled' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy && library) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer?.files?.[0];
              void processFile(file);
            }}
          >
            <div className="studio-video-dropzone-icon" aria-hidden="true">
              <UploadCloud size={22} />
            </div>
            <strong>{text('Drop a pre-wedding video or browse from device', 'ទម្លាក់វីដេអូនៅទីនេះ ឬជ្រើសពីឧបករណ៍')}</strong>
            <span className="studio-video-dropzone-meta">{text('MP4 or WebM · Up to 50 MB', 'MP4 ឬ WebM · អតិបរមា 50 MB')}</span>
            <label htmlFor={uploadInputId} className="studio-video-file-input-overlay">
              <span className="sr-only">{text('Upload or replace video · MP4 / WebM · 50 MB', 'បញ្ចូល ឬប្ដូរវីដេអូ · MP4 / WebM · 50 MB')}</span>
              <input
                id={uploadInputId}
                ref={fileInputRef}
                disabled={busy || !library}
                type="file"
                accept="video/mp4,video/webm"
                onChange={upload}
              />
            </label>
          </div>

          {busy && (
            <div className="studio-video-progress-box" role="status">
              <span>{text('Uploading video', 'កំពុងបញ្ចូលវីដេអូ')} {progress}%</span>
              <progress className="studio-video-progress-bar" max="100" value={progress} aria-label={text('Video upload progress', 'ដំណើរការបញ្ចូលវីដេអូ')} />
            </div>
          )}

          {selectedVideo && (
            <div className="studio-video-card-selected">
              <div className="studio-video-thumb-box" aria-hidden="true">
                {selectedPoster?.fileUrl ? (
                  <img src={selectedPoster.fileUrl} alt="" />
                ) : (
                  <Film size={24} />
                )}
              </div>
              <div className="studio-video-selected-info">
                <p className="studio-video-selected-name">
                  {friendlyVideoLabel(selectedVideo, videos.indexOf(selectedVideo), english)}
                </p>
                <p className="studio-video-selected-sub">
                  {[
                    friendlySize(selectedVideo.sizeBytes),
                    config.enabled ? text('Active in invitation opening', 'កំពុងបើកលើការបើកធៀប') : text('Attached (toggle above to enable)', 'បានភ្ជាប់ (បើកប៊ូតុងខាងលើ)'),
                  ].filter(Boolean).join(' · ')}
                </p>
                <div className="workspace-actions">
                  <button
                    className="workspace-button primary"
                    type="button"
                    disabled={!config.videoMediaId || busy}
                    onClick={() => setPreview((v) => !v)}
                  >
                    {preview ? <X size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                    <span>{preview ? text('Close video preview', 'បិទវីដេអូមើលជាមុន') : text('Preview video', 'មើលវីដេអូជាមុន')}</span>
                  </button>
                  <button
                    type="button"
                    className="workspace-button"
                    disabled={!config.videoMediaId || busy}
                    onClick={handleRemoveSelected}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{text('Remove selected video', 'ដកវីដេអូដែលបានជ្រើស')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {preview && (
            <CinematicVideoOpening
              stageOnly
              alwaysMuted={Boolean(presentation)}
              english={english}
              loadVideo={loadVideo}
              posterUrl={selectedPoster?.fileUrl}
              onOpen={() => setPreview(false)}
            />
          )}

          <div className="studio-video-poster-strip">
            <label className="pe-label" data-studio-field="video">
              {text('Pre-wedding video', 'វីដេអូមុនអាពាហ៍ពិពាហ៍')}
              <select
                className="pe-input"
                disabled={busy}
                value={config.videoMediaId || ''}
                onChange={(event) => {
                  setPreview(false);
                  onChange({
                    ...config,
                    videoMediaId: Number(event.target.value) || null,
                    enabled: event.target.value ? config.enabled : false,
                  });
                }}
              >
                <option value="">{text('No video', 'គ្មានវីដេអូ')}</option>
                {videos.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.originalFilename}
                  </option>
                ))}
              </select>
            </label>

            <label className="pe-label" data-studio-field="poster">
              {text('Poster / thumbnail', 'រូបមុខវីដេអូ')}
              <select
                className="pe-input"
                disabled={busy}
                value={config.posterMediaId || ''}
                onChange={(event) => onChange({ ...config, posterMediaId: Number(event.target.value) || null })}
              >
                <option value="">{text('No poster', 'គ្មានរូបមុខ')}</option>
                {posters.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.originalFilename}
                  </option>
                ))}
              </select>
            </label>

            {posters.length > 0 && (
              <div className="studio-video-poster-thumbs" data-studio-field="poster" role="group" aria-label={text('Visual poster selector', 'ជ្រើសរូបមុខវីដេអូ')}>
                <button
                  type="button"
                  className={`studio-video-poster-chip ${!config.posterMediaId ? 'is-selected' : ''}`}
                  onClick={() => onChange({ ...config, posterMediaId: null })}
                  title={text('No poster', 'គ្មានរូបមុខ')}
                >
                  <ImageIcon size={16} aria-hidden="true" />
                </button>
                {posters.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`studio-video-poster-chip ${config.posterMediaId === item.id ? 'is-selected' : ''}`}
                    onClick={() => onChange({ ...config, posterMediaId: item.id })}
                    title={item.originalFilename || text('Poster image', 'រូបមុខ')}
                  >
                    {item.fileUrl ? <img src={item.fileUrl} alt="" loading="lazy" /> : <ImageIcon size={16} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {videos.filter((item) => item.id !== config.videoMediaId).length > 0 && (
            <div className="studio-video-library-list">
              {videos
                .filter((item) => item.id !== config.videoMediaId)
                .map((item, idx) => (
                  <div className="studio-video-library-row" key={item.id}>
                    <span>{friendlyVideoLabel(item, idx, english)}</span>
                    <button
                      type="button"
                      className="workspace-button"
                      disabled={busy}
                      onClick={() => handleDeleteUnused(item)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>{text('Delete unused video', 'លុបវីដេអូមិនប្រើ')}</span>
                    </button>
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
