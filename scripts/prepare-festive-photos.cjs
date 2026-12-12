/* eslint-disable @typescript-eslint/no-require-imports */
// node scripts/prepare-festive-photos.cjs <folder containing the approved PNGs>
// Originals are intentionally outside the web root. Always encode the whole frame.
const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");
const sharp = require("sharp");

const sources = [
  ["panorama", "Shah-Jauns-Lenkis-01-Panorama-3x1.png", "30757ec4716527ff2a1cd40e0a2c87903ff6a61485b25749e46cd9c5ca0f955e"],
  ["window-sofa", "Shah-3x1-01-Logs-un-divans-4094.png", "dab4ce8468a211b89812b04e026e8c57100ab47c98c064401732a95e11ad8f83"],
  ["dining-lights", "Shah-3x1-02-Zale-un-gaismekli-4097.png", "615135693aa26acb84279951a1e95fdbc56c30e22dade09cab1ab26cc0a468ce"],
  ["bar-entrance", "Shah-3x1-05-Bars-un-ieeja-4101.png", "6de48d546cc416c221b045fe9e1d2b3ac59f32c09e3dfd168c69536c5ffcb6fa"],
  ["festive-entrance", "Shah-3x1-06-Svetku-ieeja-4103.png", "4e3c0cc1514e52ac2e0a384e17f2919031d6ebdc78734afd0225437a73e7df59"],
  ["fireplace", "Shah-3x1-07-Zale-un-kamins-4104.png", "e80a429ab49b2c8cd0ce4ff67741b8fc2fdcb6329eb6add462ee23c8950795b8"],
  ["blue-sofas", "Shah-3x1-10-Egle-un-zilie-divani-4108.png", "f9555bcd736c4fd715f1231463274546c35da04f22ce06d927b10157160f4e79"],
  ["window-tables", "Shah-3x1-03-Sedvietas-pie-logiem-4098.png", "cd2ef671388e609d075b04ceebe60726b3cc87d0417e4e9df00ebb30054665b6"],
  ["green-sofa", "Shah-3x1-04-Zalais-divans-un-egle-4099.png", "3f124eb0dcb7bdbfeca1cf2cc45f7a01efc76585a9a05f298fb68b9b1dcec60a"],
  ["sofas-bar", "Shah-3x1-08-Divani-un-bars-4105.png", "87934cc8dfcc63eec1b08c1504fea254379de2ca7bf0dcb2c7113785c17958b1"],
  ["thali", "Shah-Thali-02-Dabiska-gaisma-4110.png", "8ee5e312819ea8c80d651f5dd1752a1e570e47ca3c5a04e9b6113503a6ee4b9e"],
];

async function main() {
  const folder = process.argv[2];
  if (!folder) throw new Error("Pass the folder containing the approved PNGs.");
  const destination = path.resolve(__dirname, "../public/brand/christmas-2026-v2");
  const originals = [];
  // Reject substitutions and incomplete sets before writing any public files.
  for (const [slug, file, hash] of sources) {
    const buffer = await fs.readFile(path.resolve(folder, file));
    if (createHash("sha256").update(buffer).digest("hex") !== hash) throw new Error("Unexpected source: " + file);
    originals.push({ slug, buffer });
  }
  await fs.mkdir(destination, { recursive: true });
  for (const { slug, buffer } of originals) {
    const dish = slug === "thali";
    const thumbnail = !["panorama", "window-sofa", "dining-lights", "festive-entrance"].includes(slug);
    const widths = dish ? [240, 420, 720, 1080, 1448] : [480, 828, 1200, 1620, 2172];
    if (thumbnail && !dish) widths.unshift(240, 360);
    for (const width of widths) {
      const base = path.join(destination, slug + "-" + width);
      const image = sharp(buffer).resize({ width, withoutEnlargement: true });
      const outputs = [
        image.clone().avif({ quality: width <= 360 ? 52 : 57, effort: 5 }).toFile(base + ".avif"),
        image.clone().webp({ quality: 84, effort: 5 }).toFile(base + ".webp"),
      ];
      if (dish ? [420, 1080].includes(width) : [360, 480, 828, 1200].includes(width)) {
        outputs.push(image.clone().jpeg({ quality: 85, mozjpeg: true }).toFile(base + ".jpg"));
      }
      const sizes = (await Promise.all(outputs)).map(result => Math.round(result.size / 1024));
      console.log(slug, width, sizes.join(" / "), "KiB");
    }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
