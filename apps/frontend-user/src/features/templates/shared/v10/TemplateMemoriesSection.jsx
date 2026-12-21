import { useEffect, useMemo, useState } from 'react';
import { Camera, Download } from 'lucide-react';
import { memoryApi } from '@/features/memories/api/memoryApi';
import InvitationLightbox from '../Gallery/InvitationLightbox';
import './v10-sections.css';

export default function TemplateMemoriesSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  theme = 'light',
  variant = 'default',
  className = '',
}) {
  const isHosted = Boolean(content?.hasHostContent && content?.slug && (
    content?.showMemories === true || content?.enabledSections?.memories === true
  ) && content?.enabledSections?.memories !== false);
  if (!isHosted) return null;
  const { slug, inviteToken, accessToken } = content;
  return <PublishedMemories key={JSON.stringify([slug, inviteToken, accessToken])}
    slug={slug} inviteToken={inviteToken} accessToken={accessToken} english={english} theme={theme}
    variant={variant} className={className} />;
}

async function readPhotoPage(slug, access, page) {
  const result = await memoryApi.listInvitation(slug, access, page);
  const items = Array.isArray(result?.items) ? result.items : [];
  return {
    items: items.map(item => ({
      id: String(item.id),
      albumId: item.albumName || 'wedding',
      albumNameKm: item.albumName || 'អនុស្សាវរីយ៍',
      albumNameEn: item.albumName || 'Memories',
      src: memoryApi.invitationContentUrl(slug, item.id, access),
      caption: item.caption || '',
    })),
    nextPage: page + 1 < result?.totalPages ? page + 1 : null,
  };
}

function PublishedMemories({ slug, inviteToken, accessToken, english, theme, variant, className }) {
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [photos, setPhotos] = useState({ items: [], nextPage: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    let active = true;
    readPhotoPage(slug, { token: inviteToken, accessToken }, 0)
      .then(result => { if (active) setPhotos(result); })
      .catch(() => {});
    return () => { active = false; };
  }, [slug, inviteToken, accessToken]);

  async function loadMore() {
    if (loadingMore || photos.nextPage === null) return;
    setLoadingMore(true);
    setLoadError(false);
    try {
      const result = await readPhotoPage(slug, { token: inviteToken, accessToken }, photos.nextPage);
      setPhotos(current => ({
        items: [...new Map([...current.items, ...result.items].map(photo => [photo.id, photo])).values()],
        nextPage: result.nextPage,
      }));
    } catch {
      setLoadError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  const albums = useMemo(() => {
    const map = new Map();
    for (const p of photos.items) {
      const key = p.albumId || 'wedding';
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          nameKm: p.albumNameKm,
          nameEn: p.albumNameEn,
          photos: [],
        });
      }
      map.get(key).photos.push(p);
    }
    return [...map.values()];
  }, [photos.items]);

  const activePhotos = useMemo(() => {
    if (selectedAlbum === 'all') return albums.flatMap((a) => a.photos);
    return albums.find((a) => a.id === selectedAlbum)?.photos || [];
  }, [albums, selectedAlbum]);

  if (!albums.length) return null;

  const lightboxImages = activePhotos.map((p) => ({
    src: p.src,
    alt: p.caption || (english ? 'Wedding memory' : 'រូបភាពអនុស្សាវរីយ៍'),
    caption: p.caption,
  }));

  return (
    <section
      id="memories"
      className={`kp-v10-section kp-v10-memories kp-v10-memories--${variant} ${className}`.trim()}
      data-theme={theme}
      data-tx-section="memories"
      data-section-key="memories"
      data-preview-section="memories"
      aria-labelledby="kp-v10-memories-title"
      lang={english ? 'en' : 'km'}
    >
      <header className="kp-v10-head">
        <span className="kp-v10-kicker">
          <Camera size={15} aria-hidden="true" />
          <span>{english ? 'WEDDING PHOTO ALBUMS' : 'កម្រងរូបភាពអនុស្សាវរីយ៍'}</span>
        </span>
        <h2 id="kp-v10-memories-title" className="kp-v10-title">
          {english ? 'Our Wedding Memories' : 'អនុស្សាវរីយ៍នៃថ្ងៃពិសេស'}
        </h2>
        <p className="kp-v10-subtitle">
          {english ? 'Shared by the couple.' : 'ចែករំលែកដោយគូស្វាមីភរិយា។'}
        </p>
      </header>

      {albums.length > 1 && (
        <div className="kp-v10-album-tabs" role="group" aria-label={english ? 'Memory albums' : 'អាល់ប៊ុមរូបភាព'}>
          <button
            type="button"
                        aria-pressed={selectedAlbum === 'all'}
            className={`kp-v10-album-pill${selectedAlbum === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedAlbum('all')}
          >
            {english ? 'All Albums' : 'ទាំងអស់'}
          </button>
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              aria-pressed={selectedAlbum === album.id}
              className={`kp-v10-album-pill${selectedAlbum === album.id ? ' is-active' : ''}`}
              onClick={() => setSelectedAlbum(album.id)}
            >
              {english ? album.nameEn : album.nameKm}
            </button>
          ))}
        </div>
      )}

      {activePhotos.length > 0 && (
        <div className="kp-v10-memories-grid">
          {activePhotos.map((photo, index) => {
            const { caption } = photo;
            return (
              <figure key={photo.id} className="kp-v10-memory-card">
                <button
                  type="button"
                  className="kp-v10-memory-trigger"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={caption || (english ? `View memory ${index + 1}` : `មើលរូបភាពទី ${index + 1}`)}
                >
                  <img
                    src={photo.src}
                    alt={caption || (english ? `Wedding memory ${index + 1}` : `អនុស្សាវរីយ៍ ${index + 1}`)}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
                {caption && <figcaption>{caption}</figcaption>}
              </figure>
            );
          })}
        </div>

      )}

      {photos.nextPage !== null && <button className="kp-v10-album-pill" type="button" disabled={loadingMore} onClick={() => void loadMore()}>
        {loadingMore ? (english ? 'Loading…' : 'កំពុងផ្ទុក…') : (english ? 'More photos' : 'មើលរូបថតបន្ថែម')}
      </button>}
      {loadError && <p role="alert">{english ? 'Could not load more photos. Please try again.' : 'មិនអាចផ្ទុករូបថតបន្ថែមបានទេ។ សូមព្យាយាមម្ដងទៀត។'}</p>}

      <InvitationLightbox
        animatePhotos
        images={lightboxImages}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />

      {lightboxIndex !== null && activePhotos[lightboxIndex]?.src && (
        <div className="kp-v10-sr-download">
          <a href={activePhotos[lightboxIndex].src} download>
            <Download size={14} aria-hidden="true" />
            <span>{english ? 'Download photo' : 'ទាញយករូបភាព'}</span>
          </a>
        </div>
      )}
    </section>
  );
}
