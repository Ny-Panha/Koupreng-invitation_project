import { useState } from 'react';
import { Heart, Pause, Play, RotateCcw } from 'lucide-react';
import './LoginInvitationScene.css';

// The artwork is decorative and desktop-only. A tiny fallback prevents hidden
// mobile illustrations from downloading the desktop image layers.
const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function ArtworkImage({ file, className, width, height }) {
  return (
    <picture className={className}>
      <source media="(min-width: 980px)" srcSet={`/creative-assets/${file}.webp`} />
      <img src={EMPTY_IMAGE} alt="" width={width} height={height} decoding="async" draggable="false" />
    </picture>
  );
}

export default function LoginInvitationScene({ lang, reduced }) {
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const en = lang === 'en';
  const copy = (english, khmer) => en ? english : khmer;

  return (
    <div className="login-atelier" data-paused={paused} data-reduced={reduced}>
      <p className="login-atelier__signature">{copy('The Koupreng atelier', 'ស្ទូឌីយ៉ូ គូព្រេង')}</p>

      <div className="login-atelier__stage" aria-hidden="true">
        <div className="login-atelier__arch" />
        <div key={replay} className="login-atelier__composition" data-animate="">
          <ArtworkImage file="lotus-foliage" className="login-atelier__foliage" width={700} height={760} />

          <div className="login-atelier__back-paper">
            <span className="login-atelier__back-border" />
          </div>

          <div className="login-atelier__invitation" data-animate="">
            <div className="login-atelier__invitation-border">
              <ArtworkImage file="carved-lotus" className="login-atelier__crest" width={600} height={600} />
              <p className="login-atelier__paper-note">{copy('Together, with love', 'ដោយក្ដីស្រឡាញ់')}</p>
              <p className="login-atelier__paper-title" lang={lang}>
                {copy('You’re invited', 'សូមគោរពអញ្ជើញ')}
              </p>
              <svg className="login-atelier__flourish" viewBox="0 0 120 20" fill="none">
                <path d="M4 10h34c10 0 12-7 22-7s12 7 22 7h34M45 10c6 0 8 7 15 7s9-7 15-7" />
                <path d="m60 6 4 4-4 4-4-4Z" />
              </svg>
              <p className="login-atelier__paper-detail">{copy('A day to remember', 'ថ្ងៃដ៏ពិសេសរបស់យើង')}</p>
            </div>
          </div>

          <ArtworkImage file="sealed-envelope" className="login-atelier__envelope" width={1140} height={760} />
          <ArtworkImage file="pink-lotus-blossom" className="login-atelier__lotus" width={594} height={530} />
          <div className="login-atelier__petals" data-animate="">
            <ArtworkImage file="single-lotus-petal" className="login-atelier__petal login-atelier__petal--one" width={400} height={400} />
            <ArtworkImage file="single-lotus-petal" className="login-atelier__petal login-atelier__petal--two" width={400} height={400} />
          </div>
        </div>
        <svg className="login-atelier__glints" viewBox="0 0 560 560" fill="none">
          <path d="M91 164v16m-8-8h16M467 302v12m-6-6h12M438 97v8m-4-4h8" />
          <circle cx="129" cy="306" r="2" />
          <circle cx="466" cy="195" r="1.5" />
        </svg>
      </div>

      <div className="login-atelier__caption">
        <h2>{copy('A beautiful beginning.', 'ចាប់ផ្ដើមរឿងរ៉ាវដ៏ស្រស់ស្អាត')}</h2>
        <p><Heart size={14} aria-hidden="true" />{copy('Made for the moments that matter.', 'សម្រាប់គ្រាដ៏មានន័យរបស់អ្នក។')}</p>
      </div>

      {!reduced && (
        <div className="login-atelier__controls" role="group" aria-label={copy('Illustration controls', 'បញ្ជាចលនារូបភាព')}>
          <button type="button" onClick={() => setPaused(value => !value)}
            aria-label={paused ? copy('Resume illustration animation', 'បន្តចលនារូបភាព') : copy('Pause illustration animation', 'ផ្អាកចលនារូបភាព')}>
            {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            <span>{paused ? copy('Play', 'បន្ត') : copy('Pause', 'ផ្អាក')}</span>
          </button>
          <button type="button" onClick={() => { setPaused(false); setReplay(value => value + 1); }}
            aria-label={copy('Replay invitation animation', 'មើលចលនាធៀបអញ្ជើញម្ដងទៀត')}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>{copy('Replay', 'ម្ដងទៀត')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
