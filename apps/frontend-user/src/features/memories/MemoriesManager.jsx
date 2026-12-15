import { useCallback, useEffect, useState } from 'react';
import { Camera, Check, Copy, Image as ImageIcon, KeyRound, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { feedback } from '@/shared/feedback/feedback';
import { toast } from '@/shared/ui/toast';
import Modal from '@/shared/ui/Modal';
import { memoryApi } from './api/memoryApi';
import './MemoriesManager.css';

function MemoryBlobImage({ invitationId, memoryId, alt }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = '';
    memoryApi
      .fetchOwnerImageBlob(invitationId, memoryId, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted || !(blob instanceof Blob)) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [invitationId, memoryId]);

  if (!src) return <ImageIcon size={24} aria-hidden="true" />;
  return <img src={src} alt={alt} loading="lazy" />;
}

export default function MemoriesManager({ invitationId, english = false }) {
  const text = useCallback((en, kh) => (english ? en : kh), [english]);
  const [data, setData] = useState({ items: [], counts: { approved: 0, pending: 0, rejected: 0 } });
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [albumName, setAlbumName] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(null);
  const [savingPhoto, setSavingPhoto] = useState(null);
  const [passes, setPasses] = useState([]);
  const [passLabel, setPassLabel] = useState('');
  const [createdPass, setCreatedPass] = useState(null);
  const [creatingPass, setCreatingPass] = useState(false);
  const [error, setError] = useState('');

  const loadAll = useCallback(async (page = 0) => {
    if (!invitationId) return;
    setLoading(true);
    setError('');
    try {
      const [memRes, passRes] = await Promise.all([
        memoryApi.listOwner(invitationId, { page, size: 48 }),
        memoryApi.listPhotographerPasses(invitationId).catch(() => []),
      ]);
      setData(memRes || { items: [], counts: { approved: 0, pending: 0, rejected: 0 } });
      setPasses(Array.isArray(passRes) ? passRes : []);
    } catch (err) {
      setError(err.message || text('Could not load memories.', 'មិនអាចទាញយកវិចិត្រសាលអនុស្សាវរីយ៍បានទេ។'));
    } finally {
      setLoading(false);
    }
  }, [invitationId, text]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleOwnerUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length || uploading) return;
    if (files.length > 10) {
      setError(text('Choose up to 10 photos per upload.', 'សូមជ្រើសរើសរូបថតមិនលើសពី ១០ សន្លឹកក្នុងមួយដង។'));
      return;
    }
    const formData = new FormData();
    files.slice(0, 10).forEach((f) => formData.append('files', f));
    if (albumName.trim()) formData.append('albumName', albumName.trim());
    if (uploadCaption.trim()) formData.append('caption', uploadCaption.trim());
    setProgress(0);
    setUploading(true);
    setError('');
    try {
      await memoryApi.uploadOwner(invitationId, formData, event => {
        if (event.total) setProgress(Math.round(event.loaded / event.total * 100));
      });
      setUploadCaption('');
      toast.success(text('Photos uploaded to wedding memories.', 'បានបង្ហោះរូបភាពអនុស្សាវរីយ៍ជោគជ័យ។'));
      await loadAll();
    } catch (err) {
      setError(err.message || text('Upload failed.', 'បង្ហោះមិនជោគជ័យ។'));
    } finally {
      setUploading(false);
    }
  }

  async function savePhotoDetails(event, item) {
    event.preventDefault();
    if (savingPhoto != null) return;
    const fields = new FormData(event.currentTarget);
    const order = fields.get('displayOrder');
    setSavingPhoto(item.id);
    setError('');
    try {
      await memoryApi.updateMetadata(invitationId, item.id, {
        albumName: fields.get('albumName'),
        caption: fields.get('caption'),
        displayOrder: order === '' ? null : Number(order),
      });
      toast.success(text('Photo details saved.', 'បានរក្សាទុកព័ត៌មានរូបថត។'));
      await loadAll(data.page || 0);
    } catch (err) {
      setError(err.message || text('Could not save photo details.', 'មិនអាចរក្សាទុកព័ត៌មានរូបថតបានទេ។'));
    } finally {
      setSavingPhoto(null);
    }
  }

  async function handleModerate(memoryId, status) {
    try {
      await memoryApi.moderate(invitationId, memoryId, status);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(memoryId) {
    const ok = await feedback.confirm?.({
      message: text('Delete this photo from the event memories?', 'លុបរូបភាពនេះចេញពីអនុស្សាវរីយ៍ឬ?'),
      destructive: true,
    });
    if (ok === false) return;
    try {
      await memoryApi.remove(invitationId, memoryId);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreatePass(event) {
    event.preventDefault();
    if (!passLabel.trim() || creatingPass) return;
    setCreatingPass(true);
    setError('');
    try {
      const created = await memoryApi.createPhotographerPass(invitationId, passLabel.trim());
      setCreatedPass(created);
      setPassLabel('');
      await loadAll();
    } catch (err) {
      setError(err.message || text('Could not create photographer pass.', 'មិនអាចបង្កើតសិទ្ធិអ្នកថតរូបបានទេ។'));
    } finally {
      setCreatingPass(false);
    }
  }

  async function handleRevokePass(passId) {
    const ok = await feedback.confirm?.({
      message: text('Revoke this photographer upload link immediately?', 'ដកហូតតំណបង្ហោះរបស់អ្នកថតរូបនេះភ្លាមៗឬ?'),
      destructive: true,
    });
    if (ok === false) return;
    try {
      await memoryApi.revokePhotographerPass(invitationId, passId);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const counts = data.counts || { approved: 0, pending: 0, rejected: 0 };
  const currentPhotos = Array.isArray(data.items) ? data.items : [];
  const items = currentPhotos.filter((item) => filter === 'ALL' || item.moderationStatus === filter);
  const page = data.page ?? 0;

  const albumPresets = [text('Day 1', 'ថ្ងៃទី១'), text('Day 2', 'ថ្ងៃទី២'), text('Ceremony', 'ពិធីមង្គលការ')];
  const albumNames = [...new Set([...albumPresets, ...currentPhotos.map(item => item.albumName).filter(Boolean)])];

  return (
    <section className="memories-manager" aria-label={text('Wedding Memories & Photographer Portal', 'វិចិត្រសាលអនុស្សាវរីយ៍ និងសិទ្ធិអ្នកថតរូប')}>
      <div className="memories-manager-header">
        <h3>
          <Camera size={18} aria-hidden="true" />
          <span>{text('Memories Gallery & Moderation', 'វិចិត្រសាលអនុស្សាវរីយ៍ និងការអនុញ្ញាត')}</span>
        </h3>
        <div className="memories-counts" role="group" aria-label={text('Filter memories', 'តម្រងរូបភាព')}>
          {[
            ['ALL', text(`All (${(counts.approved || 0) + (counts.pending || 0) + (counts.rejected || 0)})`, `ទាំងអស់ (${(counts.approved || 0) + (counts.pending || 0) + (counts.rejected || 0)})`)],
            ['PENDING', text(`Pending (${counts.pending || 0})`, `រង់ចាំអនុញ្ញាត (${counts.pending || 0})`)],
            ['APPROVED', text(`Approved (${counts.approved || 0})`, `បានអនុញ្ញាត (${counts.approved || 0})`)],
            ['REJECTED', text(`Hidden (${counts.rejected || 0})`, `បានលាក់ (${counts.rejected || 0})`)],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`memories-count-chip ${filter === key ? 'is-active' : ''}`}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="workspace-notice" role="alert">{error}</p>}

      <div className="memories-upload-strip">
        <strong>{text('Upload host photos (auto-approved)', 'បង្ហោះរូបភាពដោយម្ចាស់កម្មវិធី (អនុញ្ញាតស្វ័យប្រវត្តិ)')}</strong>
        <div className="memories-upload-controls">
          <label className="pe-label" style={{ minWidth: 180 }}>
            <span>{text('Album label (optional)', 'ឈ្មោះអាល់ប៊ុម (ជាជម្រើស)')}</span>
            <input
              type="text"
              className="pe-input"
              maxLength={80}
              value={albumName}
              list="memory-album-options"
              placeholder={text('e.g. Morning Ceremony', 'ឧ. ពិធីពេលព្រឹក')}
              onChange={(e) => setAlbumName(e.target.value)}
            />
          </label>
          <datalist id="memory-album-options">{albumNames.map(name => <option value={name} key={name} />)}</datalist>
          <label className="pe-label">
            {text('Upload caption', 'ចំណងជើងរូបថត')}
            <input className="pe-input" value={uploadCaption} maxLength={500} onChange={event => setUploadCaption(event.target.value)} />
          </label>
          <label className="workspace-button primary" style={{ cursor: 'pointer' }}>
            <Upload size={16} aria-hidden="true" />
            <span>{uploading ? text('Uploading…', 'កំពុងបង្ហោះ…') : text('Upload photos (JPG/PNG/WebP)', 'បង្ហោះរូបភាព (អតិបរមា 10/ដង)')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading}
              style={{ display: 'none' }}
              onChange={handleOwnerUpload}
            />
          </label>
        </div>
      </div>

      {uploading && <progress max={100} value={progress} aria-label={text('Photo upload progress', 'ដំណើរការបង្ហោះរូបថត')} />}

      {loading ? (
        <p className="studio-help">{text('Loading memories…', 'កំពុងទាញយករូបភាព…')}</p>
      ) : items.length === 0 ? (
        <p className="studio-help">{text('No photos match this filter on this page.', 'មិនមានរូបភាពត្រូវនឹងតម្រងនៅទំព័រនេះទេ។')}</p>
      ) : (
        <div className="memories-grid">
          {items.map((item) => (
            <article key={item.id} className="memory-card">
              <button className="memory-card-thumb" type="button" onClick={() => setPreview(item)}
                aria-label={item.caption || text('Preview photo', 'មើលរូបថត')}>
                <MemoryBlobImage invitationId={invitationId} memoryId={item.id} alt="" />
              </button>
              <div className="memory-card-meta">
                <span>{item.uploaderName || item.uploaderRole}</span>
                <span className={`memory-status-pill is-${item.moderationStatus}`}>{item.moderationStatus}</span>
              </div>
              {item.caption && <p style={{ margin: 0, fontSize: 12.5 }}>{item.caption}</p>}
              <details className="memory-photo-details">
                <summary>{text('Edit photo', 'កែព័ត៌មានរូបថត')}</summary>
                <form onSubmit={event => void savePhotoDetails(event, item)}>
                  <label>{text('Album', 'អាល់ប៊ុម')}
                    <input name="albumName" className="pe-input" defaultValue={item.albumName || ''} maxLength={120} list="memory-album-options" />
                  </label>
                  <label>{text('Caption', 'ចំណងជើង')}
                    <input name="caption" className="pe-input" defaultValue={item.caption || ''} maxLength={500} />
                  </label>
                  <label>{text('Display order', 'លំដាប់បង្ហាញ')}
                    <input name="displayOrder" className="pe-input" defaultValue={item.displayOrder <= 1000000 ? item.displayOrder : ''}
                      type="number" min="0" max="1000000" />
                  </label>
                  <button type="submit" className="workspace-button" disabled={savingPhoto !== null}>{text('Save photo details', 'រក្សាទុកព័ត៌មានរូបថត')}</button>
                </form>
              </details>
              <div className="memory-card-actions">
                {item.moderationStatus !== 'APPROVED' && (
                  <button type="button" className="workspace-button" onClick={() => handleModerate(item.id, 'APPROVED')}>
                    <Check size={14} aria-hidden="true" />
                    <span>{text('Approve', 'អនុញ្ញាត')}</span>
                  </button>
                )}
                {item.moderationStatus !== 'REJECTED' && (
                  <button type="button" className="workspace-button" onClick={() => handleModerate(item.id, 'REJECTED')}>
                    <X size={14} aria-hidden="true" />
                    <span>{text('Hide', 'លាក់')}</span>
                  </button>
                )}
                <button type="button" className="workspace-button" onClick={() => handleDelete(item.id)} aria-label={text('Delete photo', 'លុបរូបភាព')}>
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {data.totalPages > 1 && (
        <div className="memories-upload-controls" role="group" aria-label={text('Gallery pages', 'ទំព័រវិចិត្រសាល')}>
          <button type="button" className="workspace-button" disabled={loading || page === 0} onClick={() => loadAll(page - 1)}>
            {text('Previous page', 'ទំព័រមុន')}
          </button>
          <span role="status">{text(`Page ${page + 1} of ${data.totalPages}`, `ទំព័រ ${page + 1} នៃ ${data.totalPages}`)}</span>
          <button type="button" className="workspace-button" disabled={loading || page + 1 >= data.totalPages} onClick={() => loadAll(page + 1)}>
            {text('Next page', 'ទំព័របន្ទាប់')}
          </button>
        </div>
      )}

      {preview && <Modal isOpen size="lg" title={preview.caption || text('Preview photo', 'មើលរូបថត')} onClose={() => setPreview(null)}>
        <div className="memory-owner-preview">
          <MemoryBlobImage invitationId={invitationId} memoryId={preview.id} alt={preview.caption || ''} />
        </div>
      </Modal>}
      <div className="photographer-pass-panel">
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <KeyRound size={16} aria-hidden="true" />
          <span>{text('Photographer Upload Passes', 'តំណបង្ហោះសម្រាប់អ្នកថតរូប')}</span>
        </strong>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--ui-theme-muted)' }}>
          {text(
            'Issue a scoped link so your wedding photographer can batch-upload ceremony photos directly to this event.',
            'បង្កើតតំណសុវត្ថិភាពមួយសម្រាប់អ្នកថតរូប ដើម្បីបង្ហោះរូបភាពពិធីដោយផ្ទាល់មកកាន់កម្មវិធីនេះ។'
          )}
        </p>

        <form onSubmit={handleCreatePass} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <input
            type="text"
            className="pe-input"
            maxLength={100}
            value={passLabel}
            onChange={(e) => setPassLabel(e.target.value)}
            placeholder={text('e.g. Sokha Studio Photographer', 'ឧ. ក្រុមថតរូប សុខា')}
            style={{ flex: '1 1 220px' }}
          />
          <button type="submit" className="workspace-button primary" disabled={!passLabel.trim() || creatingPass}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{creatingPass ? text('Generating…', 'កំពុងបង្កើត…') : text('Create Photographer Link', 'បង្កើតតំណអ្នកថតរូប')}</span>
          </button>
        </form>

        {createdPass?.portalUrl && (
          <div className="photographer-new-token" role="status">
            <strong>{text('Photographer link ready (save now — token shown once)', 'តំណអ្នកថតរូបរួចរាល់ (សូមរក្សាទុកឥឡូវនេះ)')}</strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input type="text" readOnly className="pe-input" value={createdPass.portalUrl} style={{ flex: '1 1 240px' }} onFocus={(e) => e.target.select()} />
              <button
                type="button"
                className="workspace-button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdPass.portalUrl);
                  toast.success(text('Photographer link copied.', 'បានចម្លងតំណអ្នកថតរូប។'));
                }}
              >
                <Copy size={14} aria-hidden="true" />
                <span>{text('Copy Link', 'ចម្លង')}</span>
              </button>
            </div>
          </div>
        )}

        {passes.length > 0 && (
          <div style={{ display: 'grid', gap: 8 }}>
            {passes.map((pass) => (
              <div className="photographer-pass-row" key={pass.id}>
                <div>
                  <strong>{pass.label}</strong>{' '}
                  <span style={{ color: 'var(--ui-theme-muted)', fontSize: 12 }}>
                    ({pass.tokenPrefix}…) · {pass.active ? text('Active', 'សកម្ម') : text('Revoked', 'បានដកហូត')}
                  </span>
                </div>
                {pass.active && (
                  <button type="button" className="workspace-button" onClick={() => handleRevokePass(pass.id)}>
                    {text('Revoke', 'ដកហូត')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
