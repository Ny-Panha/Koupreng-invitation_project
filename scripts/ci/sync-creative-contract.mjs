import { readFile, writeFile } from "node:fs/promises";

const source = new URL("../../apps/backend/src/main/resources/creative/contract-v1.json", import.meta.url);
const adapter = new URL("../../apps/frontend-user/src/features/templates/creative/contract-v1.json", import.meta.url);
const contents = (await readFile(source, "utf8")).replaceAll("\r\n", "\n");
if (process.argv.includes("--check")) {
  const current = (await readFile(adapter, "utf8")).replaceAll("\r\n", "\n");
  if (contents !== current) throw Error("Creative Studio contract is out of sync");
  const { assets } = JSON.parse(contents);
  const seen = new Set();
  for (const asset of assets) {
    if (!/^\/creative-assets\/[a-z0-9-]+\.webp$/.test(asset.url) || seen.has(asset.url)
        || !asset.author || !asset.license || !asset.source || !asset.width || !asset.height) throw Error(`Invalid Creative Studio asset: ${asset.url}`);
    if (asset.collection !== undefined && (
      ![asset.collection, asset.collectionKm, asset.alt, asset.altKm, asset.licenseUrl].every(value => typeof value === "string" && value.trim())
      || asset.commercialUse !== true || asset.redistribution !== true || typeof asset.alpha !== "boolean"
    )) throw Error(`Incomplete provenance or accessibility metadata: ${asset.url}`);
    seen.add(asset.url);
    const image = await readFile(new URL(`../../apps/frontend-user/public${asset.url}`, import.meta.url));
    if (image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP" || image.length !== asset.bytes) {
      throw Error(`Creative Studio asset does not match the manifest: ${asset.url}`);
    }
  }
} else {
  await writeFile(adapter, contents);
}
