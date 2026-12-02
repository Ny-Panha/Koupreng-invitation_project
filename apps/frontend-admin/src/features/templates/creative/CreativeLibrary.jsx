import { useState } from "react";
import { Archive, Copy, FileAudio, FileVideo, Image, Search, Star, Upload } from "lucide-react";
import { USER_APP_URL } from "../../../shared/config/runtime";
import { studioApi } from "./creativeApi";

const EMPTY_METADATA = { name: "", collection: "", tags: "", source: "", author: "", license: "", attribution: "", commercialUse: false, redistribution: false };
const mediaUrl = url => /^\/(uploads|creative-assets)\//.test(url) ? `${USER_APP_URL}${url}` : url;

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
  const labels = { image: copy("Image", "រូបភាព"), video: copy("Video", "វីដេអូ"), audio: copy("Audio", "សំឡេង") };
  const picked = next => {
    if (!next) return;
    setIssue("");
    setFile(next);
    setMetadata({ ...EMPTY_METADATA, name: next.name.replace(/\.[^.]+$/, "").slice(0, 180) });
  };
  const fail = error => setIssue(copy(error.message || "Asset operation failed.", "ការគ្រប់គ្រងឯកសារបរាជ័យ។ សូមសាកម្តងទៀត។"));
  const upload = async event => {
    event.preventDefault();
    setIssue("");
    setProgress(0);
    try {
      await studioApi.upload(file, metadata, event => setProgress(event.total ? Math.round(100 * event.loaded / event.total) : 0));
      await refresh();
      setFile(null);
    } catch (error) { fail(error); }
    finally { setProgress(null); }
  };
  const collections = [...new Set(assets.map(asset => asset.collection).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const activeCollection = collections.includes(collection) ? collection : "";
  const rows = assets.filter(asset => (!kind || asset.kind === kind) && (!favorites || asset.favorite)
    && (!activeCollection || asset.collection === activeCollection)
    && `${asset.name} ${asset.collection || ""} ${asset.tags || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const change = (key, value) => setMetadata(state => ({ ...state, [key]: value }));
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
    <label>{copy("Type", "ប្រភេទ")}<select value={kind} onChange={event => setKind(event.target.value)}>
      <option value="">{copy("All media", "មេឌាទាំងអស់")}</option>{Object.entries(labels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
    </select></label>
    <label>{copy("Collections", "បណ្តុំឯកសារ")}<select value={activeCollection} onChange={event => setCollection(event.target.value)}>
      <option value="">{copy("All collections", "បណ្តុំទាំងអស់")}</option>
      {collections.map(name => <option key={name} value={name}>{name}</option>)}
    </select></label>
    <label className="cs-check"><input type="checkbox" checked={favorites} onChange={event => setFavorites(event.target.checked)} />
      {copy("Favorites only", "តែឯកសារពេញចិត្ត")}</label>
    {!rows.length && <p className="cs-muted">{copy("No matching assets.", "រកមិនឃើញឯកសារ។")}</p>}
    {rows.map(asset => <article className="cs-asset-row" key={asset.id}>
      <div className="cs-asset-thumb">{asset.kind === "image" ? <img src={mediaUrl(asset.url)} alt="" loading="lazy" />
        : asset.kind === "audio" ? <FileAudio size={20} /> : asset.kind === "video" ? <FileVideo size={20} /> : <Image size={20} />}</div>
      <div><strong>{asset.name}</strong><small>{labels[asset.kind]}{asset.collection ? ` · ${asset.collection}` : ""}</small></div>
      <button type="button" onClick={() => insert(asset)}>{copy("Insert", "បញ្ចូល")}</button>
      {asset.builtIn && <details><summary>{copy("Credits", "ប្រភពឯកសារ")}</summary><p className="cs-muted">{asset.author}</p>
        <a href={asset.licenseUrl} target="_blank" rel="noreferrer">{asset.license}</a>
        {/^https:\/\//.test(asset.source) && <p><a href={asset.source} target="_blank" rel="noreferrer">{copy("Original source", "ប្រភពដើម")}</a></p>}
      </details>}
      {!asset.builtIn && <><button type="button" aria-label={copy("Favorite asset", "ចូលចិត្តឯកសារ")} aria-pressed={asset.favorite}
        onClick={async () => { try { await studioApi.updateAsset(asset.id, { name: asset.name, collection: asset.collection, tags: asset.tags, favorite: !asset.favorite }); await refresh(); } catch (error) { fail(error); } }}><Star size={14} /></button>
        <details><summary>{copy("Details", "ព័ត៌មានលម្អិត")}</summary><AssetMetadata key={asset.name} asset={asset} copy={copy} refresh={refresh} fail={fail} />
          <button type="button" className="cs-link" onClick={async () => {
            if (!window.confirm(copy("Archive this asset? Published templates will keep it.", "ទុកឯកសារនេះក្នុងបណ្ណសារ? គំរូដែលបានផ្សាយនឹងរក្សាទុកវា។"))) return;
            try { await studioApi.updateAsset(asset.id, { name: asset.name, collection: asset.collection, tags: asset.tags, archived: true }); await refresh(); }
            catch (error) { fail(error); }
          }}><Archive size={15} />{copy("Archive", "ទុកក្នុងបណ្ណសារ")}</button>
        </details></>}
    </article>)}
  </>;
}

export function CreativePresets({ presets, selected, refresh, insert, copy }) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async action => {
    setBusy(true);
    setError("");
    try { await action(); await refresh(); }
    catch (failure) { setError(copy(failure.message || "Preset operation failed.", "មិនអាចរក្សាទុកប្លង់បាន។")); }
    finally { setBusy(false); }
  };
  const rows = presets.filter(item => (!favorites || item.favorite) && item.name.toLowerCase().includes(query.toLowerCase().trim()));
  return <>
    {selected && <form className="cs-property-fields" onSubmit={event => {
      event.preventDefault();
      void run(async () => { await studioApi.savePreset({ name, category: selected.type === "GROUP" ? "Section" : "Component", component: selected }); setName(""); });
    }}><label>{copy("Preset name", "ឈ្មោះប្លង់")}<input required value={name} onChange={event => setName(event.target.value)} maxLength={120} /></label>
      <button type="submit" disabled={busy}>{copy("Save selected as preset", "រក្សាទុកធាតុជាប្លង់")}</button>
    </form>}
    {error && <p className="cs-error" role="alert">{error}</p>}
    <label className="cs-search"><Search size={15} aria-hidden="true" /><input aria-label={copy("Search presets", "ស្វែងរកប្លង់")}
      placeholder={copy("Search presets", "ស្វែងរកប្លង់")} value={query} onChange={event => setQuery(event.target.value)} /></label>
    <label className="cs-check"><input type="checkbox" checked={favorites} onChange={event => setFavorites(event.target.checked)} />
      {copy("Favorites only", "តែប្លង់ពេញចិត្ត")}</label>
    {!rows.length && <p className="cs-muted">{copy("No saved presets. Select a layer to save one.", "គ្មានប្លង់។ ជ្រើសស្រទាប់មួយដើម្បីរក្សាទុក។")}</p>}
    {rows.map(preset => <article className="cs-preset" key={preset.id}><strong>{preset.name}</strong>
      <button type="button" onClick={() => insert(JSON.parse(preset.componentJson))}>{copy("Insert", "បញ្ចូល")}</button>
      <button type="button" aria-label={copy("Favorite preset", "ចូលចិត្តប្លង់")} aria-pressed={preset.favorite} disabled={busy}
        onClick={() => run(() => studioApi.updatePreset(preset.id, { favorite: !preset.favorite }))}><Star size={14} /></button>
      <button type="button" aria-label={copy("Duplicate preset", "ចម្លងប្លង់")} disabled={busy}
        onClick={() => run(() => studioApi.savePreset({ name: `${preset.name.slice(0, 110)} ${copy("copy", "ចម្លង")}`,
          category: preset.category, description: preset.description, component: JSON.parse(preset.componentJson) }))}><Copy size={14} /></button>
      <button type="button" disabled={busy} aria-label={copy("Archive preset", "ទុកប្លង់ក្នុងបណ្ណសារ")}
        onClick={() => run(() => studioApi.updatePreset(preset.id, { archived: true }))}><Archive size={14} /></button>
    </article>)}
  </>;
}
