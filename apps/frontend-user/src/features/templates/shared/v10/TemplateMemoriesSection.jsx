import { useEffect, useMemo, useState } from 'react';
import { Camera, Download, Images } from 'lucide-react';
import { memoryApi } from '@/features/memories/api/memoryApi';
import InvitationLightbox from '../Gallery/InvitationLightbox';
import { DEMO_MEMORIES_ALBUMS } from '../../data/khmerWeddingDemoV10';
import './v10-sections.css';

export default function TemplateMemoriesSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  theme = 'light',
  variant = 'default',
  className = '',
}) {
  const isHosted = Boolean(content?.hasHostContent || content?.slug);
  const slug = content?.slug;
  const welcomeToken = content?.welcomeToken;
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [hostedPhotos, setHostedPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  useEffect(() => {
    if (!isHosted || !slug || !welcomeToken) return undefined;
    let active = true;
    setLoading(true);
    memoryApi
      .listPublic(slug, welcomeToken, 0, 48)
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setHostedPhotos(
          items.map((item) => ({
            id: String(item.id),
            albumId: item.albumName || 'wedding',
            albumNameKm: item.albumName || 'អនុស្សាវរីយ៍',
            albumNameEn: item.albumName || 'Memories',
            src: memoryApi.publicContentUrl(slug, item.id, welcomeToken),
            thumb: memoryApi.publicContentUrl(slug, item.id, welcomeToken),
            captionKm: item.caption || item.uploaderName || '',
            captionEn: item.caption || item.uploaderName || '',
            isDemo: false,
          }))
        );
      })
      .catch(() => {
        if (active) setHostedPhotos([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isHosted, slug, welcomeToken]);

  const albums = useMemo(() => {
    if (!isHosted) {
      return Array.isArray(content?.demoMemoriesAlbums)
        ? content.demoMemoriesAlbums
        : DEMO_MEMORIES_ALBUMS;
    }
    if (!hostedPhotos.length) return [];
    const map = new Map();
    for (const p of hostedPhotos) {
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
  }, [isHosted, content?.demoMemoriesAlbums, hostedPhotos]);

  const activePhotos = useMemo(() => {
    if (selectedAlbum === 'all') return albums.flatMap((a) => a.photos);
    return albums.find((a) => a.id === selectedAlbum)?.photos || [];
  }, [albums, selectedAlbum]);

  if (isHosted && content?.enabledSections?.memories === false) return null;

  const lightboxImages = activePhotos.map((p) => ({
    src: p.src,
    alt: english ? (p.captionEn || p.captionKm || 'Wedding memory') : (p.captionKm || p.captionEn || 'រូបភាពអនុស្សាវរីយ៍'),
    caption: english ? (p.captionEn || p.captionKm) : (p.captionKm || p.captionEn),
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
          {isHosted
            ? (english ? 'Captured moments from our celebration.' : 'រូបភាពអនុស្សាវរីយ៍ដែលគូស្វាមីភរិយាបានចែករំលែកជូនភ្ញៀវកិត្តិយស។')
            : (english ? 'Sample two-day wedding albums (Day 1, Procession, Day 2, Portraits).' : 'គំរូអាល់ប៊ុមរូបភាពមង្គលការ ២ ថ្ងៃ (ថ្ងៃទី ១, ពិធីហែជំនូន, ថ្ងៃទី ២, រូបភាពគូ)។')}
        </p>
      </header>

      {albums.length > 1 && (
        <div className="kp-v10-album-tabs" role="tablist" aria-label={english ? 'Memory albums' : 'អាល់ប៊ុមរូបភាព'}>
          <button
            type="button"
            role="tab"
            aria-selected={selectedAlbum === 'all'}
            className={`kp-v10-album-pill${selectedAlbum === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedAlbum('all')}
          >
            {english ? 'All Albums' : 'ទាំងអស់'}
          </button>
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              role="tab"
              aria-selected={selectedAlbum === album.id}
              className={`kp-v10-album-pill${selectedAlbum === album.id ? ' is-active' : ''}`}
              onClick={() => setSelectedAlbum(album.id)}
            >
              {english ? album.nameEn : album.nameKm}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <p className="kp-v10-muted" role="status">
          {english ? 'Loading wedding memories…' : 'កំពុងផ្ទុករូបភាពអនុស្សាវរីយ៍…'}
        </p>
      )}

      {!loading && activePhotos.length > 0 ? (
        <div className="kp-v10-memories-grid">
          {activePhotos.map((photo, index) => {
            const caption = english ? (photo.captionEn || photo.captionKm) : (photo.captionKm || photo.captionEn);
            return (
              <figure key={photo.id} className="kp-v10-memory-card">
                <button
                  type="button"
                  className="kp-v10-memory-trigger"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={caption || (english ? `View memory ${index + 1}` : `មើលរូបភាពទី ${index + 1}`)}
                >
                  <img
                    src={photo.thumb || photo.src}
                    alt={caption || (english ? `Wedding memory ${index + 1}` : `អនុស្សាវរីយ៍ ${index + 1}`)}
                    loading="lazy"
                    decoding="async"
                  />
                  {photo.isDemo && !isHosted && (
                    <span className="kp-v10-memory-demo-tag">{english ? 'Demo' : 'គំរូ'}</span>
                  )}
                </button>
                {caption && <figcaption>{caption}</figcaption>}
              </figure>
            );
          })}
        </div>
      ) : !loading && (
        <div className="kp-v10-empty-card">
          <Images size={24} aria-hidden="true" />
          <p>
            {english
              ? 'Wedding day photos will be shared here by the couple soon.'
              : 'រូបភាពអនុស្សាវរីយ៍នៃថ្ងៃពិសេសនឹងត្រូវបានបង្ហាញនៅទីនេះក្នុងពេលឆាប់ៗ។'}
          </p>
        </div>
      )}

      <InvitationLightbox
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
