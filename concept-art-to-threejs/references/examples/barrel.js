import { rng, materials, group, part, lathe, finalize } from '../lib/kit.js';

export function build({ seed = 1, palette = {}, style = {} } = {}) {
  const r = rng(seed);
  const M = materials(style);
  const wood = M(palette.wood ?? '#8a5a3b');
  const metal = M(palette.metal ?? '#3a3d44', { roughness: 0.5, metalness: 0.5 });
  const H = r.vary(0.9, 0.05), R = 0.3, bulge = 0.05;

  const root = group('barrel');
  // bulged profile, bottom -> top, closed with a small inset lid
  const prof = [[0, 0.02], [R - 0.02, 0.02], [R, 0.05]];
  for (let i = 1; i < 6; i++) { const t = i / 6; prof.push([R + Math.sin(t * Math.PI) * bulge, 0.05 + t * (H - 0.1)]); }
  prof.push([R, H - 0.05], [R - 0.02, H - 0.02], [R - 0.04, H - 0.04], [0, H - 0.04]);
  part(root, lathe(prof, 14), wood, 'body');
  // hoops
  for (const t of [0.15, 0.85]) {
    const rr = R + Math.sin(t * Math.PI) * bulge + 0.008, y = 0.05 + t * (H - 0.1);
    part(root, lathe([[rr - 0.01, y - 0.03], [rr, y - 0.03], [rr, y + 0.03], [rr - 0.01, y + 0.03]], 14), metal, 'hoop');
  }
  return finalize(root);
}
