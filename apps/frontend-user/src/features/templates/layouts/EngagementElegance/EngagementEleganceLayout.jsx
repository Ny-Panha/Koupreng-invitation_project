import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUpRight, Heart, MapPin, Music2, Pause, RotateCcw } from 'lucide-react';
import { usePrefersReducedMotion } from '@/shared/hooks/usePrefersReducedMotion';
import { normalizeInvitationLanguage } from '@/shared/i18n/invitationLanguage';
import { normalizeTemplateViewModel } from '../../model/templateModel';
import { projectLocale } from '../../shared/localizedContent';
import { formatEventDate, formatEventTime, resolveEvent } from '../../shared/eventDateTime';
import CoverBackground from '../../shared/Openings/CoverBackground';
import { useCinematicOpening, useCinematicPlayback } from '../../shared/Openings/cinematicOpeningContext';
import InvitationMenuSection from '../../shared/menu/InvitationMenuSection';
import SaveTheDate from '../../shared/SaveTheDate';
import ProgramTimeline from '../../shared/ProgramTimeline';
import { visibleProgramDays } from '../../shared/program';
import InvitationLightbox from '../../shared/Gallery/InvitationLightbox';
import MandatoryClosingSection from '../../shared/v10/MandatoryClosingSection';
import { useTemplateMusicController } from '../../experience/hooks/useTemplateMusicController';
import manifest from './template.json';
import './engagement-elegance.css';

const color = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : undefined;

function Rings({ className = '' }) {
  return <svg className={`ee-rings ${className}`} viewBox="0 0 260 180" fill="none" aria-hidden="true">
    <ellipse className="ee-ring ee-ring-first" cx="99" cy="91" rx="48" ry="65" transform="rotate(-28 99 91)" />
    <ellipse className="ee-ring ee-ring-second" cx="161" cy="91" rx="48" ry="65" transform="rotate(28 161 91)" />
    <path className="ee-ring-spark" d="M130 8v16m-8-8h16" />
  </svg>;
}

function Photo({ src, alt, priority = false, position = '50% 50%' }) {
  const [failed, setFailed] = useState(null);
  return src && failed !== src ? <img src={src}
    width="960" height="1440" alt={alt} loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : undefined} decoding="async" style={{ objectPosition: position }} onError={() => setFailed(src)} />
    : <div className="ee-photo-placeholder" role="img" aria-label={alt}><Rings /></div>;
}

export default function EngagementEleganceLayout({
  content = {}, tpl = {}, liveData, preview = false, previewStartClosed = false,
  previewGateCommand, previewChannel, showBack = true, backTo = '/templates', backLabel,
  useTemplateLink, primaryCtaLabel, showActions = true, children,
}) {
  const reduced = usePrefersReducedMotion();
  const startCinematic = useCinematicOpening();
  const playback = useCinematicPlayback();
  const [gate, setGate] = useState(preview && !previewStartClosed ? 'open' : 'closed');
  const [demoLocale, setDemoLocale] = useState(null);
  const [albumIndex, setAlbumIndex] = useState(null);
  const timer = useRef(null);
  const heading = useRef(null);
  const openButton = useRef(null);
  const cover = useRef(null);
  const focusAfterOpen = useRef(false);
  const hosted = Boolean(content.hasHostContent || tpl.hasHostContent || liveData || previewChannel);
  const vm = useMemo(() => {
    const source = { ...tpl, ...content, ...liveData };
    if (liveData) {
      if (liveData.groomName !== undefined) source.groom = liveData.groomName;
      if (liveData.brideName !== undefined) source.bride = liveData.brideName;
      if (liveData.couplePhoto !== undefined) source.coverImage = liveData.couplePhoto;
      if (liveData.photos !== undefined) source.gallery = liveData.photos;
      if (liveData.galleryImages !== undefined) source.gallery = liveData.galleryImages;
      if (liveData.musicUrl !== undefined) source.music = liveData.musicUrl;
    }
    const localized = !hosted && demoLocale && source.localizedContentV1
      ? projectLocale(source, demoLocale) : source;
    const model = normalizeTemplateViewModel({}, localized);
    return { ...model,
      ...(localized.contentLocale ? { groom: localized.groomName, bride: localized.brideName } : {}),
      // An intentionally empty message stays empty; never substitute wedding copy.
      messageText: localized.messageText ?? (typeof localized.message === 'string' ? localized.message : '') ?? '',
      title: localized.invitationTitle ?? localized.title ?? '',
      subtitle: localized.invitationSubtitle ?? localized.subtitle ?? '',
    };
  }, [content, tpl, liveData, hosted, demoLocale]);
  const language = normalizeInvitationLanguage(vm.languageMode);
  const english = language === 'en';
  const bilingual = language === 'both';
  const copy = (km, en) => english ? en : bilingual
    ? <><span lang="km">{km}</span><span className="ee-translation" lang="en">{en}</span></> : km;
  const label = (km, en) => english ? en : bilingual ? `${km} / ${en}` : km;
  const enabled = key => vm.enabledSections?.[key] !== false;
  const event = resolveEvent(vm);
  const date = event.validDate ? formatEventDate(event.date, english, english ? 'latin' : 'khmer', { weekday: 'long' }) : vm.dateText;
  const time = event.time ? formatEventTime(event.time, english, english ? 'latin' : 'khmer') : '';
  const opened = gate === 'open';
  const gallery = vm.gallery.filter(image => image.src);
  const hasProgram = visibleProgramDays(vm).some(day => day.items.some(item => item.enabled !== false));
  const photo = vm.couplePhoto ?? vm.coverImage ?? vm.portraitImage ?? '';
  const focal = vm.coverFocalPoint === 'top' ? '50% 15%' : vm.coverFocalPoint === 'bottom' ? '50% 85%' : '50% 50%';
  // No catalog soundtrack is ever played for this design; only an owner's selection.
  const musicSource = hosted && enabled('music') ? vm.music : '';
  const [audioRef, music] = useTemplateMusicController(musicSource);
  const pauseMusic = music.pause;
  const name = (value, translation) => <span className={/[\u1780-\u17ff]/.test(value || '') ? 'ee-name-km' : undefined}>
    {value}{bilingual && translation && translation !== value && <small lang="en">{translation}</small>}
  </span>;
  const names = <>{name(vm.groom, vm.groomEn)}<span className="ee-amp" aria-hidden="true">&</span>{name(vm.bride, vm.brideEn)}</>;
  const family = [vm.family?.groomParents, vm.family?.brideParents].map(value => Array.isArray(value) ? value.filter(Boolean).join(english ? ' & ' : ' និង ') : value || '');

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!previewGateCommand) return;
    clearTimeout(timer.current);
    setGate(previewGateCommand.open ? 'open' : 'closed');
  }, [previewGateCommand]);
  useEffect(() => {
    if (reduced && gate === 'opening') { clearTimeout(timer.current); setGate('open'); }
  }, [reduced, gate]);
  useEffect(() => {
    if (opened && focusAfterOpen.current) {
      heading.current?.focus({ preventScroll: true });
      focusAfterOpen.current = false;
    }
  }, [opened]);
  useEffect(() => { if (playback.active) pauseMusic(); }, [playback.active, pauseMusic]);

  const open = (skip = false) => {
    if (gate !== 'closed' && !skip) return;
    clearTimeout(timer.current);
    focusAfterOpen.current = true;
    if (skip) {
      playback.stop(); setGate('open'); return;
    }
    const duration = reduced ? 0 : 1050;
    if (!startCinematic(() => void music.play(), duration) && music.hasMusic) void music.play();
    if (reduced) setGate('open');
    else { setGate('opening'); timer.current = setTimeout(() => setGate('open'), duration); }
  };
  const replay = () => {
    clearTimeout(timer.current); playback.stop(); music.pause(); setGate('closed');
    requestAnimationFrame(() => { cover.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); openButton.current?.focus({ preventScroll: true }); });
  };
  const style = { ...manifest.tokens, ...manifest.assetSlots,
    ...(color(vm.primaryColor || vm.design?.primaryColor) ? { '--ee-ink': vm.primaryColor || vm.design.primaryColor } : {}),
    ...(color(vm.secondaryColor || vm.design?.secondaryColor) ? { '--ee-gold': vm.secondaryColor || vm.design.secondaryColor } : {}),
    ...(color(vm.backgroundColor || vm.design?.backgroundColor) ? { '--ee-paper': vm.backgroundColor || vm.design.backgroundColor } : {}),
  };
  const sections = {
    countdown: enabled('countdown') && vm.saveTheDate?.enabled !== false && <section key="countdown" className="ee-date ee-section" data-section-key="countdown" aria-labelledby="ee-date-title">
      <div><p className="ee-note">{copy('កត់ទុកថ្ងៃពិសេស', 'Keep the day for us')}</p><h2 id="ee-date-title">{copy('ជួបគ្នាឆាប់ៗនេះ', 'A date with a little meaning.')}</h2></div>
      <SaveTheDate content={vm} english={english} heading={false} />
    </section>,
    schedule: enabled('schedule') && vm.showSchedule !== false && hasProgram && <section key="schedule" id="ee-program" className="ee-program ee-section" data-section-key="schedule" aria-labelledby="ee-program-title">
      <div className="ee-section-heading"><span className="ee-note">{copy('ពេលវេលាដ៏មានន័យ', 'The lovely little details')}</span><h2 id="ee-program-title">{copy('កម្មវិធីភ្ជាប់ពាក្យ', 'A morning to remember.')}</h2><p>{date}</p></div>
      <ProgramTimeline content={vm} english={english} naturalTime />
    </section>,
    gallery: enabled('gallery') && gallery.length > 0 && <section key="gallery" id="ee-gallery" className="ee-gallery ee-section" data-section-key="gallery" aria-labelledby="ee-gallery-title">
      <div className="ee-section-heading"><Heart size={20} strokeWidth={1.25} aria-hidden="true" /><h2 id="ee-gallery-title">{copy('អនុស្សាវរីយ៍របស់យើង', 'A few of our favourite moments.')}</h2><p>{copy('រូបភាពតូចៗ នៃរឿងរ៉ាវរបស់យើង', 'Little glimpses of a story that is only just beginning.')}</p></div>
      <div className="ee-photo-grid">{gallery.map((image, index) => <figure key={`${image.src}-${index}`}>
        <button type="button" onClick={() => setAlbumIndex(index)} aria-label={`${label('មើលរូបថត', 'View photo')} ${index + 1}`}>
          <Photo {...image} /><span className="ee-photo-expand"><ArrowUpRight size={20} aria-hidden="true" /></span>
        </button>{image.caption && <figcaption>{image.caption}</figcaption>}
      </figure>)}</div>
      <InvitationLightbox images={gallery} index={albumIndex} onIndexChange={setAlbumIndex} onClose={() => setAlbumIndex(null)} />
    </section>,
    map: enabled('map') && enabled('venue') && (vm.venueName || vm.venueAddress) && <section key="map" id="ee-venue" className="ee-venue" data-section-key="map" aria-labelledby="ee-venue-title">
      <div className="ee-venue-illustration" aria-hidden="true"><Rings /><span>{[vm.groom, vm.bride].filter(Boolean).map(value => Array.from(value)[0]).join(' & ')}</span></div>
      <div className="ee-venue-copy"><span className="ee-note">{copy('ទីកន្លែងជួបជុំ', 'Meet us here')}</span><h2 id="ee-venue-title">{vm.venueName}</h2><p>{vm.venueAddress}</p>{vm.venueHall && <p>{vm.venueHall}</p>}<p className="ee-venue-time"><MapPin size={17} aria-hidden="true" />{time}{event.timezone && <span>{event.timezone.replaceAll('_', ' ')}</span>}</p>
        {vm.googleMapsUrl && <a className="ee-button ee-button-light" href={vm.googleMapsUrl} target="_blank" rel="noopener noreferrer">{copy('បើកផែនទី', 'Get directions')}<ArrowUpRight size={18} aria-hidden="true" /></a>}
      </div>
    </section>,
    rsvp: enabled('rsvp') && (
      <Fragment key="rsvp">
        <InvitationMenuSection wedding={false} content={vm} english={english} />
        <section id="ee-rsvp" className="ee-rsvp ee-section" data-section-key="rsvp" aria-labelledby="ee-rsvp-title">
          <Rings /><h2 id="ee-rsvp-title">{copy('វត្តមានលោកអ្នក ជាក្តីរីករាយរបស់យើង', 'There’s a place for you here.')}</h2>
          <p>{copy('សូមចូលរួមចែករំលែកភាពរីករាយជាមួយយើងខ្ញុំ។', 'It wouldn’t be the same without you. Let us know if you can join us.')}</p>
          {children || <p className="ee-demo-notice">{copy('នេះជាគំរូបង្ហាញ។ សូមឆ្លើយតបតាមសំបុត្រអញ្ជើញដែលបានផ្សព្វផ្សាយ។', 'You’re viewing a sample invitation. Guests can RSVP on the published invitation.')}</p>}
        </section>
      </Fragment>
    ),
  };
  const order = [...new Set([...(Array.isArray(vm.sectionOrder) ? vm.sectionOrder.map(key => key === 'venue' ? 'map' : key) : []), 'countdown', 'schedule', 'gallery', 'map', 'rsvp'])];
  return <div className="tpl-engagement-elegance" style={style} lang={english ? 'en' : 'km'} data-template-renderer="engagement-elegance" data-motion={reduced ? 'reduced' : 'full'} data-gate={gate}>
    {showBack && !preview && <nav className="ee-toolbar" aria-label={label('គំរូសំបុត្រអញ្ជើញ', 'Template navigation')}>
      <Link to={backTo}><ArrowLeft size={16} aria-hidden="true" /><span>{backLabel || label('គំរូទាំងអស់', 'All templates')}</span></Link>
      <span className="ee-template-name" lang="en">Engagement Elegance</span>
      {useTemplateLink && showActions && <Link className="ee-use-template" to={useTemplateLink}>{primaryCtaLabel || label('ប្រើគំរូនេះ', 'Use this design')}<ArrowUpRight size={16} aria-hidden="true" /></Link>}
    </nav>}
    {!hosted && !preview && <nav className="ee-demo-languages" aria-label="Preview language">
      <button type="button" lang="km" aria-pressed={!english} onClick={() => setDemoLocale('km')}>ខ្មែរ</button>
      <button type="button" lang="en" aria-pressed={english} onClick={() => setDemoLocale('en')}>English</button>
    </nav>}
    {!opened ? <main ref={cover} className={`ee-cover is-${gate}`} aria-label={label('គម្របសំបុត្រអញ្ជើញ', 'Invitation cover')}>
      <div className="ee-cover-copy"><p className="ee-note">{copy('សូមគោរពអញ្ជើញ', 'With love, you’re invited')}</p><h1>{vm.title || copy('ពិធីភ្ជាប់ពាក្យ', 'Our engagement')}</h1>
        <div className="ee-cover-names">{names}</div><p className="ee-cover-subtitle">{vm.subtitle}</p>
        <p className="ee-cover-date">{date}</p>
        {vm.isPersonalizedGuest && vm.guestName && <p className="ee-guest">{copy('ជូនចំពោះ', 'Especially for')} <strong>{vm.guestName}</strong></p>}
        <button ref={openButton} type="button" className="ee-button" onClick={() => open()} disabled={gate === 'opening'}>{gate === 'opening' ? copy('កំពុងបើក…', 'Opening…') : copy('បើកសំបុត្រអញ្ជើញ', 'Open invitation')}<ArrowUpRight size={19} aria-hidden="true" /></button>
        <button type="button" className="ee-skip" onClick={() => open(true)}>{copy('មើលព័ត៌មានភ្លាម', 'Go straight to the details')}</button>
      </div>
      <div className="ee-cover-art"><CoverBackground content={vm} templateDefault={manifest.cover} priority /><div className="ee-cover-paper"><Rings /><p>{copy('ពាក្យសន្យាមួយ ជីវិតរួមគ្នា', 'A lifetime starts with a promise.')}</p></div><span className="ee-cover-corner" aria-hidden="true" /></div>
    </main> : <>
      <main id="ee-details" className="ee-details">
        <section className="ee-hero ee-section" data-section-key="hero" aria-labelledby="ee-names">
          <div className="ee-hero-copy"><p className="ee-note">{vm.title || copy('ពិធីភ្ជាប់ពាក្យ', 'Our engagement')}</p><h1 ref={heading} id="ee-names" tabIndex={-1} className="ee-names" aria-label={[vm.groom, vm.bride].filter(Boolean).join(' & ')}>{names}</h1>
            <p className="ee-hero-subtitle">{vm.subtitle}</p><div className="ee-hero-date"><time dateTime={event.validDate ? event.date : undefined}>{date}</time>{time && <span>{time}</span>}</div>
            <a className="ee-down-link" href={enabled('schedule') && vm.showSchedule !== false && hasProgram ? '#ee-program' : enabled('rsvp') ? '#ee-rsvp' : '#ee-closing'}>{copy('អានសំបុត្រអញ្ជើញ', 'A day to celebrate')}<ArrowDown size={17} aria-hidden="true" /></a>
          </div>
          {enabled('couplePhoto') && <figure className="ee-hero-photo"><div className="ee-photo-arch"><Photo src={photo} alt={label('រូបថតគូស្នេហ៍', 'The happy couple')} priority position={focal} /></div><Rings className="ee-photo-rings" /><figcaption>{copy('ពាក្យសន្យាមួយ ជីវិតរួមគ្នា', 'A lifetime starts with a promise.')}</figcaption></figure>}
        </section>
        {enabled('invitation') && <section className="ee-invitation ee-section" data-section-key="invitation" aria-labelledby="ee-invitation-title"><Rings />
          <h2 id="ee-invitation-title">{vm.messageTitle || copy('ដោយក្តីស្រឡាញ់ ពីគ្រួសារទាំងសងខាង', 'Together with our families')}</h2>
          {vm.messageText && <p>{vm.messageText}</p>}
          {enabled('family') && family.some(Boolean) && <div className="ee-families" data-section-key="family">{family.map((parents, index) => parents && <p key={index}>{parents}</p>)}</div>}
        </section>}
        {order.map(key => sections[key] || null)}
        <footer id="ee-closing" className="ee-closing" data-section-key="closing">
          {enabled('closing') && <><Heart size={19} strokeWidth={1.25} aria-hidden="true" /><h2>{vm.thankYouTitle || copy('អរគុណដោយក្តីស្រឡាញ់', 'With love, always.')}</h2>{vm.thankYouText && <p>{vm.thankYouText}</p>}<p className="ee-signature">{vm.groom} & {vm.bride}</p></>}
          <button type="button" className="ee-replay" onClick={replay}><RotateCcw size={15} aria-hidden="true" />{copy('មើលគម្របម្ដងទៀត', 'Replay the invitation')}</button>
          <MandatoryClosingSection
            content={vm}
            english={english}
            variant="botanical"
            isWedding={false}
            showHeading={false}
            showBrandLogo={vm.showBrandMark !== false}
          />
        </footer>
      </main>
      {enabled('rsvp') && <nav aria-label={label('ការចូលរួម', 'Attendance')}><a className="ee-floating-rsvp" href="#ee-rsvp">{copy('បញ្ជាក់ការចូលរួម', 'Join the celebration')}<ArrowUpRight size={16} aria-hidden="true" /></a></nav>}
    </>}
    {music.hasMusic && <aside aria-label={label('តន្ត្រី', 'Music')}><audio ref={audioRef} src={musicSource} loop preload="none" /><button className="ee-music" type="button" onClick={() => void music.toggle()} disabled={music.status === 'loading'} aria-label={music.playing ? label('ផ្អាកតន្ត្រី', 'Pause music') : label('ចាក់តន្ត្រី', 'Play music')} aria-pressed={music.playing}>{music.playing ? <Pause size={18} aria-hidden="true" /> : <Music2 size={18} aria-hidden="true" />}</button>{music.status === 'error' && <p className="ee-audio-status" role="status">{copy('មិនអាចចាក់តន្ត្រីបាន។ សូមសាកល្បងម្ដងទៀត។', 'Music could not play. Tap to try again.')}</p>}</aside>}
  </div>;
}
