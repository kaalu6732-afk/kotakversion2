import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = 'android/app/src/main/res';
const source = 'static/assets/icon-512.png';
if (!fs.existsSync(source)) throw new Error(`Missing launcher artwork: ${source}`);

// Remove all default Capacitor / Android robot launcher resources (including drawable-v24/*.xml)
// so no vector XML drawable can override our PNG foreground.
function removeExistingLauncherFiles(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      removeExistingLauncherFiles(full);
    } else if (/^ic_launcher/.test(entry.name)) {
      fs.unlinkSync(full);
      console.log(`Removed default launcher resource: ${full}`);
    }
  }
}
removeExistingLauncherFiles(root);

const metadata = await sharp(source).metadata();
if (!metadata.width || !metadata.height) throw new Error('Invalid launcher artwork');
const side = Math.max(metadata.width, metadata.height);
const bg = { r: 240, g: 12, b: 56, alpha: 1 }; // #F00C38
const square = await sharp(source).extend({
  top: Math.floor((side - metadata.height) / 2),
  bottom: Math.ceil((side - metadata.height) / 2),
  left: Math.floor((side - metadata.width) / 2),
  right: Math.ceil((side - metadata.width) / 2),
  background: bg
}).png().toBuffer();

const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, size] of Object.entries(sizes)) {
  const dir = path.join(root, `mipmap-${density}`);
  fs.mkdirSync(dir, { recursive: true });
  const png = await sharp(square).resize(size, size, { fit: 'fill' }).png().toBuffer();
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), png);
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), png);
}

// Adaptive foreground fits inside Android's 72dp safe zone (350/512) with matching #F00C38 background.
const drawable = path.join(root, 'drawable-nodpi');
fs.mkdirSync(drawable, { recursive: true });
const foreground = await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
}).composite([{
  input: await sharp(square).resize(350, 350, { fit: 'fill' }).png().toBuffer(),
  gravity: 'centre'
}]).png().toBuffer();
fs.writeFileSync(path.join(drawable, 'ic_launcher_foreground.png'), foreground);

const adaptiveDir = path.join(root, 'mipmap-anydpi-v26');
fs.mkdirSync(adaptiveDir, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>
`;
fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher.xml'), adaptive);
fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptive);

const valuesDir = path.join(root, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#F00C38</color></resources>
`);

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('<manifest')) throw new Error('AndroidManifest.xml not found or invalid');
manifest = manifest.replace(/android:icon="[^"]*"/, 'android:icon="@mipmap/ic_launcher"');
if (/android:roundIcon="[^"]*"/.test(manifest)) {
  manifest = manifest.replace(/android:roundIcon="[^"]*"/, 'android:roundIcon="@mipmap/ic_launcher_round"');
} else {
  manifest = manifest.replace(/(<application\b)/, '$1 android:roundIcon="@mipmap/ic_launcher_round"');
}
fs.writeFileSync(manifestPath, manifest);
console.log('Generated clean Kotak811 PNG launcher icons with default Android robot XMLs removed.');
