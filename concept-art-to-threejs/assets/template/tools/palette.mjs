// Extract colors from the concept art (PNG or JPEG).
//   node tools/palette.mjs                          whole image, 10 colors
//   node tools/palette.mjs --k 6 --region 0.1,0.4,0.3,0.9   region = x0,y0,x1,y1 in 0..1 (top-left origin)
//   node tools/palette.mjs --grid 4                 dominant color per cell of a 4x4 grid (layout overview)
//   node tools/palette.mjs --image other.jpg --json
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';
import { ROOT, parseArgs, readJSON } from './_load.mjs';

const args = parseArgs();
const imgPath = args.image || (await readJSON('assets.json')).reference;
if (!imgPath) { console.error('no image: pass --image or set "reference" in assets.json'); process.exit(1); }

const buf = await readFile(join(ROOT, imgPath)).catch(() => readFile(imgPath));
const ext = extname(imgPath).toLowerCase();
let img;
if (ext === '.png') img = PNG.sync.read(buf);
else if (ext === '.jpg' || ext === '.jpeg') img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 1024 });
else { console.error(`unsupported format ${ext}: convert to PNG or JPEG first`); process.exit(1); }
const { width: W, height: H, data } = img;

function samples([x0, y0, x1, y1], max = 40000) {
  const px = [], X0 = Math.floor(x0 * W), X1 = Math.ceil(x1 * W), Y0 = Math.floor(y0 * H), Y1 = Math.ceil(y1 * H);
  const step = Math.max(1, Math.floor(Math.sqrt(((X1 - X0) * (Y1 - Y0)) / max)));
  for (let y = Y0; y < Y1; y += step) for (let x = X0; x < X1; x += step) {
    const i = (y * W + x) * 4;
    if (data[i + 3] < 128) continue;
    px.push([data[i], data[i + 1], data[i + 2]]);
  }
  return px;
}
// sRGB -> OKLab so clusters match perceived color
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function oklab([r, g, b]) {
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function kmeans(px, k) {
  if (!px.length) return [];
  const pts = px.map(oklab);
  k = Math.min(k, pts.length);
  // deterministic k-means++ init
  let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cents = [pts[Math.floor(rand() * pts.length)]];
  const dist = new Float64Array(pts.length).fill(Infinity);
  while (cents.length < k) {
    let sum = 0;
    for (let i = 0; i < pts.length; i++) { dist[i] = Math.min(dist[i], d2(pts[i], cents[cents.length - 1])); sum += dist[i]; }
    let t = rand() * sum, j = 0;
    while (j < pts.length - 1 && (t -= dist[j]) > 0) j++;
    cents.push(pts[j]);
  }
  const assign = new Int32Array(pts.length);
  for (let it = 0; it < 20; it++) {
    for (let i = 0; i < pts.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) { const dd = d2(pts[i], cents[c]); if (dd < bd) { bd = dd; best = c; } }
      assign[i] = best;
    }
    const acc = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let i = 0; i < pts.length; i++) { const a = acc[assign[i]]; a[0] += pts[i][0]; a[1] += pts[i][1]; a[2] += pts[i][2]; a[3]++; }
    acc.forEach((a, c) => { if (a[3]) cents[c] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  // report the mean sRGB of each cluster (more faithful than converting the centroid back)
  const rgb = Array.from({ length: k }, () => [0, 0, 0, 0]);
  for (let i = 0; i < px.length; i++) { const a = rgb[assign[i]]; a[0] += px[i][0]; a[1] += px[i][1]; a[2] += px[i][2]; a[3]++; }
  const hex = (v) => Math.round(v).toString(16).padStart(2, '0');
  return rgb.filter((a) => a[3]).map((a) => ({
    hex: `#${hex(a[0] / a[3])}${hex(a[1] / a[3])}${hex(a[2] / a[3])}`,
    share: +(a[3] / px.length).toFixed(3),
    lightness: +oklab([a[0] / a[3], a[1] / a[3], a[2] / a[3]])[0].toFixed(2),
  })).sort((a, b) => b.share - a.share);
}

const out = { image: imgPath, width: W, height: H };
if (args.grid) {
  const n = Number(args.grid) || 4;
  out.grid = [];
  for (let gy = 0; gy < n; gy++) {
    const row = [];
    for (let gx = 0; gx < n; gx++) row.push(kmeans(samples([gx / n, gy / n, (gx + 1) / n, (gy + 1) / n], 4000), 3)[0]?.hex ?? null);
    out.grid.push(row);
  }
} else {
  const region = args.region ? String(args.region).split(',').map(Number) : [0, 0, 1, 1];
  if (region.length !== 4 || region.some((v) => !(v >= 0 && v <= 1)) || region[2] <= region[0] || region[3] <= region[1]) {
    console.error('--region must be x0,y0,x1,y1 with values in 0..1 and x1>x0, y1>y0'); process.exit(1);
  }
  out.region = region;
  out.colors = kmeans(samples(region), Number(args.k) || (args.region ? 5 : 10));
}

if (args.json) console.log(JSON.stringify(out, null, 2));
else {
  console.log(`${imgPath}  ${W}x${H}${out.region ? `  region ${out.region.join(',')}` : ''}`);
  if (out.colors) for (const c of out.colors) console.log(`  ${c.hex}  ${(c.share * 100).toFixed(1).padStart(5)}%  L=${c.lightness}`);
  if (out.grid) out.grid.forEach((row, i) => console.log(`  row ${i}: ${row.join(' ')}`));
}
