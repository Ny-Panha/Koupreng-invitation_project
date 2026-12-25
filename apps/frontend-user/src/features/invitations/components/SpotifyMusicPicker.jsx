import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useState, useRef, useEffect } from "react";
import {
    Check,
    ChevronDown,
    Disc3,
    Music2,
    Pause,
    Play,
    Search,
    VolumeX,
} from "lucide-react";
import { useClickOutside } from "../../../shared/hooks/useClickOutside";
import { MUSIC_TRACKS } from "../../../shared/data/musicTracks";
import { musicCatalogService } from "../../../shared/api/musicCatalogApi";
import "./SpotifyMusicPicker.css";

function findTrackByUrl(tracks, url) {
    if (!url || typeof url !== "string") return null;
    const normalized = url.trim();
    if (!normalized) return null;
    return tracks.find((t) => {
        if (!t.url) return false;
        if (t.url === normalized) return true;
        try {
            return decodeURI(t.url) === decodeURI(normalized);
        } catch {
            return false;
        }
    }) || null;
}

function getTrackMeta(track) {
    if (track.id === "none") {
        return {
            artist: track.artist || "បិទសំឡេង",
            sub: track.description || "គ្មានតន្ត្រី Background",
            coverClass: track.coverClass || "cover-none",
            icon: VolumeX,
        };
    }
    const subParts = [track.description, track.duration].filter(Boolean);
    return {
        artist: track.artist || "Koupreng",
        sub: subParts.join(" • ") || "បទចម្រៀងពិធីការ",
        coverClass: track.coverClass || "cover-1",
        icon: Music2,
    };
}

export function SpotifyMusicPicker({ value, musicUrl, onChange }) {
  const uiCopy = useUiCopy();
    const [tracks, setTracks] = useState(() => musicCatalogService.peek() || MUSIC_TRACKS);
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [previewTrackId, setPreviewTrackId] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const audioRef = useRef(null);
    const containerRef = useRef(null);

    useClickOutside(containerRef, () => {
        setIsOpen(false);
        setSearchQuery("");
    });

    useEffect(() => {
        let active = true;
        const load = (force = false) => {
            musicCatalogService
                .list({ force })
                .then((liveTracks) => {
                    if (active && Array.isArray(liveTracks) && liveTracks.length > 0) {
                        setTracks(liveTracks);
                    }
                })
                .catch(() => {
                    // Keep fallback tracks when backend is offline or in isolated unit tests.
                });
        };
        load(false);
        const unsubscribe = musicCatalogService.subscribe(() => load(true));
        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        musicCatalogService
            .list({ force: true })
            .then((liveTracks) => {
                if (active && Array.isArray(liveTracks) && liveTracks.length > 0) {
                    setTracks(liveTracks);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [isOpen]);

    const selectedTrack =
        tracks.find((t) => t.id === value) ||
        findTrackByUrl(tracks, musicUrl) ||
        tracks[0] ||
        MUSIC_TRACKS[0];
    const selectedMeta = getTrackMeta(selectedTrack);
    const SelectedIcon = selectedMeta.icon;

    const filteredTracks = tracks.filter((track) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const meta = getTrackMeta(track);
        return (
            track.name.toLowerCase().includes(q) ||
            (track.nameEn && track.nameEn.toLowerCase().includes(q)) ||
            (meta.artist && meta.artist.toLowerCase().includes(q)) ||
            (meta.sub && meta.sub.toLowerCase().includes(q))
        );
    });

    // Handle play/pause preview
    const togglePreview = (track, e) => {
        if (e) e.stopPropagation();
        if (!track.url) return;

        if (previewTrackId === track.id) {
            if (isPlaying) {
                audioRef.current?.pause();
                setIsPlaying(false);
            } else {
                audioRef.current?.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            }
        } else {
            setPreviewTrackId(track.id);
            if (audioRef.current) {
                audioRef.current.src = track.url;
                audioRef.current.load();
                audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            }
        }
    };

    // Clean up audio on unmount
    useEffect(() => {
        const audio = audioRef.current;
        return () => {
            if (audio) {
                audio.pause();
            }
        };
    }, []);

    const formatTime = (seconds) => {
        if (!seconds || isNaN(seconds)) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
            setDuration(audioRef.current.duration || 0);
        }
    };

    const handleAudioEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const isSelectedPlaying = (previewTrackId === selectedTrack.id || (previewTrackId === null && selectedTrack.url)) && isPlaying;
    const activePreviewTrack = tracks.find((t) => t.id === previewTrackId);

    return (
        <div ref={containerRef} className="spotify-picker-container">
            {/* Hidden Audio Element for Preview */}
            <audio
                ref={audioRef}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleAudioEnded}
                onPause={() => setIsPlaying(false)}
                onPlay={() => setIsPlaying(true)}
            />

            {/* Header */}
            <div className="spotify-picker-header">
                <div className="spotify-brand">
                    <Disc3 size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>{uiCopy("តន្ត្រីពី Spotify", "Spotify music")}</span>
                </div>
                <div className={`spotify-status-pill ${value === "none" ? "muted" : ""}`}>
                    {value === "none" ? "មិនប្រើតន្ត្រី" : `កំពុងប្រើ: ${selectedTrack.name}`}
                </div>
            </div>

            {/* Selected Active Track Banner (Always visible, click to open/close) */}
            <div
                className={`spotify-selected-banner ${isOpen ? "is-open" : ""}`}
                onClick={() => setIsOpen((prev) => !prev)}
            >
                {/* Album Artwork with Play button */}
                <div className={`spotify-album-art ${selectedMeta.coverClass}`}>
                    <SelectedIcon className="spotify-album-icon" />
                    {selectedTrack.url && (
                        <button
                            type="button"
                            className={`spotify-play-btn ${isSelectedPlaying ? "is-active" : ""}`}
                            onClick={(e) => togglePreview(selectedTrack, e)}
                            title={isSelectedPlaying ? "Pause Preview" : "Play Preview"}
                        >
                            {isSelectedPlaying ? <Pause size={16} strokeWidth={1.75} aria-hidden="true" /> : <Play size={16} strokeWidth={1.75} style={{ marginLeft: "2px" }} aria-hidden="true" />}
                        </button>
                    )}
                </div>

                {/* Track Details */}
                <div className="spotify-track-info">
                    <div className="spotify-track-title">{selectedTrack.name}</div>
                    <div className="spotify-track-artist">
                        {selectedMeta.artist} • {selectedMeta.sub}
                    </div>
                </div>

                {/* Animated Equalizer Wave (when selected track is playing) */}
                {isSelectedPlaying && (
                    <div className="spotify-equalizer" title={uiCopy("កំពុងលេង...", "Playing...")}>
                        <div className="spotify-eq-bar" />
                        <div className="spotify-eq-bar" />
                        <div className="spotify-eq-bar" />
                        <div className="spotify-eq-bar" />
                    </div>
                )}

                {/* Change Track Action Button */}
                <button
                    type="button"
                    className="spotify-change-btn"
                    aria-expanded={isOpen}
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsOpen((prev) => !prev);
                    }}
                >
                    <span>{isOpen ? uiCopy("បិទ", "Close") : uiCopy("ប្តូរបទ", "Change track")}</span>
                    <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true"
                        style={{
                            transform: isOpen ? "rotate(180deg)" : "none",
                            transition: "transform 0.2s ease",
                        }}
                    />
                </button>
            </div>

            {/* Dropdown Track List (Shown ONLY when open, auto-closes on select) */}
            {isOpen && (
                <div style={{ marginTop: "10px" }}>
                    {/* Live Search Bar for many songs */}
                    <div className="spotify-search-wrap">
                        <Search size={16} strokeWidth={1.75} className="spotify-search-icon" aria-hidden="true" />
                        <input
                            type="text"
                            className="spotify-search-input"
                            aria-label={uiCopy("ស្វែងរកបទចម្រៀង ឬអ្នកច្រៀង", "Search songs or artists")}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={uiCopy("ស្វែងរកបទចម្រៀង ឬអ្នកច្រៀង...", "Search songs or artists...")}
                            autoFocus
                        />
                    </div>

                    <div className="spotify-track-list">
                        {filteredTracks.length === 0 ? (
                            <div className="spotify-no-result">
                                {uiCopy("មិនមានបទចម្រៀងត្រូវនឹង \"", "No songs match \"")}{searchQuery}{uiCopy("\" ទេ", "\"")}
                            </div>
                        ) : (
                            filteredTracks.map((track) => {
                                const isSelected = selectedTrack.id === track.id;
                                const isCurrentPreview = previewTrackId === track.id && isPlaying;
                                const meta = getTrackMeta(track);
                                const CoverIcon = meta.icon;

                        return (
                            <div
                                key={track.id}
                                className={`spotify-track-item ${isSelected ? "is-selected" : ""}`}
                            >
                                {/* Album Artwork with Play button */}
                                <div className={`spotify-album-art ${meta.coverClass}`}>
                                    <CoverIcon className="spotify-album-icon" />
                                    {track.url && (
                                        <button
                                            type="button"
                                            className={`spotify-play-btn ${isCurrentPreview ? "is-active" : ""}`}
                                            onClick={(e) => togglePreview(track, e)}
                                            title={isCurrentPreview ? "Pause Preview" : "Play Preview"}
                                        >
                                            {isCurrentPreview ? <Pause size={15} strokeWidth={1.75} aria-hidden="true" /> : <Play size={15} strokeWidth={1.75} style={{ marginLeft: "2px" }} aria-hidden="true" />}
                                        </button>
                                    )}
                                </div>

                                {/* Track Details */}
                                <button type="button" className="spotify-track-info spotify-select-track" aria-pressed={isSelected}
                                    onClick={() => { onChange(track.id, track.url); setIsOpen(false); containerRef.current?.querySelector('.spotify-change-btn')?.focus(); }}>
                                    <span className="spotify-track-title">{track.name}</span>
                                    <span className="spotify-track-artist">
                                        {meta.artist} • {meta.sub}
                                    </span>
                                </button>

                                {/* Animated Equalizer Wave (when this song is currently playing) */}
                                {isCurrentPreview && (
                                    <div className="spotify-equalizer" title={uiCopy("កំពុងលេង...", "Playing...")}>
                                        <div className="spotify-eq-bar" />
                                        <div className="spotify-eq-bar" />
                                        <div className="spotify-eq-bar" />
                                        <div className="spotify-eq-bar" />
                                    </div>
                                )}

                                {/* Radio / Selection Indicator */}
                                <div className="spotify-select-indicator">
                                    {isSelected && <Check size={16} strokeWidth={2} aria-hidden="true" />}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    )}

            {/* Spotify Now Playing Scrubber (if previewing) */}
            {activePreviewTrack && activePreviewTrack.url && isPlaying && (
                <div className="spotify-now-playing-bar">
                    <button
                        type="button"
                        className="spotify-bar-play-toggle"
                        onClick={() => togglePreview(activePreviewTrack)}
                        title={isPlaying ? "Pause" : "Play"}
                    >
                        {isPlaying ? <Pause size={16} strokeWidth={1.75} aria-hidden="true" /> : <Play size={16} strokeWidth={1.75} style={{ marginLeft: "2px" }} aria-hidden="true" />}
                    </button>
                    <div className="spotify-bar-info">
                        <div className="spotify-bar-title">{activePreviewTrack.name}</div>
                        <div className="spotify-progress-wrap">
                            <span className="spotify-time-display">{formatTime(currentTime)}</span>
                            <div className="spotify-progress-track">
                                <div
                                    className="spotify-progress-fill"
                                    style={{
                                        width: duration > 0 ? `${(currentTime / duration) * 100}%` : "0%",
                                    }}
                                />
                            </div>
                            <span className="spotify-time-display">{formatTime(duration)}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SpotifyMusicPicker;
