/** Dev only: a contact sheet of models, for picking art. /viewer.html?dir=/@fs/...&n=a,b,c&anim=Idle&cols=6&bg=... */
import * as B from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true });
const scene = new B.Scene(engine);
scene.clearColor = new B.Color4(0.45, 0.55, 0.6, 1);
const names = q.get('n')!.split(',');
const cols = +(q.get('cols') ?? 6);
const rows = Math.ceil(names.length / cols);
const pitch = +(q.get('pitch') ?? 20), yaw = +(q.get('yaw') ?? 25);
new B.HemisphericLight('h', new B.Vector3(0, 1, 0), scene).intensity = 1.1;
const d = new B.DirectionalLight('d', new B.Vector3(-0.4, -1, 0.6), scene); d.intensity = 2.2;
const cam = new B.FreeCamera('cam', new B.Vector3(0, 0, -50), scene);
cam.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
cam.orthoLeft = 0; cam.orthoRight = cols; cam.orthoTop = 0; cam.orthoBottom = -rows;
const lab = document.createElement('div'); document.body.append(lab);
await Promise.all(names.map(async (n, i) => {
  try {
    const c = await B.LoadAssetContainerAsync(`${q.get('dir')}/${n}.glb`, scene);
    c.addAllToScene();
    const an = q.get('anim'); const g = c.animationGroups.find((a) => a.name.split('|').pop() === an) ?? c.animationGroups.find((a) => /idle/i.test(a.name));
    c.animationGroups.forEach((a) => a.stop());
    if (g) { g.start(true); g.goToFrame(g.from + (g.to - g.from) * +(q.get('t') ?? 0.4)); g.pause(); }
    const root = new B.TransformNode('r', scene);
    c.rootNodes.forEach((r) => (r.parent = root));
    root.rotation = new B.Vector3((-pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0);
    if (q.get('back')) root.rotation.y += Math.PI;
    scene.render();
    for (const m of root.getChildMeshes()) if (m.getTotalVertices() > 0) (m as B.Mesh).refreshBoundingInfo({ applySkeleton: true });
    const { min, max } = root.getHierarchyBoundingVectors(true, (m) => !!(m as B.Mesh).getTotalVertices?.());
    const raw = max.subtract(min); const s = 0.84 / Math.max(raw.x, raw.y);
    const mid = min.add(max).scale(0.5);
    const p = new B.TransformNode('p', scene); root.parent = p; p.scaling.setAll(s);
    const cx = (i % cols) + 0.5, cy = -Math.floor(i / cols) - 0.47;
    p.position = new B.Vector3(cx - mid.x * s, cy - mid.y * s, -mid.z * s);
    const e = document.createElement('div'); e.textContent = `${n} ${raw.x.toFixed(1)}x${raw.y.toFixed(1)}`;
    e.style.cssText = `position:absolute;font:10px sans-serif;left:${((i % cols) / cols) * 100}vw;top:${((Math.floor(i / cols) + 0.93) / rows) * 100}vh`;
    lab.append(e);
  } catch (e) { console.log('fail', n, String(e)); }
}));
await scene.whenReadyAsync(); scene.render(); scene.render();
document.title = 'done';
