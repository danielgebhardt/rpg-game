/**
 * Head-and-shoulders pictures of anyone in the cast, for the HUD, dialogue and menus. The figure is built far below the world and drawn
 * once by its own camera into its own target; the running scene never sees it.
 */
import { B, engine, scene, V } from './engine';
import { actors } from './actors';
import { Fig } from './actorfig';

const cache = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();
const MASK = 0x40000000;

/** `look`: a hero id, a LOOKS key or 'mon:<id>'. A transparent PNG as a data URL. */
export function portrait(look: string, size = 192): Promise<string> {
  const key = `${look}@${size}`;
  let p = cache.get(key);
  if (!p) {
    // one at a time: they share the light layer
    p = queue.then(() => shoot(look, size));
    queue = p.catch(() => {});
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

let rig: { cam: B.FreeCamera; key: B.DirectionalLight; fill: B.HemisphericLight; back: B.DirectionalLight } | undefined;
function studio() {
  if (rig) return rig;
  const cam = new B.FreeCamera('portrait', V(), scene, false);
  cam.layerMask = MASK;
  cam.minZ = 0.1;
  cam.maxZ = 30;
  cam.fov = 0.42;
  // square, whatever shape the page is
  cam.freezeProjectionMatrix(B.Matrix.PerspectiveFovLH(cam.fov, 1, cam.minZ, cam.maxZ, engine.isNDCHalfZRange));
  const key = new B.DirectionalLight('pkey', V(-0.5, -0.7, 0.9), scene);
  key.diffuse = new B.Color3(1, 0.95, 0.86);
  key.intensity = 1.15;
  const back = new B.DirectionalLight('pback', V(0.8, -0.3, -0.7), scene);
  back.diffuse = new B.Color3(0.6, 0.75, 1);
  back.intensity = 0.7;
  const fill = new B.HemisphericLight('pfill', V(0, 1, 0), scene);
  fill.intensity = 0.95;
  fill.groundColor = new B.Color3(0.62, 0.56, 0.6);
  for (const l of [key, back, fill]) {
    l.includeOnlyWithLayerMask = MASK;
    l.setEnabled(false);
  }
  return (rig = { cam, key, fill, back });
}

function aim(cam: B.FreeCamera, p: B.Vector3, span: number) {
  cam.position.set(p.x, p.y + span * 0.18, p.z - span / (2 * Math.tan(cam.fov / 2)) - 0.1);
  cam.setTarget(p);
}

async function shoot(look: string, size: number): Promise<string> {
  const mon = look.startsWith('mon:');
  const a = (await actors.npc(look)) as Fig;
  const { cam, key, fill, back } = studio();
  const at = V(0, -400, 0);
  a.root.position.copyFrom(at);
  a.turn(Math.PI - 0.42);
  for (const m of a.meshes) m.layerMask = MASK;
  const rtt = new B.RenderTargetTexture('portrait', size * 2, scene, { generateMipMaps: false, doNotChangeAspectRatio: true, samples: 4 });
  rtt.activeCamera = cam;
  rtt.renderList = a.meshes;
  rtt.clearColor = new B.Color4(0, 0, 0, 0);
  rtt.ignoreCameraViewport = true;
  try {
    // where the head is: people by proportion, monsters by their drawn size
    // take up the idle pose now, whether or not the game is running
    scene.animationsEnabled = true;
    (scene as unknown as { _animate(ms: number): void })._animate(0);
    scene.animationsEnabled = false;
    for (const n of [a.root, ...a.root.getChildTransformNodes(false)]) n.computeWorldMatrix(true);
    const skull = mon ? a.root.getChildTransformNodes(false, (n) => n.name === 'Head')[0] : undefined;
    const h = a.height;
    const person = !mon || a.meshes.some((m) => /_Head/.test(m.name) && !m.name.startsWith('mo_'));
    const face = person ? 0.73 : 0.55;
    const span = person ? (a.meshes.some((m) => m.name.includes('Hat')) ? 0.8 : 0.66) * h : Math.max(h, a.radius * 1.7) * 1.05;
    if (skull && !person) {
      const p = skull.getAbsolutePosition();
      const w = Math.max(0.62 * h, 0.3);
      at.set(p.x, p.y + h * 0.1, p.z);
      aim(cam, at, w * 1.15);
    } else {
      const y = at.y + (a.flying ? a.root.getChildTransformNodes(true)[0].position.y : 0) + h * face;
      aim(cam, V(at.x, y, at.z), span);
    }
    const fog = scene.fogEnabled;
    const others = scene.lights.filter((l) => l !== key && l !== back && l !== fill && l.isEnabled());
    const draw = () => {
      // Lights are swapped only inside this synchronous stretch
      scene.fogEnabled = false;
      const masks = others.map((l) => l.excludeWithLayerMask);
      for (const l of others) l.excludeWithLayerMask = MASK;
      for (const l of [key, back, fill]) l.setEnabled(true);
      for (const m of a.meshes) m._resyncLightSources();
      scene.skeletons.forEach((s) => a.meshes.some((m) => m.skeleton === s) && s.prepare());
      rtt.render(false, false);
      for (const l of [key, back, fill]) l.setEnabled(false);
      others.forEach((l, i) => (l.excludeWithLayerMask = masks[i]));
      scene.fogEnabled = fog;
    };
    const ready = () => a.meshes.every((m) => (m.material as B.StandardMaterial).diffuseTexture?.isReady() ?? true);
    for (let i = 0; i < 100 && !ready(); i++) await new Promise((r) => setTimeout(r, 30));
    // the first draws only start the shaders compiling
    let px!: ArrayBufferView;
    for (let i = 0; i < 40; i++) {
      draw();
      const ok = a.meshes.every((m) => !m.subMeshes || m.subMeshes.every((q) => { const e = m.material?.getEffect() ?? q.effect; return !!e && e.isReady(); }));
      if (ok) {
        draw();
        px = (await rtt.readPixels())!;
        if (new Uint8Array(px.buffer, px.byteOffset, px.byteLength).some((v) => v > 0)) break;
      }
      await new Promise((r) => setTimeout(r, 40));
    }
    px ??= (await rtt.readPixels())!;
    const n = size * 2;
    const src = new Uint8ClampedArray(px.buffer, px.byteOffset, px.byteLength);
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d')!;
    const im = g.createImageData(n, n);
    for (let r = 0; r < n; r++) im.data.set(src.subarray((n - 1 - r) * n * 4, (n - r) * n * 4), r * n * 4);
    // premultiplied edges back to straight alpha
    for (let i = 0; i < im.data.length; i += 4) { const q = im.data[i + 3]; if (q > 0 && q < 255) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, (im.data[i + j] * 255) / q); }
    g.putImageData(im, 0, 0);
    const o = document.createElement('canvas');
    o.width = o.height = size;
    const q = o.getContext('2d')!;
    q.imageSmoothingQuality = 'high';
    q.drawImage(c, 0, 0, size, size);
    return o.toDataURL('image/png');
  } finally {
    rtt.dispose();
    a.dispose();
  }
}
