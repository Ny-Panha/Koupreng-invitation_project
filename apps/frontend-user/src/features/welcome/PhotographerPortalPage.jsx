import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Camera, CheckCircle2, ShieldAlert, Upload } from 'lucide-react';
import { memoryApi } from '@/features/memories/api/memoryApi';
import './EventWelcomeHubPage.css';

export default function PhotographerPortalPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const accessToken = searchParams.get('access') || '';

  const [portal, setPortal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [albumName, setAlbumName] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);

  const loadPortal = useCallback(async () => {
    if (!slug || !accessToken) {
      setLoading(false);
      setError('Invalid or missing photographer access link.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await memoryApi.getPhotographerPortal(slug, accessToken);
      setPortal(res);
    } catch (err) {
      setError(err.message || 'Photographer upload pass is invalid, expired, or revoked.');
    } finally {
      setLoading(false);
    }
  }, [slug, accessToken]);

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  async function handleUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    const formData = new FormData();
    files.slice(0, 10).forEach((f) => formData.append('files', f));
    if (albumName.trim()) formData.append('albumName', albumName.trim());
    if (caption.trim()) formData.append('caption', caption.trim());
    setUploading(true);
    setError('');
    try {
      const res = await memoryApi.uploadPhotographer(slug, accessToken, formData);
      setUploadedCount((c) => c + (Array.isArray(res) ? res.length : files.length));
      await loadPortal();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <main className="welcome-hub-page">
      <div className="welcome-hub-shell photographer-portal-card">
        {loading ? (
          <section className="welcome-section-card" role="status">
            <p>Verifying photographer upload link…</p>
          </section>
        ) : error && !portal ? (
          <section className="welcome-section-card" role="alert">
            <h1 className="welcome-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldAlert size={24} aria-hidden="true" />
              <span>Photographer Link Unavailable</span>
            </h1>
            <p>{error}</p>
          </section>
        ) : (
          <section className="welcome-section-card">
            <div className="welcome-section-head">
              <p className="welcome-kicker">Scoped Photographer Portal · កន្លែងបង្ហោះរូបអ្នកថតរូប</p>
              <h1>
                <Camera size={22} aria-hidden="true" />
                <span>{portal?.eventTitle || slug}</span>
              </h1>
              <p>
                Signed pass: <strong>{portal?.photographerLabel}</strong> ·{' '}
                {portal?.autoApprove
                  ? 'Uploads publish immediately to the Welcome Hub gallery.'
                  : 'Uploads enter the host moderation queue for approval.'}
              </p>
            </div>

            {error && <p className="workspace-notice" role="alert">{error}</p>}
            {uploadedCount > 0 && (
              <p role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#15803d', fontWeight: 600 }}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>Uploaded {uploadedCount} photo(s) successfully! Total event memories: {portal?.totalMemories || 0}</span>
              </p>
            )}

            <div style={{ display: 'grid', gap: 12 }}>
              <label className="pe-label">
                <span>Album / Ceremony Set (optional)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={albumName}
                  onChange={(e) => setAlbumName(e.target.value)}
                  placeholder="e.g. Gate Arrival / Sompeas Ptem / Reception"
                  style={{ minHeight: 44, padding: '8px 12px', borderRadius: 10, border: '1px solid #d5cab5' }}
                />
              </label>

              <label className="pe-label">
                <span>Caption (optional)</span>
                <input
                  type="text"
                  maxLength={200}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Moment caption…"
                  style={{ minHeight: 44, padding: '8px 12px', borderRadius: 10, border: '1px solid #d5cab5' }}
                />
              </label>

              <label className="welcome-btn-primary" style={{ cursor: 'pointer', width: 'fit-content' }}>
                <Upload size={18} aria-hidden="true" />
                <span>{uploading ? 'Uploading & sanitizing EXIF…' : 'Upload Event Photos (up to 10/batch)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  style={{ display: 'none' }}
                  onChange={handleUpload}
                />
              </label>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
