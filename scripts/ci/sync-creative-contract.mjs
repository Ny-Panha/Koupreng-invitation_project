import { readFile, writeFile } from "node:fs/promises";

const source = new URL("../../apps/backend/src/main/resources/creative/contract-v1.json", import.meta.url);
const adapter = new URL("../../apps/frontend-user/src/features/templates/creative/contract-v1.json", import.meta.url);
const contents = (await readFile(source, "utf8")).replaceAll("\r\n", "\n");
const { assets, fontCatalog = [] } = JSON.parse(contents);
const fontStacks = {
  "khmer-serif": "'Creative Noto Serif Khmer', 'Kantumruy Pro', Georgia, serif",
  "khmer-display": "'Creative Noto Serif Khmer', 'Kantumruy Pro', Georgia, serif",
  "khmer-body": "'Creative Noto Sans Khmer', 'Kantumruy Pro', sans-serif",
  "english-serif": "'Creative Noto Serif Khmer', Georgia, serif",
  "english-script": "'Creative Noto Serif Khmer', Georgia, serif",
  "english-sans": "'Creative Noto Sans Khmer', system-ui, sans-serif",
};
const selectors = ".creative-invitation, .cs-workspace";
const fontCss = [
  "/* Generated from creative/contract-v1.json by scripts/ci/sync-creative-contract.mjs. */",
  ...fontCatalog.flatMap(font => font.faces?.map(face => [
    "@font-face {",
    `  font-family: 'Creative ${font.label}';`,
    `  src: url('/fonts/creative/${face.file}') format('woff2');`,
    "  font-weight: 400;",
    "  font-display: swap;",
    ...(face.range ? [`  unicode-range: ${face.range};`] : []),
    "}",
  ].join("\n")) || []),
  `${selectors} {`,
  ...fontCatalog.map(font => {
    const family = font.local ? font.label : `Creative ${font.label}`;
    const fallback = fontStacks[font.group].replace(`'${family}', `, "");
    return `  --creative-font-${font.id}: '${family}', ${fallback};`;
  }),
  "}",
  "",
].join("\n");
const fontTargets = [
  ["frontend-admin", "features/templates/creative/creative-fonts.css"],
  ["frontend-user", "features/templates/creative/creative-fonts.css"],
];
if (process.argv.includes("--check")) {
  const current = (await readFile(adapter, "utf8")).replaceAll("\r\n", "\n");
  if (contents !== current) throw Error("Creative Studio contract is out of sync");
  const seen = new Set();
  for (const asset of assets) {
    if (!/^\/(?:creative-assets|templates\/[a-z0-9/-]+)\/[a-z0-9-]+\.webp$/.test(asset.url) || seen.has(asset.url)
        || !asset.author || !asset.license || !asset.source || !asset.width || !asset.height) throw Error(`Invalid Creative Studio asset: ${asset.url}`);
    if (asset.collection !== undefined) {
      const scopedDemo = asset.demoOnly === true;
      if (![asset.collection, asset.collectionKm, asset.alt, asset.altKm].every(value => typeof value === "string" && value.trim())
          || typeof asset.alpha !== "boolean"
          || (scopedDemo ? asset.commercialUse !== false || asset.redistribution !== false
            : !asset.licenseUrl || asset.commercialUse !== true || asset.redistribution !== true)) {
        throw Error(`Incomplete provenance or accessibility metadata: ${asset.url}`);
      }
    }
    seen.add(asset.url);
    const image = await readFile(new URL(`../../apps/frontend-user/public${asset.url}`, import.meta.url));
    if (image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP" || image.length !== asset.bytes) {
      throw Error(`Creative Studio asset does not match the manifest: ${asset.url}`);
    }
  }
  for (const [app, path] of fontTargets) {
    const current = await readFile(new URL(`../../apps/${app}/src/${path}`, import.meta.url), "utf8");
    if (current.replaceAll("\r\n", "\n") !== fontCss) throw Error(`Creative font styles are out of sync in ${app}`);
    for (const font of fontCatalog.filter(font => !font.local)) {
      const base = new URL(`../../apps/${app}/public/fonts/creative/`, import.meta.url);
      if (!(await readFile(new URL(`${font.id}-OFL.txt`, base), "utf8")).includes("SIL OPEN FONT LICENSE")) {
        throw Error(`Missing SIL license text for ${font.id} in ${app}`);
      }
      for (const face of font.faces) {
        const data = await readFile(new URL(face.file, base));
        if (data.toString("ascii", 0, 4) !== "wOF2") throw Error(`Invalid font file: ${face.file}`);
      }
    }
  }
} else {
  await writeFile(adapter, contents);
  for (const [app, path] of fontTargets) await writeFile(new URL(`../../apps/${app}/src/${path}`, import.meta.url), fontCss);
}
