import { useEffect, useState } from 'react';
import { Heart, MessageCircleHeart } from 'lucide-react';
import { rsvpService } from '@/features/rsvp/api/rsvpApi';
import { DEMO_WISHES } from '../../data/khmerWeddingDemoV10';
import WishesScrollViewport from './WishesScrollViewport';
import './v10-sections.css';

export default function TemplateWishesSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  theme = 'light',
  variant = 'default',
  className = '',
  rsvpAnchor = '#rsvp',
  recover = false,
}) {
  const isHosted = Boolean(content?.hasHostContent || content?.slug);
  const showWishes = content?.enabledSections?.wishes !== false && content?.showPublicWishes !== false;
  const slug = content?.slug;
  const [wishes, setWishes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isHosted || !slug || !showWishes) return undefined;
    let active = true;
    setLoading(true);
    setFailed(false);
    rsvpService
      .publicWishes(slug, { token: content?.inviteToken, accessToken: content?.accessToken })
      .then((items) => {
        if (active) setWishes(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (active) {
          setWishes([]);
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isHosted, slug, showWishes, content?.inviteToken, content?.accessToken, retry]);

  if (!showWishes) return null;

  const heading = english
    ? (content.wishesTitleEn || 'Wedding Wishes')
    : (content.wishesTitleKm || 'ពាក្យជូនពរ');
  const subtitle = english
    ? (content.wishesDescriptionEn || 'Warm blessings shared by family and friends.')
    : (content.wishesDescriptionKm || 'ពាក្យជូនពរដ៏កក់ក្ដៅពីក្រុមគ្រួសារ និងមិត្តភក្តិ។');

  const displayList = isHosted ? wishes : (Array.isArray(content?.demoWishes) ? content.demoWishes : DEMO_WISHES);

  return (
    <section
      id="wishes"
      className={`kp-v10-section kp-v10-wishes kp-v10-wishes--${variant} ${className}`.trim()}
      data-theme={theme}
      data-tx-section="wishes"
      data-section-key="wishes"
      data-preview-section="wishes"
      aria-labelledby="kp-v10-wishes-title"
      lang={english ? 'en' : 'km'}
    >
      <header className="kp-v10-head">
        <span className="kp-v10-kicker">
          <MessageCircleHeart size={15} aria-hidden="true" />
          <span>{english ? 'GUEST BLESSINGS' : 'ពាក្យជូនពរគូស្វាមីភរិយា'}</span>
        </span>
        <h2 id="kp-v10-wishes-title" className="kp-v10-title">{heading}</h2>
        <p className="kp-v10-subtitle">{subtitle}</p>
      </header>

      {loading && (
        <p className="kp-v10-muted" role="status">
          {english ? 'Loading approved wishes…' : 'កំពុងផ្ទុកពាក្យជូនពរ…'}
        </p>
      )}

      {!loading && recover && failed ? (
        <div className="kp-v10-empty-card">
          <p role="status">{english ? 'Wedding wishes could not load.' : 'មិនអាចផ្ទុកពាក្យជូនពរបានទេ។'}</p>
          <button type="button" className="kp-v10-btn" onClick={() => setRetry(count => count + 1)}>
            {english ? 'Try again' : 'ព្យាយាមម្តងទៀត'}
          </button>
        </div>
      ) : !loading && displayList.length > 0 ? (
        <WishesScrollViewport
          items={displayList}
          visibleLimit={4}
          as="ul"
          listClassName="kp-v10-wishes-grid"
          ariaLabel={heading}
          english={english}
          renderItem={(wish, idx) => {
            const msg = english ? (wish.messageEn || wish.message) : (wish.message || wish.messageEn);
            const author = english ? (wish.guestNameEn || wish.guestName) : (wish.guestName || wish.guestNameEn);
            return (
              <li key={wish.id || `${author}-${idx}`} className="kp-v10-wish-card">
                <Heart size={15} className="kp-v10-wish-icon" aria-hidden="true" />
                <blockquote>“{msg}”</blockquote>
                <div className="kp-v10-wish-meta">
                  <span>— {author}</span>
                  {wish.isDemo && !isHosted && (
                    <span className="kp-v10-demo-pill">{english ? 'Sample' : 'គំរូ'}</span>
                  )}
                </div>
              </li>
            );
          }}
        />
      ) : !loading && (
        <div className="kp-v10-empty-card">
          <p>
            {english
              ? 'Be the first to share a warm wedding blessing when you submit your RSVP.'
              : 'សូមចូលរួមផ្ញើពាក្យជូនពរដ៏ល្អប្រពៃជូនគូស្វាមីភរិយា តាមរយៈទម្រង់បញ្ជាក់វត្តមាន។'}
          </p>
        </div>
      )}

      {rsvpAnchor && <div className="kp-v10-wishes-cta">
        <a href={rsvpAnchor} className="kp-v10-btn">
          <Heart size={15} aria-hidden="true" />
          <span>{english ? 'Leave a Blessing with RSVP' : 'ផ្ញើពាក្យជូនពរជាមួយការបញ្ជាក់វត្តមាន'}</span>
        </a>
      </div>}
    </section>
  );
}
