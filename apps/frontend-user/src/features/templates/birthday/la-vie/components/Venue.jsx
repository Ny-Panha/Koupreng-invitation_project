import { MapPin, ExternalLink } from "lucide-react";

export default function Venue({ event, copy }) {
  return (
          <div className="lv-venue-card">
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
