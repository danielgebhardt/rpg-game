/** A chest whose lid opens. */
import * as THREE from 'three';
import { Geo, mat } from '../../hd2d/src/gfx/geo';

export interface Chest { group: THREE.Group; lid: THREE.Group }
export const OPEN = -1.7;

export function makeChest(open: boolean): Chest {
  const group = new THREE.Group();
  const g = new Geo();
  const wood = mat('lumberH');
  const trim = mat('gold');
  g.box(wood, 0, 0, 0, 0.7, 0.34, 0.46);
  for (const s of [-0.33, 0, 0.33]) g.box(trim, s, 0, 0, 0.07, 0.35, 0.48);
  g.box(mat('flat', { color: 0x1a0f0a }), 0, 0.33, 0, 0.6, 0.012, 0.36);
  g.build(group);
  const lid = new THREE.Group();
  const l = new Geo();
  const roll = (x: number, r: number, w: number, m: THREE.Material) => {
    l.push(x, 0, 0.23, 0, 1, 0, -Math.PI / 2);
    l.lathe(m, 0, 0, 0, [[r, 0], [r, w]], 12);
    l.pop();
  };
  roll(-0.35, 0.23, 0.7, wood);
  l.box(wood, 0, -0.01, 0.23, 0.7, 0.1, 0.46);
  for (const s of [-0.33, 0, 0.33]) roll(s - 0.035, 0.242, 0.07, trim);
  l.box(trim, 0, -0.08, 0.47, 0.13, 0.17, 0.04);
  l.build(lid);
  lid.scale.y = 0.85;
  lid.position.set(0, 0.35, -0.23);
  lid.rotation.x = open ? OPEN : 0;
  group.add(lid);
  return { group, lid };
}
