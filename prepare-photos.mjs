// Redresse et réduit les photos déposées dans occasions/ et produits/ (photos d'iPad de plusieurs Mo -> JPEG 1200 px).
// Lancé par GitHub (.github/workflows/sync.yml) après chaque dépôt de photos ; nécessite sharp.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MAX = 1200;
const PHOTO = /\.(jpe?g|png|webp|avif|heic|heif)$/i;
let changed = 0;

for (const root of ['occasions', 'produits'].filter((r) => fs.existsSync(r)))
for (const dir of fs.readdirSync(root, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  for (const name of fs.readdirSync(path.join(root, dir.name))) {
    if (!PHOTO.test(name)) continue;
    const file = path.join(root, dir.name, name);
    try {
      const img = sharp(fs.readFileSync(file)).rotate(); // applique l'orientation EXIF
      const meta = await img.metadata();
      const isJpg = /\.jpe?g$/i.test(name);
      // Déjà au bon format ? On n'y touche pas (sinon chaque passage recompresserait)
      if (isJpg && Math.max(meta.width, meta.height) <= MAX && (!meta.orientation || meta.orientation === 1)) continue;
      const out = file.replace(/\.[^.]+$/, '.jpg');
      const buf = await img
        .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();
      if (out !== file) fs.unlinkSync(file);
      fs.writeFileSync(out, buf);
      changed++;
      console.log(`[photos] ${file} -> ${out} (${Math.round(buf.length / 1024)} Ko)`);
    } catch (e) {
      console.warn(`[photos] ${file} ignorée : ${e.message}`);
    }
  }
}
console.log(`[photos] ${changed} photo(s) préparée(s)`);
