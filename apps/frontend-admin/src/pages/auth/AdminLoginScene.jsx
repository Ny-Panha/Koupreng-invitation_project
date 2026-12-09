import { useId, useState, useSyncExternalStore } from 'react';
import { LayoutTemplate, LockKeyhole, Pause, Play, RotateCcw, UsersRound } from 'lucide-react';
import './AdminLoginScene.css';

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const reducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(MOTION_QUERY)?.matches);
const subscribeMotion = notify => {
  const media = window.matchMedia?.(MOTION_QUERY);
  media?.addEventListener('change', notify);
  return () => media?.removeEventListener('change', notify);
};
const serverMotion = () => true;

export default function AdminLoginScene({ isKm }) {
  const id = useId().replace(/:/g, '');
  const reduced = useSyncExternalStore(subscribeMotion, reducedMotion, serverMotion);
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const paint = name => `url(#${id}-${name})`;
  const copy = (english, khmer) => isKm ? khmer : english;

  return (
    <div className="admin-scene" data-paused={paused} data-reduced={reduced}>
      <div className="admin-scene__artwork" aria-hidden="true">
        <svg key={replay} viewBox="0 0 640 520" fill="none" focusable="false">
          <defs>
            <linearGradient id={`${id}-forest`} x1="104" y1="82" x2="520" y2="390" gradientUnits="userSpaceOnUse">
              <stop stopColor="#487762" /><stop offset=".52" stopColor="#234f40" /><stop offset="1" stopColor="#133729" />
            </linearGradient>
            <linearGradient id={`${id}-paper`} x1="220" y1="115" x2="480" y2="365" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fffdf5" /><stop offset="1" stopColor="#e9dfc8" />
            </linearGradient>
            <linearGradient id={`${id}-gold`} x1="455" y1="304" x2="539" y2="427" gradientUnits="userSpaceOnUse">
              <stop stopColor="#fff0bc" /><stop offset=".33" stopColor="#d8b875" /><stop offset=".7" stopColor="#b6873f" /><stop offset="1" stopColor="#f2d99d" />
            </linearGradient>
            <linearGradient id={`${id}-edge`} x1="432" y1="330" x2="558" y2="399" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f5dca2" /><stop offset=".45" stopColor="#87602e" /><stop offset="1" stopColor="#d5ae68" />
            </linearGradient>
            <filter id={`${id}-shadow`} x="-35%" y="-35%" width="180%" height="190%">
              <feDropShadow dx="0" dy="16" stdDeviation="13" floodColor="#020c08" floodOpacity=".3" />
            </filter>
          </defs>

          <ellipse cx="327" cy="440" rx="235" ry="23" fill="#020c08" opacity=".22" />
          <path d="M67 332C17 207 109 131 188 175M431 109c123-61 185 86 104 167" stroke="#c3a15e" strokeOpacity=".28" strokeWidth="1" strokeDasharray="4 7" />
          <g className="admin-scene__signals" data-animate="" fill="#d8b875">
            <circle cx="71" cy="215" r="4" /><circle cx="553" cy="164" r="4" /><circle cx="390" cy="437" r="3" />
          </g>

          <g className="admin-scene__world" data-animate="">
            <path d="m95 399 300-38 154 48-296 45Z" fill="#133327" stroke="#637a51" strokeOpacity=".35" />
            <path d="m95 399 158 55 296-45v9l-297 46-157-55Z" fill="#0a241a" />
            <path d="m111 403 141 45 265-39" stroke="#d8b875" strokeOpacity=".2" />

            <g className="admin-scene__entrance" data-animate="" filter={paint('shadow')}>
              <g transform="rotate(-6 310 235)">
                <rect x="128" y="106" width="382" height="278" rx="19" fill="#071a12" />
                <rect x="112" y="90" width="382" height="278" rx="17" fill={paint('forest')} stroke="#8b9a70" strokeWidth="1.5" />
                <path d="M113 128h380" stroke="#c4ba8c" strokeOpacity=".2" />
                <circle cx="133" cy="109" r="3.5" fill="#e4c88b" />
                <circle cx="147" cy="109" r="3.5" fill="#82a287" />
                <circle cx="161" cy="109" r="3.5" fill="#577c63" />
                <path d="M279 108h87" stroke="#e1d4ae" strokeWidth="4" strokeLinecap="round" opacity=".45" />
                <rect x="126" y="140" width="354" height="213" rx="7" fill={paint('paper')} />
                <path d="M133 140h45v213h-45a7 7 0 0 1-7-7V147a7 7 0 0 1 7-7Z" fill="#214a3a" />
                <LayoutTemplate x="142" y="155" width="24" height="24" stroke="#e2c386" strokeWidth="1.3" />
                <path d="M141 201h22m-22 25h16m-16 25h22m-22 25h16" stroke="#a3b39a" strokeWidth="4" strokeLinecap="round" opacity=".55" />
                <rect x="194" y="158" width="115" height="8" rx="4" fill="#355844" />
                <rect x="194" y="176" width="160" height="4" rx="2" fill="#c8c4b2" />
                {[198, 288, 378].map((x, index) => (
                  <g key={x}>
                    <rect x={x} y="196" width="75" height="85" rx="5" fill={index === 1 ? '#e8dfca' : '#fffdf6'} stroke="#cabc99" />
                    <path d={`M${x + 13} 263v-30a24.5 24.5 0 0 1 49 0v30Z`} stroke="#b69559" strokeWidth=".8" />
                    <path d={`M${x + 27} 235h21m-17 7h13m-20 11h27`} stroke="#ac8c53" strokeWidth="1.3" strokeLinecap="round" />
                    <circle cx={x + 37} cy="224" r="4" stroke="#b69559" />
                  </g>
                ))}
                <circle cx="202" cy="305" r="7" fill="#d3d9c7" />
                <path d="M219 302h96m-96 8h58M355 305h25m20 0h48" stroke="#c5c4b0" strokeWidth="4" strokeLinecap="round" />
                <circle cx="202" cy="330" r="7" fill="#d3d9c7" />
                <path d="M219 327h76m-76 8h44M355 330h25m20 0h48" stroke="#c5c4b0" strokeWidth="4" strokeLinecap="round" />
                <path d="M128 367h349" stroke="#849571" strokeOpacity=".5" />
              </g>

              <g transform="rotate(12 498 120)">
                <path d="M439 209V102a58 58 0 0 1 116 0v107Z" fill="#cbbf9f" transform="translate(6 5)" />
                <path d="M439 209V102a58 58 0 0 1 116 0v107Z" fill={paint('paper')} stroke="#d8c28d" />
                <path d="M450 198v-95a47 47 0 0 1 94 0v95Z" stroke="#b49a60" strokeWidth=".8" />
                <path d="m497 83 5 7-5 7-5-7ZM475 119h44m-37 10h30m-39 15h48m-42 10h35" stroke="#a58b55" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="497" cy="177" r="7" stroke="#a58b55" />
              </g>

              <g transform="rotate(-10 122 309)">
                <rect x="48" y="243" width="154" height="119" rx="12" fill="#c1b28c" transform="translate(0 5)" />
                <rect x="48" y="243" width="154" height="119" rx="12" fill={paint('paper')} stroke="#dfc992" />
                <rect x="62" y="234" width="47" height="13" rx="5" fill="#d2ad67" />
                <circle cx="85" cy="278" r="19" fill="#e7ddc4" />
                <UsersRound x="73" y="266" width="24" height="24" stroke="#46644e" strokeWidth="1.5" />
                <path d="M118 272h61m-61 11h39M68 316h114m-114 15h91m-91 15h63" stroke="#bbbaa5" strokeWidth="4" strokeLinecap="round" />
              </g>

              <g transform="rotate(-8 493 368)">
                <circle cx="497" cy="374" r="62" fill="#684721" />
                <circle cx="493" cy="366" r="62" fill={paint('edge')} />
                <circle cx="493" cy="366" r="55" fill={paint('gold')} stroke="#f0d79e" />
                <circle cx="493" cy="366" r="47" stroke="#fff2cb" strokeOpacity=".6" />
                <LockKeyhole x="469" y="338" width="48" height="48" stroke="#775526" strokeWidth="1.5" />
                <path d="M471 401h44" stroke="#85602e" strokeOpacity=".45" strokeLinecap="round" />
              </g>
            </g>
          </g>
          <path d="M85 118v14m-7-7h14M573 315v10m-5-5h10M348 51v8m-4-4h8" stroke="#d8b875" strokeOpacity=".7" strokeLinecap="round" />
        </svg>
      </div>

      <div className="admin-scene__caption">
        <h2>{copy('Your platform, in focus.', 'គ្រប់គ្រងគូព្រេងដោយទំនុកចិត្ត')}</h2>
        <p>{copy('People, invitations and payments. One workspace.', 'គ្រប់គ្រងអតិថិជន ធៀបអញ្ជើញ និងការទូទាត់។')}</p>
      </div>
      {!reduced && <div className="admin-scene__controls" role="group" aria-label={copy('Illustration controls', 'បញ្ជាចលនារូបភាព')}>
        <button type="button" onClick={() => setPaused(value => !value)}
          aria-label={paused ? copy('Resume workspace animation', 'បន្តចលនារូបភាព') : copy('Pause workspace animation', 'ផ្អាកចលនារូបភាព')}>
          {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
          <span>{paused ? copy('Play', 'បន្ត') : copy('Pause', 'ផ្អាក')}</span>
        </button>
        <button type="button" onClick={() => { setPaused(false); setReplay(value => value + 1); }}
          aria-label={copy('Replay workspace animation', 'មើលចលនារូបភាពម្ដងទៀត')}>
          <RotateCcw size={13} aria-hidden="true" /><span>{copy('Replay', 'ម្ដងទៀត')}</span>
        </button>
      </div>}
    </div>
  );
}
