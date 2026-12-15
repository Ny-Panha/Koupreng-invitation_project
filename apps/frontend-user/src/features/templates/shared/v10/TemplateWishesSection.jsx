import { useEffect, useState } from 'react';
import { Heart, MessageCircleHeart, Send } from 'lucide-react';
import { rsvpService } from '@/features/rsvp/api/rsvpApi';
import { DEMO_WISHES } from '../../data/khmerWeddingDemoV10';
import './v10-sections.css';

export default function TemplateWishesSection({
  content = {},
  english = String(content?.languageMode).toLowerCase() === 'en',
  theme = 'light',
  variant = 'default',
  className = '',
  rsvpAnchor = '#rsvp',
}) {
  const isHosted = Boolean(content?.hasHostContent || content?.slug);
  const showWishes = content?.enabledSections?.wishes !== false && content?.showPublicWishes !== false;
  const slug = content?.slug;
  const [wishes, setWishes] = useState([]);
  const [loading, setLoading] = useState(false);

  // Local preview wish state for template demo mode only
  const [demoList, setDemoList] = useState(() => (Array.isArray(content?.demoWishes) ? content.demoWishes : DEMO_WISHES));
  const [draftName, setDraftName] = useState('');
  const [draftMsg, setDraftMsg] = useState('');
  const [demoSent, setDemoSent] = useState(false);

  useEffect(() => {
    if (!isHosted || !slug || !showWishes) return undefined;
    let active = true;
    setLoading(true);
    rsvpService
      .publicWishes(slug, { token: content?.inviteToken, accessToken: content?.accessToken })
      .then((items) => {
        if (active) setWishes(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (active) setWishes([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isHosted, slug, showWishes, content?.inviteToken, content?.accessToken]);

  if (!showWishes) return null;

  const heading = english
    ? (content.wishesTitleEn || 'Wedding Wishes')
    : (content.wishesTitleKm || 'ពាក្យជូនពរ');
  const subtitle = english
    ? (content.wishesDescriptionEn || 'Warm blessings shared by family and friends.')
    : (content.wishesDescriptionKm || 'ពាក្យជូនពរដ៏កក់ក្ដៅពីក្រុមគ្រួសារ និងមិត្តភក្តិ។');

  const displayList = isHosted ? wishes : demoList;

  const handleDemoSubmit = (e) => {
    e.preventDefault();
    if (!draftName.trim() || !draftMsg.trim()) return;
    setDemoList((prev) => [
      {
        id: `demo-local-${Date.now()}`,
        guestName: draftName.trim(),
        guestNameEn: draftName.trim(),
        message: draftMsg.trim(),
        messageEn: draftMsg.trim(),
        isDemo: true,
      },
      ...prev,
    ]);
    setDraftName('');
    setDraftMsg('');
    setDemoSent(true);
  };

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

      {!loading && displayList.length > 0 ? (
        <ul className="kp-v10-wishes-grid" aria-label={heading}>
          {displayList.map((wish, idx) => {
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
          })}
        </ul>
      ) : !loading && (
        <div className="kp-v10-empty-card">
          <p>
            {english
              ? 'Be the first to share a warm wedding blessing when you submit your RSVP.'
              : 'សូមចូលរួមផ្ញើពាក្យជូនពរដ៏ល្អប្រពៃជូនគូស្វាមីភរិយា តាមរយៈទម្រង់ឆ្លើយតបខាងក្រោម។'}
          </p>
        </div>
      )}

      {!isHosted ? (
        <form className="kp-v10-wish-demo-form" onSubmit={handleDemoSubmit}>
          <p className="kp-v10-demo-note">
            {english
              ? 'Preview mode: test writing a sample blessing (not saved to server).'
              : 'ទម្រង់គំរូ៖ សាកល្បងសរសេរពាក្យជូនពរ (មិនត្រូវបានរក្សាទុកទៅម៉ាស៊ីនមេទេ)។'}
          </p>
          <div className="kp-v10-wish-demo-inputs">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={80}
              placeholder={english ? 'Your name (Demo)' : 'ឈ្មោះរបស់អ្នក (គំរូ)'}
              aria-label={english ? 'Your name' : 'ឈ្មោះរបស់អ្នក'}
              required
            />
            <input
              type="text"
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
              maxLength={240}
              placeholder={english ? 'Write a wedding wish…' : 'សរសេរពាក្យជូនពរ…'}
              aria-label={english ? 'Wedding wish message' : 'ពាក្យជូនពរ'}
              required
            />
            <button type="submit" className="kp-v10-btn">
              <Send size={15} aria-hidden="true" />
              <span>{english ? 'Preview Wish' : 'សាកល្បងផ្ញើ'}</span>
            </button>
          </div>
          {demoSent && (
            <p className="kp-v10-feedback" role="status">
              {english ? 'Sample wish added to preview above.' : 'បានបន្ថែមពាក្យជូនពរគំរូនៅខាងលើ។'}
            </p>
          )}
        </form>
      ) : (
        <div className="kp-v10-wishes-cta">
          <a href={rsvpAnchor} className="kp-v10-btn">
            <Heart size={15} aria-hidden="true" />
            <span>{english ? 'Leave a Blessing with RSVP' : 'ផ្ញើពាក្យជូនពរជាមួយការបញ្ជាក់វត្តមាន'}</span>
          </a>
        </div>
      )}
    </section>
  );
}
