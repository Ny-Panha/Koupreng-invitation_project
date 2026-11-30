import { MapPin, ExternalLink } from "lucide-react";

export default function Venue({ event, copy }) {
  return (
          <div className="lv-venue-card">
            <a className="lv-map-print" href={event.venue.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={copy("បើកទីតាំងក្នុង Google Maps", "View location in Google Maps")}>
              <svg viewBox="0 0 320 238" aria-hidden="true">
                <defs><pattern id="lv-streets" width="63" height="37" patternTransform="rotate(-23)" patternUnits="userSpaceOnUse"><rect width="63" height="37" fill="#e4e0d8"/><rect x="4" y="4" width="55" height="29" rx="3" fill="#efede8"/><path d="M0 0H63M0 0V37" stroke="white" strokeWidth="6"/></pattern></defs>
                <rect width="320" height="238" fill="url(#lv-streets)"/>
                <path d="M-10 181L330 43M89 -15L206 250" stroke="#d2b983" strokeWidth="11"/><path d="M-10 181L330 43M89 -15L206 250" stroke="#fff4c9" strokeWidth="7"/>
                <g fill="#5c5a58" fontSize="10"><text x="28" y="152" transform="rotate(-22 28 152)">St. 528</text><text x="103" y="38" transform="rotate(65 103 38)">St. 347</text></g>
                <path d="M152 118s-15-16-15-26a15 15 0 1 1 30 0c0 10-15 26-15 26" fill="#b84134"/><circle cx="152" cy="91" r="5" fill="#fff"/>
              </svg>
              <span>Google Maps ↗</span>
            </a>
            <div className="lv-venue-icon">
              <MapPin size={20} aria-hidden="true" />
            </div>
            <h3>{copy(event.venue.nameKm, event.venue.nameEn)}</h3>
            <p>{copy(event.venue.addressKm, event.venue.addressEn)}</p>
            <a
              href={event.venue.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lv-gold-outline-btn"
            >
              <span>{copy("បើកផែនទី Google Maps", "Open in Google Maps")}</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
  );
}
