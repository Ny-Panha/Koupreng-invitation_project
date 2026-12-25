import { useRef, useState } from "react";
import { Archive, Copy, FileAudio, FileVideo, Grid2X2, Image, List, Search, Star, Upload } from "lucide-react";
import { USER_APP_URL } from "../../../shared/config/runtime";
import { ActionButton, AdminModal, ConfirmDialog } from "../../../shared/ui";
import { botanicalPresets } from "./botanicalHeritage";
import { creativeMediaUrl as mediaUrl } from "./creativeEditor";
import { pinkPalacePresets } from "./pinkPalace";
import { studioApi } from "./creativeApi";

const EMPTY_METADATA = { name: "", collection: "", tags: "", source: "", author: "", license: "", attribution: "", commercialUse: false, redistribution: false };
const FAVORITES_KEY = "koupreng.creative.assetFavorites";

function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored.filter(value => typeof value === "string") : []);
  } catch { return new Set(); }
}

function AssetVisual({ asset, preview = false }) {
  if (asset.kind === "image") return <img src={mediaUrl(asset.url)} alt={preview ? asset.alt || asset.name : ""}
    loading={preview ? "eager" : "lazy"} decoding="async" />;
  if (asset.kind === "video") return preview ? <video src={mediaUrl(asset.url)} controls preload="metadata" /> : <FileVideo size={21} aria-hidden="true" />;
  return preview ? <audio src={mediaUrl(asset.url)} controls preload="metadata" /> : <FileAudio size={21} aria-hidden="true" />;
}

function Credits({ asset, copy }) {
  return <dl className="cs-asset-credits">
    <dt>{copy("Author", "អ្នកបង្កើត")}</dt><dd>{asset.author}</dd>
    <dt>{copy("Source", "ប្រភព")}</dt>
    <dd>{/^https:\/\//.test(asset.source) ? <a href={asset.source} target="_blank" rel="noreferrer">{copy("Original source", "ប្រភពដើម")}</a> : asset.source}</dd>
    <dt>{copy("License", "អាជ្ញាបណ្ណ")}</dt>
    <dd>{asset.licenseUrl ? <a href={asset.licenseUrl} target="_blank" rel="noreferrer">{asset.license}</a> : asset.license}</dd>
    {(asset.width || asset.size || asset.bytes) && <><dt>{copy("File", "ឯកសារ")}</dt><dd>{asset.width ? `${asset.width} × ${asset.height} px · ` : ""}{asset.duration ? `${asset.duration} · ` : ""}{Math.ceil((asset.bytes || asset.size) / 1024)} KB</dd></>}
    {(asset.builtIn || asset.commercialUse) && <><dt>{copy("Use", "ការប្រើប្រាស់")}</dt><dd>{copy("Commercial use and redistribution allowed", "អនុញ្ញាតការប្រើពាណិជ្ជកម្ម និងចែកចាយឡើងវិញ")}</dd></>}
  </dl>;
}

function AssetPreview({ asset, copy, close, insert }) {
  return (
    <AdminModal
      open
      onClose={close}
      title={asset.name}
      icon={asset.kind === "video" ? FileVideo : asset.kind === "audio" ? FileAudio : Image}
      size="standard"
      footer={
        <>
          <ActionButton variant="ghost" onClick={close}>
            {copy("Close", "បិទ")}
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={() => {
              if (insert(asset)) close();
            }}
          >
            {copy("Insert into template", "បញ្ចូលក្នុងគំរូ")}
          </ActionButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="cs-asset-preview-art">
          <AssetVisual asset={asset} preview />
        </div>
        <Credits asset={asset} copy={copy} />
      </div>
    </AdminModal>
  );
}

function AssetMetadata({ asset, copy, refresh, fail }) {
  const [name, setName] = useState(asset.name);
  const [collection, setCollection] = useState(asset.collection || "");
  const [tags, setTags] = useState(asset.tags || "");
  return <form className="cs-property-fields" onSubmit={async event => {
    event.preventDefault();
    try { await studioApi.updateAsset(asset.id, { name, collection, tags, favorite: asset.favorite }); await refresh(); }
    catch (error) { fail(error); }
  }}>
    <label>{copy("Name", "ឈ្មោះ")}<input maxLength={180} required value={name} onChange={event => setName(event.target.value)} /></label>
    <label>{copy("Collection", "បណ្តុំ")}<input maxLength={80} value={collection} onChange={event => setCollection(event.target.value)} /></label>
    <label>{copy("Tags", "ស្លាក")}<input maxLength={255} value={tags} onChange={event => setTags(event.target.value)} /></label>
    <p className="cs-muted">{asset.author} · {asset.license} · {asset.source} {asset.attribution}</p>
    <button type="submit">{copy("Save metadata", "រក្សាទុកព័ត៌មាន")}</button>
  </form>;
}

export function CreativeAssets({ assets, refresh, insert, copy }) {
  const [file, setFile] = useState(null);
  const [metadata, setMetadata] = useState(EMPTY_METADATA);
  const [progress, setProgress] = useState(null);
  const [issue, setIssue] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [collection, setCollection] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [bundledFavorites, setBundledFavorites] = useState(readFavorites);
  const [layout, setLayout] = useState("grid");
  const [preview, setPreview] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const pending = useRef(false);
  const labels = { image: copy("Image", "រូបភាព"), video: copy("Video", "វីដេអូ"), audio: copy("Audio", "សំឡេង") };
  const picked = next => {
    if (!next || pending.current) return;
    setIssue("");
    setFile(next);
    setMetadata({ ...EMPTY_METADATA, name: next.name.replace(/\.[^.]+$/, "").slice(0, 180) });
  };
  const fail = error => setIssue(copy(error.message || "Asset operation failed.", "ការគ្រប់គ្រងឯកសារបរាជ័យ។ សូមសាកម្តងទៀត។"));
  const upload = async event => {
    event.preventDefault();
    if (pending.current || !file) return;
    pending.current = true;
    setIssue("");
    setProgress(0);
    try {
      await studioApi.upload(file, metadata, event => setProgress(event.total ? Math.round(100 * event.loaded / event.total) : 0));
      await refresh();
      setFile(null);
      setFeedback(copy("Asset uploaded.", "បានបញ្ចូលឯកសារ។"));
    } catch (error) { fail(error); }
    finally { pending.current = false; setProgress(null); }
  };
  const collections = [...new Set(assets.map(asset => asset.collection).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const activeCollection = collections.includes(collection) ? collection : "";
  const isFavorite = asset => asset.builtIn ? bundledFavorites.has(asset.id) : asset.favorite;
  const rows = assets.filter(asset => (!kind || asset.kind === kind) && (!favorites || isFavorite(asset))
    && (!activeCollection || asset.collection === activeCollection)
    && `${asset.name} ${asset.collection || ""} ${asset.tags || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const change = (key, value) => setMetadata(state => ({ ...state, [key]: value }));
  const toggleFavorite = async asset => {
    if (asset.builtIn) {
      const next = new Set(bundledFavorites);
      if (next.has(asset.id)) next.delete(asset.id);
      else next.add(asset.id);
      setBundledFavorites(next);
      try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next])); } catch { /* Current session still works. */ }
      return;
    }
    try {
      await studioApi.updateAsset(asset.id, { name: asset.name, collection: asset.collection, tags: asset.tags, favorite: !asset.favorite });
      await refresh();
    } catch (error) { fail(error); }
  };
  const addAsset = asset => {
    if (!insert(asset)) return false;
    setFeedback(`${copy("Inserted", "បានបញ្ចូល")} ${asset.name}`);
    return true;
  };
  return <>
    <label className="cs-upload" onDragOver={event => event.preventDefault()} onDrop={event => {
      event.preventDefault();
      picked(event.dataTransfer.files[0]);
    }}><Upload size={18} aria-hidden="true" />{copy("Upload or drop a file", "បញ្ចូល ឬទម្លាក់ឯកសារ")}
      <input type="file" accept=".jpg,.jpeg,.png,.webp,.mp4,.webm,.mp3,.wav,.ogg" onChange={event => { picked(event.target.files[0]); event.target.value = ""; }} />
    </label>
    {file && <form onSubmit={upload} className="cs-property-fields cs-upload-form">
      <strong>{file.name}</strong>
      {[["name", "Name", "ឈ្មោះ", 180, true], ["collection", "Collection", "បណ្តុំ", 80], ["tags", "Tags", "ស្លាក", 255],
        ["source", "Source", "ប្រភព", 500, true], ["author", "Author", "អ្នកបង្កើត", 180, true],
        ["license", "License", "អាជ្ញាបណ្ណ", 180, true], ["attribution", "Credit", "ការទទួលស្គាល់", 500]].map(([key, en, km, max, required]) =>
        <label key={key}>{copy(en, km)}<input value={metadata[key]} maxLength={max} required={required}
          onChange={event => change(key, event.target.value)} /></label>)}
      <label className="cs-check"><input type="checkbox" required checked={metadata.commercialUse} onChange={event => change("commercialUse", event.target.checked)} />
        {copy("Commercial use allowed", "អនុញ្ញាតឱ្យប្រើប្រាស់ពាណិជ្ជកម្ម")}</label>
      <label className="cs-check"><input type="checkbox" required checked={metadata.redistribution} onChange={event => change("redistribution", event.target.checked)} />
        {copy("Redistribution allowed", "អនុញ្ញាតឱ្យចែកចាយឡើងវិញ")}</label>
      {progress !== null && <progress value={progress} max={100} aria-label={copy("Upload progress", "វឌ្ឍនភាពបញ្ចូល")} />}
      <div className="cs-mini-actions"><button type="submit" disabled={progress !== null}>{copy("Upload", "បញ្ចូល")}</button>
        <button type="button" disabled={progress !== null} onClick={() => setFile(null)}>{copy("Cancel", "បោះបង់")}</button></div>
    </form>}
    {issue && <p className="cs-error" role="alert">{issue}</p>}
    <label className="cs-search"><Search size={15} aria-hidden="true" /><input aria-label={copy("Search assets", "ស្វែងរកឯកសារ")}
      placeholder={copy("Search assets", "ស្វែងរកឯកសារ")} value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="cs-asset-filters"><label>{copy("Type", "ប្រភេទ")}<select value={kind} onChange={event => setKind(event.target.value)}>
      <option value="">{copy("All media", "មេឌាទាំងអស់")}</option>{Object.entries(labels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
    </select></label>
    <label>{copy("Collections", "បណ្តុំឯកសារ")}<select value={activeCollection} onChange={event => setCollection(event.target.value)}>
      <option value="">{copy("All collections", "បណ្តុំទាំងអស់")}</option>
      {collections.map(name => <option key={name} value={name}>{name}</option>)}
    </select></label></div>
    <div className="cs-asset-controls"><label className="cs-check"><input type="checkbox" checked={favorites} onChange={event => setFavorites(event.target.checked)} />
      {copy("Favorites only", "តែឯកសារពេញចិត្ត")}</label>
      <div className="cs-library-view" role="group" aria-label={copy("Asset layout", "ប្លង់ឯកសារ")}>
        <button type="button" aria-label={copy("Grid view", "មើលជាក្រឡា")} title={copy("Grid view", "មើលជាក្រឡា")} aria-pressed={layout === "grid"}
          onClick={() => setLayout("grid")}><Grid2X2 size={15} aria-hidden="true" /></button>
        <button type="button" aria-label={copy("List view", "មើលជាបញ្ជី")} title={copy("List view", "មើលជាបញ្ជី")} aria-pressed={layout === "list"}
          onClick={() => setLayout("list")}><List size={15} aria-hidden="true" /></button>
      </div>
    </div>
    <p className="cs-library-count" role="status">{feedback || `${rows.length} ${copy(rows.length === 1 ? "asset" : "assets", "ឯកសារ")}`}</p>
    {!rows.length && <p className="cs-muted">{copy("No matching assets.", "រកមិនឃើញឯកសារ។")}</p>}
    <div className="cs-asset-results" data-view={layout}>{rows.map(asset => <article className="cs-asset-row" key={asset.id}>
      <button className="cs-asset-thumb" type="button" aria-label={`${copy("Preview", "មើលគំរូ")} ${asset.name}`} onClick={() => setPreview(asset)}><AssetVisual asset={asset} /></button>
      <div className="cs-asset-caption"><strong>{asset.name}</strong><small>{asset.duration ? `${asset.collection || labels[asset.kind]} · ${asset.duration}` : (asset.collection || labels[asset.kind])}</small></div>
      <div className="cs-card-actions"><button type="button" onClick={() => addAsset(asset)}>{copy("Insert", "បញ្ចូល")}</button>
        <button type="button" aria-label={copy("Favorite asset", "ចូលចិត្តឯកសារ")} title={copy("Favorite asset", "ចូលចិត្តឯកសារ")} aria-pressed={Boolean(isFavorite(asset))}
          onClick={() => toggleFavorite(asset)}><Star size={14} aria-hidden="true" /></button></div>
      {!asset.builtIn && <details><summary>{copy("Details", "ព័ត៌មានលម្អិត")}</summary><AssetMetadata key={asset.name} asset={asset} copy={copy} refresh={refresh} fail={fail} />
          <button type="button" className="cs-link" onClick={() => setArchiveTarget(asset)}><Archive size={15} />{copy("Archive", "ទុកក្នុងបណ្ណសារ")}</button>
        </details>}
    </article>)}</div>
    {preview && <AssetPreview asset={preview} copy={copy} close={() => setPreview(null)} insert={addAsset} />}
    <ConfirmDialog
      open={Boolean(archiveTarget)}
      danger
      busy={archiving}
      title={copy("Archive this asset?", "ទុកឯកសារនេះក្នុងបណ្ណសារ?")}
      description={copy("Published templates will retain existing references to this asset.", "គំរូដែលបានផ្សាយនឹងរក្សាទុកការប្រើប្រាស់ឯកសារនេះដដែល។")}
      confirmLabel={copy("Archive asset", "ទុកក្នុងបណ្ណសារ")}
      onClose={() => !archiving && setArchiveTarget(null)}
      onConfirm={async () => {
        if (!archiveTarget) return;
        setArchiving(true);
        try {
          await studioApi.updateAsset(archiveTarget.id, {
            name: archiveTarget.name,
            collection: archiveTarget.collection,
            tags: archiveTarget.tags,
            favorite: archiveTarget.favorite,
            archived: true,
          });
          await refresh();
          setArchiveTarget(null);
        } catch (error) {
          fail(error);
          setArchiveTarget(null);
        } finally {
          setArchiving(false);
        }
      }}
    />
  </>;
}

export function CreativePresets({ presets, selected, refresh, insert, copy, assets, definitions }) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState(definitions.ORNATE_COVER ? "atelier" : "saved");
  const run = async action => {
    setBusy(true);
    setError("");
    try { await action(); await refresh(); }
    catch (failure) { setError(copy(failure.message || "Preset operation failed.", "មិនអាចរក្សាទុកប្លង់បាន។")); }
    finally { setBusy(false); }
  };
  const match = value => value.toLowerCase().includes(query.toLowerCase().trim());
  const rows = presets.filter(item => (!favorites || item.favorite) && match(`${item.name} ${item.category}`));
  const builtIn = (source === "palace" ? pinkPalacePresets : botanicalPresets).filter(preset => match(preset.names.join(" ")));
  return <>
    {selected && <form className="cs-property-fields" onSubmit={event => {
      event.preventDefault();
      void run(async () => {
        await studioApi.savePreset({ name, category: selected.type === "GROUP" ? "Section" : "Component", component: selected });
        setName("");
        setSource("saved");
      });
    }}><label>{copy("Preset name", "ឈ្មោះប្លង់")}<input required value={name} onChange={event => setName(event.target.value)} maxLength={120} /></label>
      <button type="submit" disabled={busy}>{copy("Save selected as preset", "រក្សាទុកធាតុជាប្លង់")}</button>
    </form>}
    {error && <p className="cs-error" role="alert">{error}</p>}
    {(definitions.ORNATE_COVER || definitions.PALACE_STAGE) && <div className="cs-tab-row cs-preset-tabs" role="group" aria-label={copy("Preset source", "ប្រភពប្លង់")}>
      {definitions.ORNATE_COVER && <button type="button" aria-pressed={source === "atelier"} onClick={() => setSource("atelier")}>{copy("Royal Botanical", "រុក្ខជាតិរាជវង្ស")}</button>}
      {definitions.PALACE_STAGE && <button type="button" aria-pressed={source === "palace"} onClick={() => setSource("palace")}>{copy("Pink Palace", "វិមានពណ៌ផ្កាឈូក")}</button>}
      <button type="button" aria-pressed={source === "saved"} onClick={() => setSource("saved")}>{copy("Saved", "បានរក្សាទុក")}</button>
    </div>}
    <label className="cs-search"><Search size={15} aria-hidden="true" /><input aria-label={copy("Search presets", "ស្វែងរកប្លង់")}
      placeholder={copy("Search presets", "ស្វែងរកប្លង់")} value={query} onChange={event => setQuery(event.target.value)} /></label>
    {source !== "saved" ? <>
      {!builtIn.length && <p className="cs-muted" role="status">{copy("No matching presets.", "គ្មានប្លង់ដែលត្រូវគ្នា។")}</p>}
      {builtIn.map(({ component, names, image }) => <article className="cs-preset cs-preset-atelier" key={component.id}>
        <img src={`${USER_APP_URL}${image}`} alt="" loading="lazy" />
        <div className="cs-preset-caption"><strong>{copy(...names)}</strong>
          <button type="button" onClick={() => insert(component)} aria-label={`${copy("Insert", "បញ្ចូល")} ${copy(...names)}`}>{copy("Insert", "បញ្ចូល")}</button>
        </div>
      </article>)}
    </> : <>
    <label className="cs-check"><input type="checkbox" checked={favorites} onChange={event => setFavorites(event.target.checked)} />
      {copy("Favorites only", "តែប្លង់ពេញចិត្ត")}</label>
    {!rows.length && <p className="cs-muted">{copy("No saved presets. Select a layer to save one.", "គ្មានប្លង់។ ជ្រើសស្រទាប់មួយដើម្បីរក្សាទុក។")}</p>}
    {rows.map(preset => {
      const component = JSON.parse(preset.componentJson);
      const asset = assets.find(item => item.kind === "image" && item.builtIn && item.url === component.props?.asset);
      const name = definitions[component.type]?.label;
      return <article className="cs-preset" key={preset.id}>
        <div className="cs-preset-mini" aria-hidden="true">{asset ? <AssetVisual asset={asset} />
          : <><Image size={14} />{name && <span>{copy(name.en, name.km)}</span>}<i /><i /></>}</div>
        <div className="cs-preset-caption"><strong>{preset.name}</strong><small>{preset.category === "Section" ? copy("Section", "ផ្នែក") : copy("Component", "ធាតុ")}</small></div>
        <div className="cs-card-actions"><button type="button" onClick={() => insert(component)}>{copy("Insert", "បញ្ចូល")}</button>
      <button type="button" aria-label={copy("Favorite preset", "ចូលចិត្តប្លង់")} aria-pressed={preset.favorite} disabled={busy}
        onClick={() => run(() => studioApi.updatePreset(preset.id, { favorite: !preset.favorite }))}><Star size={14} /></button>
      <button type="button" aria-label={copy("Duplicate preset", "ចម្លងប្លង់")} disabled={busy}
        onClick={() => run(() => studioApi.savePreset({ name: `${preset.name.slice(0, 110)} ${copy("copy", "ចម្លង")}`,
          category: preset.category, description: preset.description, component }))}><Copy size={14} /></button>
      <button type="button" disabled={busy} aria-label={copy("Archive preset", "ទុកប្លង់ក្នុងបណ្ណសារ")}
        onClick={() => run(() => studioApi.updatePreset(preset.id, { favorite: preset.favorite, archived: true }))}><Archive size={14} /></button></div>
      </article>;
    })}
    </>}
  </>;
}
