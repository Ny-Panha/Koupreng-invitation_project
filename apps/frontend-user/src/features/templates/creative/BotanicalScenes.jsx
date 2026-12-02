import { useId, useRef, useState } from "react";
import { ArrowDown, MapPin, Menu } from "lucide-react";
import { localizedCreativeText, safeCreativeAsset } from "./creativeDocument";
import { safeDirections } from "../shared/invitationFeatures";
import { formatEventDate } from "../shared/eventDateTime";
import "./botanical-scenes.css";

function names(content) {
  return [content.groomName || content.groom, content.brideName || content.bride].filter(Boolean);
}

function initials(content, english) {
  const segmenter = new Intl.Segmenter(english ? "en" : "km", { granularity: "grapheme" });
  return names(content).map(name => [...segmenter.segment(String(name).trim())][0]?.segment).filter(Boolean).join(" · ");
}

function Ornament({ className, asset }) {
  const src = safeCreativeAsset(asset);
  return src ? <img className={className} src={src} alt="" decoding="async" /> : null;
}

export function OrnateCover({ props, content, english, copy, photo, details, scene = "body", children, motionOff }) {
  const title = localizedCreativeText(props, english) || names(content).join(" & ") || content.title || copy("You’re invited", "សូមអញ្ជើញចូលរួម");
  const caption = localizedCreativeText(props, english, "caption");
  const guest = content.guest?.guestName || content.guestName;
  const background = props.coverPhoto && photo ? photo : safeCreativeAsset(props.asset);
  return <header className="ci-botanical-arch" data-scene={scene} data-motion-off={motionOff || undefined}>
    <div className="ci-botanical-window">
      {background && <img className="ci-botanical-landscape" src={background} alt={props.coverPhoto && photo ? "" : props.alt || ""}
        loading="eager" fetchPriority={scene === "welcome" ? "high" : "auto"} decoding="async" />}
    </div>
    <Ornament className="ci-botanical-frame" asset={props.frame} />
    <Ornament className="ci-botanical-bird ci-botanical-bird-one" asset={props.bird} />
    <Ornament className="ci-botanical-bird ci-botanical-bird-two" asset={props.bird} />
    <Ornament className="ci-botanical-florals" asset={props.florals} />
    {scene === "landscape" && <Ornament className="ci-botanical-petals" asset={props.petals} />}
    <div className="ci-botanical-title">
      {caption && <p>{caption}</p>}
      <h1>{title}</h1>
      {scene === "landscape" && content.eventDate && <p>{formatEventDate(content.eventDate, english)}</p>}
      {scene !== "landscape" && guest && <p className="ci-botanical-guest">{guest}</p>}
      {children}
      {scene === "body" && details && <a className="ci-action" href={`#design-${details}`}>
        {localizedCreativeText(props, english, "label") || copy("Invitation details", "ព័ត៌មានសំបុត្រអញ្ជើញ")}
        <ArrowDown size={15} aria-hidden="true" /></a>}
    </div>
  </header>;
}

export function BotanicalEmblem({ props, content, english, title = false }) {
  const heading = localizedCreativeText(props, english) || (title ? content.title : initials(content, english));
  const caption = localizedCreativeText(props, english, "caption");
  return <div className={title ? "ci-botanical-lockup" : "ci-botanical-medallion"}>
    <Ornament className="ci-botanical-emblem" asset={props.asset} />
    {heading && <h2>{heading}</h2>}
    {caption && <p>{caption}</p>}
    <Ornament className="ci-botanical-emblem-flowers" asset={props.florals} />
  </div>;
}

export function CreativeMap({ content, props, copy, english, title, previousDirections }) {
  const [showMap, setShowMap] = useState(false);
  const mapId = useId();
  const query = [content.venueName, content.venueAddress].filter(Boolean).join(", ");
  const directions = props.embed
    ? safeDirections(content.googleMapUrl) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : previousDirections;
  return <>
    <h2>{title || content.venueName || copy("Venue", "ទីតាំង")}</h2>
    {title && content.venueName && <p>{content.venueName}</p>}
    {content.venueAddress && <p>{content.venueAddress}</p>}
    {props.embed && <div className="ci-botanical-map" data-expanded={showMap || undefined}>
      <div id={mapId} hidden={!showMap}>{showMap && <iframe title={copy("Venue map", "ផែនទីទីតាំងកម្មវិធី")} loading="lazy" referrerPolicy="no-referrer"
        src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`} />}</div>
      <button type="button" aria-expanded={showMap} aria-controls={mapId} onClick={() => setShowMap(value => !value)}>
        <MapPin size={21} aria-hidden="true" />{showMap ? copy("Hide map", "លាក់ផែនទី") : copy("Load venue map", "ផ្ទុកផែនទីទីតាំង")}
      </button>
    </div>}
    {/^https?:\/\//i.test(directions) && <a className="ci-action" href={directions} target="_blank" rel="noopener noreferrer">
      {localizedCreativeText(props, english, "label") || copy("Get directions", "មើលផ្លូវ")}
    </a>}
  </>;
}

export function BotanicalNavigation({ copy, children }) {
  const menu = useRef(null);
  return <details ref={menu} className="ci-botanical-menu" onKeyDown={event => {
    if (event.key === "Escape" && menu.current?.open) {
      menu.current.open = false;
      menu.current.querySelector("summary")?.focus();
    }
  }}><summary><Menu size={20} aria-hidden="true" />{copy("Sections", "ផ្នែក")}</summary>
    <nav aria-label={copy("Invitation sections", "ផ្នែកសំបុត្រអញ្ជើញ")} onClick={event => {
      const target = event.target.closest("a");
      if (!target) return;
      menu.current.open = false;
      document.getElementById(target.hash.slice(1))?.focus({ preventScroll: true });
    }}>{children}</nav>
  </details>;
}
