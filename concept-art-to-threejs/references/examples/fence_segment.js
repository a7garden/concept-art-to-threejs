import { rng, materials, group, part, box, finalize } from '../lib/kit.js';

// One 2 m segment along X. Place many in scene.json, rotY to follow a path.
export function build({ seed = 1, palette = {}, style = {} } = {}) {
  const r = rng(seed);
  const M = materials(style);
  const wood = M(palette.wood ?? '#8a5a3b');
  const dark = M(palette.woodDark ?? '#5c3a26');
  const root = group('fence_segment');
  const L = 2;
  for (const x of [-L / 2, L / 2]) part(root, box(0.12, 1.1, 0.12), dark, 'post', { pos: [x, 0, 0], rot: [0, 0, r.range(-0.04, 0.04)] });
  for (const y of [0.35, 0.8]) part(root, box(L + 0.1, 0.09, 0.05), wood, 'rail', { pos: [0, y, 0.07], rot: [0, 0, r.range(-0.03, 0.03)] });
  return finalize(root);
}
