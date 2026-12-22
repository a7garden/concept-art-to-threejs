#!/usr/bin/env node
// Scaffold a concept-art -> three.js asset project. Zero dependencies.
//   node <skill>/scripts/init_project.mjs <out-dir> --image <concept.png|jpg> [--name my-scene] [--force]
import { cp, copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TEMPLATE = join(SKILL, 'assets', 'template');

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const outArg = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
if (!outArg) {
  console.error('usage: node scripts/init_project.mjs <out-dir> --image <concept.png|jpg> [--name <project>] [--force]');
  process.exit(1);
}
const out = resolve(outArg);
const image = opt('image');
const force = argv.includes('--force');

if (image && (!existsSync(image) || !(await stat(image)).isFile())) {
  console.error(`image is not a file: ${image}`); process.exit(1);
}

if (existsSync(out) && (await readdir(out)).length && !force) {
  console.error(`${out} is not empty. Use another folder or --force (template files will be overwritten).`);
  process.exit(1);
}
await mkdir(out, { recursive: true });
await cp(TEMPLATE, out, { recursive: true, force: true });
await mkdir(join(out, 'reference'), { recursive: true });
await mkdir(join(out, 'shots'), { recursive: true });
await mkdir(join(out, 'exports'), { recursive: true });

const manifestPath = join(out, 'assets.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.project = opt('name') || basename(out);
if (image) {
  const ext = extname(image).toLowerCase();
  const dest = `reference/concept${ext}`;
  await copyFile(image, join(out, dest));
  manifest.reference = dest;
  if (!['.png', '.jpg', '.jpeg'].includes(ext)) console.warn(`note: ${ext} works in the viewer, but tools/palette.mjs needs PNG/JPEG.`);
} else {
  console.warn('no --image given: put the concept art in reference/ and set "reference" in assets.json');
}
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
await writeFile(join(out, '.gitignore'), 'node_modules/\nshots/\nexports/\n/reference/\n.env\n.env.*\n');

console.log(`Project created: ${out}
Next:
  cd "${out}"
  npm ci --ignore-scripts
  node tools/palette.mjs          # palette of the concept art
  node tools/serve.mjs            # viewer at http://127.0.0.1:5173/
  node tools/check.mjs            # contract + size + budget checks
  node tools/shots.mjs            # screenshots into shots/
  node tools/export_glb.mjs --scene`);
