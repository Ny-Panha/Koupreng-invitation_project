import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { countdownParts, formatEventDate, formatEventTime, formatNumerals, resolveEvent } from "../shared/eventDateTime";
import { safeIntroMedia } from "../shared/cinematicIntro";
import { usePrefersReducedMotion } from "@/shared/hooks/usePrefersReducedMotion";
import { localizedCreativeText, safeCreativeAsset } from "./creativeDocument";
import { MATCHA_MEDIA } from "./matchaDemo";
import "./matcha-silk.css";

function MatchaTimelineFallback({ editor, onFinish }) {
  useEffect(() => { if (!editor) onFinish(); }, [editor, onFinish]);
  return null;
}

const MatchaTimeline = lazy(() => import("./MatchaTimeline").catch(() => ({ default: MatchaTimelineFallback })));
const asset = name => MATCHA_MEDIA + "/cinematic-" + name + ".webp";
const photos = content => (content.gallery || []).map(item => safeIntroMedia(typeof item === "string" ? item : item?.src || item?.url)).filter(Boolean);
const focal = value => Number.isFinite(Number(value)) ? Math.min(100, Math.max(0, Number(value))) : 50;
const date = (content, english) => formatEventDate(content.eventDate, english, undefined, { weekday: "long" });

export function MatchaCorners({ flowers = false }) {
  return <div className="ams-corners" data-flowers={flowers || undefined} aria-hidden="true"><img src={asset("sbai-flowers")} alt="" draggable={false} /></div>;
}

function MatchaPortrait({ src, mobile, className, alt = "", eager = false }) {
  if (!src) return null;
  return <picture>{mobile && <source media="(max-width: 600px)" srcSet={mobile} />}
    <img className={className} src={src} alt={alt} fetchPriority={eager ? "high" : undefined}
      loading={eager ? "eager" : "lazy"} onError={event => { event.currentTarget.hidden = true; }} /></picture>;
}

export function MatchaReadingBackdrop({ content }) {
  const photo = safeIntroMedia(content.backgroundImage) || photos(content).at(-1) || safeIntroMedia(content.coverImage);
  return <>
    <div className="ams-reading-backdrop" aria-hidden="true"><div className="ams-reading-surface">
      <MatchaPortrait src={photo} mobile={safeIntroMedia(content.backgroundImageMobile)} className="ams-reading-photo" />
    </div></div>
    <div className="ams-reading-frame" aria-hidden="true"><MatchaCorners /></div>
  </>;
}

export function MatchaNames({ content, english, as: Tag = "p", short = false, artwork = false }) {
  const authored = content.invitationStyleV1;
  const name = (role) => (short && authored?.[role + (english ? "ShortNameEn" : "ShortName")])
    || content[role + "Name"] || content[role];
  const groom = name("groom");
  const bride = name("bride");
  if (!groom && !bride) return <Tag className="ams-names">{content.title}</Tag>;
  return <Tag className="ams-names" data-foil={artwork || undefined}>
    {artwork && <img className="ams-name-butterfly" src={asset("butterfly")} alt="" />}
    <span className="ams-names-line">
      <span className="ams-name-glyphs">{groom}</span>
      {groom && bride && <span className="ams-name-join">
        {artwork && !english ? <><span className="sr-only"> និង </span><img src={asset("hearts")} alt="" /></> : english ? "&" : "និង"}
      </span>}
      <span className="ams-name-glyphs">{bride}</span>
    </span>
    {artwork && <img className="ams-name-flourish" src={asset("flourish")} alt="" />}
  </Tag>;
}

export function MatchaMonogram({ content, english }) {
  const text = !english && content.coupleMonogram?.enabled && content.coupleMonogram?.text;
  if (!text) return null;
  return <div className="ams-authored-monogram">
    <img src={asset("butterfly")} alt="" className="ams-monogram-butterfly" />
    <img src={asset("hearts")} alt="" className="ams-monogram-hearts" />
    <span className="ams-foil-glyphs">{text}</span>
    <img className="ams-monogram-flourish" src={asset("flourish")} alt="" />
  </div>;
}

export function MatchaTitle({ text, as: Tag = "h2", className = "", id }) {
  return <Tag id={id} className={`ams-foil-title ${className}`}>
    <span aria-hidden="true" className="ams-title-ornament" />
    <span className="ams-foil-glyphs">{text}</span>
    <span aria-hidden="true" className="ams-title-ornament" />
  </Tag>;
}

export function MatchaOpening({ opening, content, english, copy, phase, duration, seek, editor, preview, onFinish, onFilmEnd, loadFilm, filmPoster, action }) {
  const scope = useRef(null);
  const film = phase === "film";
  const sequence = phase === "sequence" || film;
  const guest = content.guest?.guestName || content.guestName || (preview ? copy("Dear Guest", "ភ្ញៀវកិត្តិយស") : "");
  const photo = safeIntroMedia(content.coverImage) || photos(content)[0];
  const reveal = safeIntroMedia(content.couplePhoto) || photo;
  const silk = safeCreativeAsset(opening.gateArtwork) || asset("curtain-left");
  const paper = safeCreativeAsset(opening.artwork) || asset("paper");
  return <div className="ams-opening" ref={scope} data-sequence={sequence || undefined} data-film={film || undefined} data-portrait-cover={Boolean(photo) || undefined}>
    {sequence && <>
      <MatchaPortrait src={reveal} mobile={safeIntroMedia(content.couplePhotoMobile)} className="ams-opening-photo" eager />
      <div className="ams-reveal-wording" aria-hidden="true">
        <MatchaNames content={content} english={english} short artwork />
        <MatchaTitle as="p" className="ams-reveal-date" text={copy("Save the Date", "សូមរក្សាទុក\nកាលបរិច្ឆេទ")} />
        {content.eventDate && <time dateTime={content.eventDate}>{date(content, english)}</time>}
      </div>
      {loadFilm && <div className="ams-opening-film" inert={!film || undefined} aria-hidden={!film || undefined}>
        <MatchaVideo loadVideo={loadFilm} copy={copy} preview autoplay={film} poster={filmPoster || reveal} onEnded={onFilmEnd} />
      </div>}
      <div className="ams-reveal-frame"><MatchaCorners /></div>
      <div className="ams-curtains" aria-hidden="true">
        <div className="ams-curtain-left"><img src={silk} alt="" /></div>
        <div className="ams-curtain-right"><img src={asset("curtain-right")} alt="" /></div>
        <img className="ams-valance" src={asset("valance")} alt="" />
      </div>
    </>}
    <div className="ams-stationery" aria-hidden={sequence || undefined} inert={sequence || undefined}
      style={{ "--ams-stationery": paper ? `url("${encodeURI(paper)}")` : undefined }}>
      <MatchaCorners flowers />
      <div className="ams-flap" aria-hidden="true" />
      <MatchaPortrait src={photo} mobile={safeIntroMedia(content.coverImageMobile)} className="ams-sealed-portrait" eager />
      <div className="ams-print">
        <div className="ams-print-heading">
          <MatchaTitle as="p" className="ams-ceremonial"
            text={content.matchaWording?.coverTitle || localizedCreativeText(opening, english, "title") || copy("Wedding Invitation", "សិរីមង្គលអាពាហ៍ពិពាហ៍")} />
          <MatchaNames content={content} english={english} as="h1" short artwork />
        </div>
        <div className="ams-print-actions">
          <div className="ams-seal-place" aria-hidden="true"><img className="ams-seal" src={asset("butterfly-side")} alt="" /></div>
          {guest && <><p className="ams-guest-invitation">{copy("Cordially invited", "សូមគោរពអញ្ជើញ")}</p><p className="ams-guest">{guest}</p></>}
          {action}
          {content.matchaWording?.coverDetails && <p className="ams-cover-details">{content.matchaWording.coverDetails}</p>}
        </div>
      </div>
    </div>
    {sequence && <Suspense fallback={null}><MatchaTimeline scope={scope} duration={duration} seek={seek} editor={editor} onFinish={onFinish} /></Suspense>}
  </div>;
}

export function MatchaVideo({ loadVideo, copy, preview, autoplay, poster, onEnded }) {
  const video = useRef(null);
  const [requested, setRequested] = useState(preview || autoplay);
  const [state, setState] = useState({});
  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    let url;
    Promise.resolve().then(() => loadVideo(controller.signal)).then(blob => {
      if (!controller.signal.aborted) {
        url = URL.createObjectURL(blob);
        setState({ url });
      }
    }).catch(() => { if (!controller.signal.aborted) setState({ error: true }); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [loadVideo, requested]);
  useEffect(() => {
    if (autoplay && state.url) void video.current?.play().catch(() => {});
  }, [autoplay, state.url]);
  if (state.error) return <p role="status">{copy("The video is unavailable. You can still view the photos.", "មិនអាចចាក់វីដេអូបាន។ អ្នកនៅតែអាចមើលរូបថត។")}</p>;
  if (state.url) return <video ref={video} controls muted playsInline preload="metadata" src={state.url} poster={poster || undefined} onEnded={onEnded}
    onVolumeChange={event => { if (!event.currentTarget.muted) event.currentTarget.muted = true; }}
    aria-label={copy("Pre-wedding film", "វីដេអូមុនអាពាហ៍ពិពាហ៍")} onError={() => setState({ error: true })} />;
  return <div className="ams-film-poster">
    {poster && <img src={poster} alt="" loading="lazy" />}
    <button className="ci-action ams-video-button" type="button" disabled={requested} onClick={() => setRequested(true)}>
    {requested ? copy("Loading film…", "កំពុងផ្ទុកវីដេអូ…") : copy("Play wedding film", "មើលវីដេអូអាពាហ៍ពិពាហ៍")}
    </button></div>;
}

export function MatchaHero({ content, english, copy, title, photo, motionOff, loadVideo, videoScene, alt, filmPoster }) {
  const frame = useRef(null);
  const [inView, setInView] = useState(false);
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const alternate = photos(content).find(url => url !== photo);
  const first = (primaryFailed ? alternate : photo) || alternate;
  const second = !primaryFailed && photo && alternate;
  const reduce = usePrefersReducedMotion();
  const active = inView && !motionOff && !reduce;
  const pos = content.cinematicIntro?.focalPoint || { y: { top: 24, bottom: 76 }[content.coverFocalPoint] || 50 };
  useEffect(() => {
    const element = frame.current;
    if (!element || motionOff || reduce || typeof IntersectionObserver !== "function") return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting && !document.hidden);
    });
    const visibility = () => { if (document.hidden) setInView(false); else { observer.unobserve(element); observer.observe(element); } };
    observer.observe(element);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, [motionOff, reduce]);
  return <div className="ams-hero-chapter"><header ref={frame} className="ams-hero" data-motion-active={active || undefined} style={{ "--ams-focal": `${focal(pos.x)}% ${focal(pos.y)}%` }}>
    {first && <img className="ams-hero-photo" src={first} alt={alt || copy("Wedding portrait", "រូបថតអាពាហ៍ពិពាហ៍")}
      onError={event => { if (!primaryFailed && alternate) setPrimaryFailed(true); else event.currentTarget.hidden = true; }}
      fetchPriority="high" />}
    {second && active && <img className="ams-hero-photo ams-hero-alternate" src={second} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
    <MatchaCorners />
    <div className="ams-hero-type">
      <MatchaTitle as="p" className="ams-ceremonial" text={title || copy("Our wedding", "សិរីមង្គលអាពាហ៍ពិពាហ៍")} />
      <MatchaNames content={content} english={english} as="h1" short artwork />
      {content.eventDate && <time dateTime={content.eventDate}>{date(content, english)}</time>}
    </div>
    </header>{loadVideo && <div className="ams-film" data-preview-section="preWeddingVideo">
      <MatchaVideo key={videoScene} loadVideo={loadVideo} copy={copy} preview={videoScene > 0}
        poster={safeIntroMedia(filmPoster) || first} />
    </div>}
  </div>;
}

export function MatchaSaveDate({ content, english, copy, title }) {
  const event = resolveEvent(content);
  const settings = content.saveTheDate || {};
  if (settings.enabled === false) return null;
  return <div className="ams-save">
    <div className="ams-save-type">
      <MatchaTitle text={settings.heading || title || copy("Save the Date", "សូមរក្សាទុកកាលបរិច្ឆេទ")} />
      {settings.subtitle && <p>{settings.subtitle}</p>}
      <time dateTime={event.date}>{date(content, english)}</time>
      {content.eventTime && settings.showTime !== false && <p>{formatEventTime(content.eventTime, english)}</p>}
      {settings.showVenue && content.venueName && <p>{content.venueName}</p>}
    </div>
  </div>;
}

export function MatchaFormalDate({ content, english, copy }) {
  const event = resolveEvent(content);
  if (!event.validDate) return null;
  const [year, , day] = event.date.split("-");
  const numerals = english ? "latin" : "khmer";
  return <time className="ams-formal-date" dateTime={event.date}>
    <span className="ams-date-month">{formatEventDate(event.date, english, undefined, { month: "long", day: undefined, year: undefined })}</span>
    <span className="ams-date-side">{formatEventDate(event.date, english, undefined, { weekday: "long", day: undefined, month: undefined, year: undefined })}</span>
    <strong>{formatNumerals(Number(day), numerals)}</strong>
    <span className="ams-date-side">{content.eventTime ? formatEventTime(content.eventTime, english) : copy("Wedding day", "ថ្ងៃមង្គលការ")}</span>
    <span className="ams-date-year">{formatNumerals(Number(year), numerals)}</span>
  </time>;
}

export function MatchaCountdown({ content, english, copy, title }) {
  const event = resolveEvent(content);
  const target = event.instant;
  const [now, setNow] = useState(Date.now);
  const expired = target !== null && target <= now;
  useEffect(() => {
    if (target === null || expired || content.saveTheDate?.showCountdown === false) return;
    const tick = () => { if (!document.hidden) setNow(Date.now()); };
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [target, expired, content.saveTheDate?.showCountdown]);
  const parts = countdownParts(target, now);
  const labels = [["d", "Days", "ថ្ងៃ"], ["h", "Hours", "ម៉ោង"], ["m", "Minutes", "នាទី"], ["s", "Seconds", "វិនាទី"]];
  if (content.saveTheDate?.showCountdown === false || target === null) return null;
  return <div className="ams-countdown-scene">
    <img className="ams-chapter-crest" src={asset("crest")} alt="" loading="lazy" />
    <MatchaTitle text={title || copy("Save the Date", "សូមរក្សាទុកកាលបរិច្ឆេទ")} />
    {content.saveTheDate?.subtitle && <p>{content.saveTheDate.subtitle}</p>}
    <time dateTime={event.date}>{date(content, english)}{content.eventTime && content.saveTheDate?.showTime !== false && ` · ${formatEventTime(content.eventTime, english)}`}</time>
    {content.saveTheDate?.showVenue && content.venueName && <p>{content.venueName}</p>}
    <MatchaMonogram content={content} english={english} />
      {expired
        ? <p>{copy("Thank you for celebrating with us.", "សូមអរគុណដែលបានចូលរួមអបអរសាទរ។")}</p>
        : <dl className="ams-countdown" data-style={content.saveTheDate?.countdownStyle} aria-label={copy("Wedding countdown", "រាប់ថយក្រោយដល់ថ្ងៃមង្គលការ")}>
          {labels.map(([id, en, km]) => <div key={id}><dt>{copy(en, km)}</dt><dd>{formatNumerals(parts[id], content.saveTheDate?.numerals || (english ? "latin" : "khmer"))}</dd></div>)}
        </dl>}
  </div>;
}

export function MatchaMap({ content, props, copy, title }) {
  const [showMap, setShowMap] = useState(false);
  const id = useId();
  const href = safeIntroMedia(content.googleMapUrl);
  const directions = /^https:\/\//i.test(href) ? href : "";
  const map = safeCreativeAsset(content.sketchMapImage) || (import.meta.env.DEV && safeIntroMedia(content.sketchMapImage).startsWith("/__local-demo/matcha/") ? safeIntroMedia(content.sketchMapImage) : "");
  const query = content.venueAddress || content.venueName;
  return <>
    <h2>{title || copy("Wedding location", "ទីតាំងកម្មវិធី")}</h2>
    <address><strong>{content.venueName}</strong>{content.venueAddress && <span>{content.venueAddress}</span>}</address>
    {map && <figure className="ams-map-print">
      <a href={map} target="_blank" rel="noopener noreferrer" aria-label={copy("Open printed venue map", "បើកមើលប្លង់ទីតាំង") }>
        <img src={map} className="ams-map-art" alt={copy("Venue map supplied by the hosts", "ផែនទីទីតាំងផ្ដល់ដោយម្ចាស់កម្មវិធី")} loading="lazy" />
      </a>
      <figcaption>{copy("Printed invitation map", "ប្លង់ទីតាំងក្នុងសំបុត្រអញ្ជើញ")}</figcaption>
    </figure>}
    {directions && <div className="ams-map-actions">
      <a className="ci-action" href={directions} target="_blank" rel="noopener noreferrer">{copy("Get directions", "មើលផ្លូវ")}</a>
      {props.embed && query && <button className="ci-action" type="button" aria-expanded={showMap} aria-controls={id}
        onClick={() => setShowMap(value => !value)}>{showMap ? copy("Hide map", "លាក់ផែនទី") : copy("Show map", "បង្ហាញផែនទី")}</button>}
    </div>}
    <div id={id} hidden={!showMap}>{showMap && <iframe loading="lazy" title={copy("Wedding venue map", "ផែនទីទីតាំងពិធី")}
      referrerPolicy="no-referrer" src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`} />}</div>
  </>;
}

export function MatchaShare({ url, copy }) {
  const [status, setStatus] = useState("");
  const share = async () => {
    setStatus("");
    try {
      if (navigator.share) {
        await navigator.share({ title: copy("Wedding invitation", "សំបុត្រអញ្ជើញអាពាហ៍ពិពាហ៍"), url });
      } else {
        await navigator.clipboard.writeText(url);
        setStatus(copy("Invitation link copied", "បានចម្លងតំណសំបុត្រអញ្ជើញ"));
      }
    } catch (error) {
      if (error?.name !== "AbortError") setStatus(copy("Could not share this link.", "មិនអាចចែករំលែកតំណនេះបានទេ។"));
    }
  };
  return <div className="ams-share">
    <button type="button" className="ci-action" onClick={share}>{copy("Share invitation", "ចែករំលែកសំបុត្រអញ្ជើញ")}</button>
    {status && <p role="status">{status}</p>}
  </div>;
}
