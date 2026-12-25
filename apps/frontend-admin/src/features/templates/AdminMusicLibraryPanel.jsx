import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Music,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { useResource } from "../../shared/hooks";
import { useAdminLanguage } from "../../app/providers/AdminLanguageProvider";
import adminManagementService from "../../shared/api/adminService";
import {
  ActionButton,
  ConfirmDialog,
  Empty,
  ErrorState,
  Loading,
  SearchInput,
} from "../../shared/ui";
import { creativeMediaUrl } from "./creative/creativeEditor";

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

export default function AdminMusicLibraryPanel({ onNotify }) {
  const { lang } = useAdminLanguage();
  const en = lang === "en";
  const copy = (e, k) => (en ? e : k);

  const { data, setData, loading, error, reload } = useResource(adminManagementService.musicTracks);

  const [songUrl, setSongUrl] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState("");
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef(null);

  const tracks = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((track) =>
      [track.title, track.titleEn, track.artist, track.trackCode, track.description, track.sourceUrl]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [tracks, query]);

  const notify = (message, tone = "success") => {
    if (typeof onNotify === "function") {
      onNotify(message, tone);
    }
  };

  const handleDownloadFromUrl = async (event) => {
    event.preventDefault();
    const trimmedUrl = songUrl.trim();
    if (!trimmedUrl) {
      setFormError(copy("Please paste a song link first.", "សូមបិទភ្ជាប់តំណភ្ជាប់បទចម្រៀងជាមុនសិន។"));
      return;
    }
    setDownloading(true);
    setFormError("");
    try {
      const created = await adminManagementService.importMusicByUrl({
        url: trimmedUrl,
        title: title.trim() || undefined,
        artist: artist.trim() || undefined,
      });
      if (created) {
        setData((current) => [created, ...(Array.isArray(current) ? current : [])]);
      } else {
        await reload();
      }
      setSongUrl("");
      setTitle("");
      setArtist("");
      notify(
        copy(
          `Downloaded "${created?.title || "song"}" — now live for Admin & all Users.`,
          `ទាញយកបទ "${created?.title || "ថ្មី"}" រួចរាល់ — បង្ហាញស្វ័យប្រវត្តិសម្រាប់ Admin និងអ្នកប្រើប្រាស់ទាំងអស់។`
        )
      );
    } catch (err) {
      const msg =
        err?.message ||
        copy(
          "Could not download song from this link. Check the URL or try an MP3 link.",
          "មិនអាចទាញយកបទចម្រៀងពីតំណភ្ជាប់នេះបានទេ។ សូមពិនិត្យតំណភ្ជាប់ ឬប្រើ link MP3។"
        );
      setFormError(msg);
      notify(msg, "error");
    } finally {
      setDownloading(false);
    }
  };

  const handleUploadFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      const created = await adminManagementService.uploadMusicTrack(file, {
        title: title.trim() || undefined,
        artist: artist.trim() || undefined,
      });
      if (created) {
        setData((current) => [created, ...(Array.isArray(current) ? current : [])]);
      } else {
        await reload();
      }
      setTitle("");
      setArtist("");
      notify(
        copy(
          `Uploaded "${created?.title || file.name}" — now live for Admin & all Users.`,
          `បានបញ្ចូលបទ "${created?.title || file.name}" — បង្ហាញស្វ័យប្រវត្តិសម្រាប់ Admin និងអ្នកប្រើប្រាស់ទាំងអស់។`
        )
      );
    } catch (err) {
      const msg = err?.message || copy("Could not upload audio file.", "មិនអាចបញ្ចូលឯកសារសំឡេងបានទេ។");
      setFormError(msg);
      notify(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminManagementService.deleteMusicTrack(deleteTarget.id);
      setData((current) => (Array.isArray(current) ? current.filter((item) => item.id !== deleteTarget.id) : []));
      notify(
        copy(
          `Deleted "${deleteTarget.title}" — removed from Admin, all Users, and storage.`,
          `បានលុបបទ "${deleteTarget.title}" ចេញពី Admin អ្នកប្រើប្រាស់ទាំងអស់ និងឯកសារសំឡេងរួចរាល់។`
        )
      );
      setDeleteTarget(null);
    } catch (err) {
      notify(err?.message || copy("Could not delete song.", "មិនអាចលុបបទចម្រៀងនេះបានទេ។"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const busy = downloading || uploading;

  return (
    <div className="space-y-5">
      {/* Paste Link & Auto-Download Card */}
      <section className="card space-y-4" aria-label={copy("Download song from link", "ទាញយកបទចម្រៀងពីតំណភ្ជាប់")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[var(--ka-text)] flex items-center gap-2">
              <Download size={17} aria-hidden="true" />
              <span>{copy("Download Song from Link", "ទាញយកបទចម្រៀងពីតំណភ្ជាប់")}</span>
            </h2>
            <p className="text-xs text-[var(--ka-text-muted)]">
              {copy(
                "Paste a YouTube or direct MP3/WAV/OGG link. Downloaded songs appear automatically for Admin Studio and all Users.",
                "គ្រាន់តែបិទភ្ជាប់ link YouTube ឬ link MP3/WAV/OGG ហើយចុចទាញយក។ បទចម្រៀងនឹងបង្ហាញស្វ័យប្រវត្តិសម្រាប់ Admin និងអ្នកប្រើប្រាស់ទាំងអស់។"
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
              className="hidden"
              aria-label={copy("Upload audio file", "បញ្ចូលឯកសារសំឡេង")}
              onChange={handleUploadFile}
            />
            <ActionButton
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Upload size={14} aria-hidden="true" />}
              <span>{uploading ? copy("Uploading…", "កំពុងបញ្ចូល…") : copy("Upload MP3", "បញ្ចូល MP3")}</span>
            </ActionButton>
          </div>
        </div>

        <form onSubmit={handleDownloadFromUrl} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Link2
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ka-text-muted)]"
              />
              <input
                type="url"
                aria-label={copy("Song link URL", "តំណភ្ជាប់បទចម្រៀង")}
                className="text-input w-full pl-9"
                placeholder={copy(
                  "https://www.youtube.com/watch?v=... or https://.../song.mp3",
                  "បិទភ្ជាប់តំណភ្ជាប់ YouTube ឬ link .mp3 នៅទីនេះ..."
                )}
                value={songUrl}
                onChange={(e) => {
                  setSongUrl(e.target.value);
                  if (formError) setFormError("");
                }}
                disabled={busy}
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary shrink-0 inline-flex items-center justify-center gap-2"
              disabled={busy || !songUrl.trim()}
            >
              {downloading ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <Download size={15} aria-hidden="true" />
              )}
              <span>
                {downloading
                  ? copy("Downloading…", "កំពុងទាញយក…")
                  : copy("Download & Add", "ទាញយក និងបន្ថែម")}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              aria-label={copy("Custom title (optional)", "ឈ្មោះបទ (មិនបាច់បំពេញក៏បាន)")}
              className="text-input w-full text-xs"
              maxLength={200}
              placeholder={copy("Title (optional — auto-detected from link)", "ឈ្មោះបទ (មិនបាច់បំពេញ — ទាញស្វ័យប្រវត្តិពី link)")}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={busy}
            />
            <input
              type="text"
              aria-label={copy("Artist (optional)", "អ្នកច្រៀង (មិនបាច់បំពេញក៏បាន)")}
              className="text-input w-full text-xs"
              maxLength={200}
              placeholder={copy("Artist (optional — auto-detected from link)", "ឈ្មោះអ្នកច្រៀង (មិនបាច់បំពេញ — ទាញស្វ័យប្រវត្តិ)")}
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              disabled={busy}
            />
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--ka-radius-sm)] border border-[var(--ui-theme-danger)] bg-[var(--ka-surface-2)] px-3 py-2 text-xs text-[var(--ui-theme-danger)]"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
        </form>
      </section>

      {/* Active Songs List Card */}
      <section className="card space-y-4" aria-label={copy("Music library tracks", "បញ្ជីបទចម្រៀង")}>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Music size={17} aria-hidden="true" className="text-[var(--ka-text-muted)]" />
            <h2 className="text-sm font-bold text-[var(--ka-text)]">
              {copy("All Active Songs", "បទចម្រៀងទាំងអស់ក្នុងប្រព័ន្ធ")}
            </h2>
            <span className="rounded-full border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--ka-text)]">
              {tracks.length}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
            <div className="flex-1">
              <SearchInput
                value={query}
                onChange={(val) => setQuery(typeof val === "string" ? val : "")}
                onClear={() => setQuery("")}
                placeholder={copy("Search songs or artists...", "ស្វែងរកបទចម្រៀង ឬអ្នកច្រៀង...")}
              />
            </div>
            <ActionButton variant="ghost" size="sm" onClick={reload} title={copy("Refresh songs", "ផ្ទុកបទឡើងវិញ")}>
              <RefreshCw size={14} aria-hidden="true" />
            </ActionButton>
          </div>
        </div>

        {loading && !data && <Loading label={copy("Loading music library…", "កំពុងផ្ទុកបញ្ជីបទចម្រៀង…")} />}
        {error && !data && <ErrorState message={error.message || copy("Failed to load music tracks", "មិនអាចផ្ទុកបទចម្រៀងបានទេ")} onRetry={reload} />}

        {!loading && !error && filteredTracks.length === 0 && (
          <Empty
            title={copy("No songs found", "មិនមានបទចម្រៀងទេ")}
            description={copy(
              "Paste a song link above to download and publish it to Admin and all Users.",
              "បិទភ្ជាប់តំណភ្ជាប់បទចម្រៀងខាងលើ ដើម្បីទាញយក និងបង្ហាញដល់អ្នកប្រើប្រាស់ទាំងអស់។"
            )}
          />
        )}

        {filteredTracks.length > 0 && (
          <div className="divide-y divide-[var(--ka-border-default)] rounded-[var(--ka-radius-md)] border border-[var(--ka-border-default)] bg-[var(--ka-surface-1)]">
            {filteredTracks.map((track) => {
              const audioSrc = creativeMediaUrl(track.fileUrl);
              const sizeLabel = formatFileSize(track.fileSize);
              const providerLabel =
                track.sourceUrl
                  ? copy("Link", "ពីតំណភ្ជាប់")
                  : track.storageProvider === "static"
                    ? copy("Built-in", "បទគំរូ")
                    : copy("Uploaded", "បានបញ្ចូល");
              return (
                <article
                  key={track.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-semibold text-[var(--ka-text)] break-words">
                        {track.title}
                      </strong>
                      <span className="rounded-full border border-[var(--ka-border-default)] bg-[var(--ka-surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ka-text-muted)]">
                        {providerLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ka-text-muted)]">
                      {track.artist && <span>{track.artist}</span>}
                      {track.duration && <span className="tabular-nums">{track.duration}</span>}
                      {sizeLabel && <span className="tabular-nums">{sizeLabel}</span>}
                      {track.sourceUrl && (
                        <a
                          href={track.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--ui-theme-link)] hover:underline"
                        >
                          <ExternalLink size={11} aria-hidden="true" />
                          <span>{copy("Source", "ប្រភពដើម")}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 lg:w-[360px] justify-end">
                    <audio
                      controls
                      preload="none"
                      src={audioSrc}
                      aria-label={`${copy("Preview", "ស្តាប់")} ${track.title}`}
                      className="h-9 flex-1 min-w-[200px]"
                    />
                    <button
                      type="button"
                      className="btn btn-danger btn-sm shrink-0 inline-flex items-center gap-1.5"
                      onClick={() => setDeleteTarget(track)}
                      aria-label={`${copy("Delete", "លុប")} ${track.title}`}
                      title={copy("Delete song permanently", "លុបបទចម្រៀងជាអចិន្ត្រៃយ៍")}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>{copy("Delete", "លុប")}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        busy={deleting}
        title={copy("Delete this song permanently?", "លុបបទចម្រៀងនេះជាអចិន្ត្រៃយ៍?")}
        description={
          deleteTarget
            ? copy(
                `Remove "${deleteTarget.title}" from Admin and all Users? Its stored audio file and database record will be permanently deleted.`,
                `លុបបទ "${deleteTarget.title}" ចេញពី Admin និងអ្នកប្រើប្រាស់ទាំងអស់? ឯកសារសំឡេង និងទិន្នន័យក្នុងប្រព័ន្ធនឹងត្រូវលុបចោលទាំងស្រុង។`
              )
            : ""
        }
        confirmLabel={copy("Delete Song", "យល់ព្រមលុបបទ")}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
