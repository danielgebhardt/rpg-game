/** Dev only: a sheet of actors. /actors.html?list=hero:kael,npc:guard,mon:slime|re:regex&act=attack&t=0.45&cols=6&yaw=150 ; ?measure=1 prints model sizes. */
import { B, camera, engine, frame, focus, loop, scene, setMood, pipeline, V, quality } from '../src/engine';
import { load, clone } from '../src/models';
import type { Act, Actor } from '../src/types';
const q = new URLSearchParams(location.search);
loop.manual = true;
quality.now = 'high';
const day = { sun: 0xfff0d0, sunPower: +(q.get('sun') ?? 1.5), sky: 0xbfd8ff, ground: 0x6a7058, ambient: 0.55, fog: 0x8fa9b0, fogNear: 200, fogFar: 400, vignette: 0, bloom: 0.2, shadowSpan: 12 };
const dark = { ...day, sun: 0x90a8ff, sunPower: 1.1, sky: 0x6070a0, ground: 0x302838, ambient: 0.6, fog: 0x202838 };
setMood(q.get('dark') ? dark : day);
const out = { log: [] as string[], sizes: {} as Record<string, number[]> };
(window as any).__out = out;

async function measure(names: string[]) {
  for (const n of names) {
    const c = await clone(n);
    const g = c.anims.get('Idle') ?? c.anims.get('Flying_Idle') ?? [...c.anims.values()].find((a) => /idle|flying/i.test(a.name));
    for (const a of c.anims.values()) a.stop();
    if (g) { g.start(true); g.goToFrame(g.from + (g.to - g.from) * 0.3); }
    c.root.position.y = 0;
    scene.render();
    for (const m of c.meshes) m.refreshBoundingInfo({ applySkeleton: true });
    const lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9);
    for (const m of c.meshes) {
      if (/Sword|Shield|Axe|Knife|Crossbow|Wand|Staff|Throw|Mug|Spellbook|Hat|Helmet|Cape|Cloak/.test(m.name)) continue;
      m.computeWorldMatrix(true);
      lo.minimizeInPlace(m.getBoundingInfo().boundingBox.minimumWorld);
      hi.maximizeInPlace(m.getBoundingInfo().boundingBox.maximumWorld);
    }
    out.sizes[n] = [lo.x, lo.y, lo.z, hi.x, hi.y, hi.z].map((v) => +v.toFixed(3));
    c.dispose();
  }
}

if (q.get('measure')) {
  await measure(q.get('measure')!.split(','));
  document.title = 'done';
} else if (q.get('portraits')) {
  const { portrait } = await import('../src/portraits');
  document.getElementById('view')!.style.cssText = 'position:fixed;right:0;bottom:0;width:80px;height:80px';
  frame(16);
  const before = scene.meshes.length + scene.materials.length * 1000;
  for (const l of q.get('portraits')!.split(',')) {
    const i = new Image(130, 130);
    try { i.src = await portrait(l); } catch (e) { out.log.push(l + String((e as Error).stack)); }
    document.body.append(i);
    frame(16);
  }
  out.log.push(`left behind: meshes ${scene.meshes.length}, materials ${scene.materials.length}, was ${before}`);
  document.title = 'done';
} else {
  const { actors } = await import('../src/actors');
  const { ENEMIES } = await import('@game/data/enemies');
  const { LOOKS } = await import('@game/art/chars');
  (window as any).__data = { ENEMIES, LOOKS };
  let list = (q.get('list') ?? 're:.').split(',');
  if (list[0].startsWith('re:')) {
    const all = [...Object.keys(LOOKS).map((k) => 'npc:' + k), ...Object.keys(ENEMIES).map((k) => 'mon:' + k)];
    list = all.filter((k) => new RegExp(list[0].slice(3)).test(k));
  } else if (list[0].startsWith('art:')) {
    const arts = list.map((a) => a.replace('art:', ''));
    list = Object.values(ENEMIES).filter((e) => arts.includes(e.art)).map((e) => 'mon:' + e.id);
  }
  const cols = +(q.get('cols') ?? 6), rows = Math.ceil(list.length / cols);
  const cw = +(q.get('w') ?? 1.9), ch = +(q.get('h') ?? 1.9), pitch = (+(q.get('pitch') ?? 18) * Math.PI) / 180;
  camera.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
  camera.orthoLeft = 0; camera.orthoRight = cols * cw; camera.orthoTop = 0; camera.orthoBottom = -rows * ch;
  // each row stands on its own shelf, further back in depth
  camera.position.set(0, 0, 0);
  camera.rotation.set(pitch, 0, 0);
  const inv = camera.getViewMatrix(true).clone().invert();
  const made: Actor[] = [];
  const act = (q.get('act') ?? 'idle') as Act, t = +(q.get('t') ?? 0.45);
  await Promise.all(list.map(async (k, i) => {
    const [kind, id] = k.split(':');
    try {
      const a = kind === 'hero' ? await actors.hero(id) : kind === 'npc' ? await actors.npc(id) : await actors.monster(id);
      made[i] = a;
      const x = ((i % cols) + 0.5) * cw, y = -(Math.floor(i / cols) + 0.86) * ch;
      a.root.position.copyFrom(B.Vector3.TransformCoordinates(V(x, y, 60), inv));
      a.turn((+(q.get('yaw') ?? 155) * Math.PI) / 180);
      const d = document.createElement('div');
      d.textContent = `${id} ${a.height.toFixed(1)}`;
      d.style.cssText = `position:absolute;left:${((i % cols) / cols) * 100}vw;top:${((Math.floor(i / cols) + 0.93) / rows) * 100}vh`;
      document.getElementById('lab')!.append(d);
      if (q.get('tint')) a.recolor(parseInt(q.get('tint')!, 16));
      if (q.get('flash')) a.flash(new B.Color3(1, 1, 1), 0.7);
      if (q.get('fade')) a.fade(+q.get('fade')!);
    } catch (e) {
      out.log.push(`${k}: ${(e as Error).stack ?? e}`);
    }
  }));
  focus.set((cols * cw) / 2, -(rows * ch) / 2, 50);
  shadowsOff();
  frame(16);
  await scene.whenReadyAsync();
  for (let i = 0; i < 12; i++) frame(32);
  if (act !== 'idle') {
    const ms = Math.max(...made.filter(Boolean).map((a) => a.timing(act).ms));
    for (const a of made) if (a) void a.play(act, { speed: a.timing(act).ms / ms });
    const n = 14;
    for (let i = 0; i < n; i++) frame((ms * t) / n);
  }
  frame(1);
  (window as any).__made = made;
  document.title = 'done';
}
function shadowsOff() { scene.shadowsEnabled = q.get('sh') === '1'; }
void engine; void pipeline; void load;
if (q.get('count')) for (const a of (window as any).__made as Actor[]) if (a) out.log.push(`${a.root.uniqueId} ${(a as any).meshes.length} meshes ${(a as any).meshes[0].name}`);
