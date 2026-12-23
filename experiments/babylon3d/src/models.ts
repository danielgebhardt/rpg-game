/**
 * Loading the .glb models. Every material is turned into a StandardMaterial (cheap on phones and lit the same way everywhere).
 * `actorModel` gives an animated copy; `prop` gives plain meshes to place many times over as thin instances (see Scatter).
 */
import '@babylonjs/loaders/glTF';
import { B, scene, shadows } from './engine';
import { loadRig, RigClips } from './rig';

const base = new URL('./m/', document.baseURI).href;
const cache = new Map<string, Promise<B.AssetContainer>>();

B.SceneLoader.ShowLoadingScreen = false;
// a mesh used twice in one file (a sword in each hand) becomes two meshes, not an instance: instances can't have their own material
B.SceneLoader.OnPluginActivatedObservable.add((p) => {
  if (p.name !== 'gltf') return;
  const l = p as unknown as { createInstances: boolean; useSRGBBuffers: boolean };
  l.createInstances = false;
  // StandardMaterials want textures as painted (gamma); decoded ones would come out far too dark
  l.useSRGBBuffers = false;
});

const mats = new Map<string, B.StandardMaterial>();

/** One StandardMaterial per look: a glTF material's colour or texture, matte unless told otherwise. */
function plain(m: B.Material, model: string): B.StandardMaterial {
  const p = m as B.PBRMaterial;
  const tex = p.albedoTexture as B.Texture | null;
  const nature = /^(mg|lt)_/.test(model);
  // the nature kit repeats its bark and leaf textures in every tree: share by name
  const key = nature ? 'mg:' + m.name : `${model}:${m.name}:${tex ? '' : p.albedoColor.toHexString()}`;
  let s = mats.get(key);
  if (s) return s;
  s = new B.StandardMaterial(m.name, scene);
  mats.set(key, s);
  const glow = /glow|fire|flame|lava/i.test(m.name);
  if (tex) {
    s.diffuseTexture = tex;
    if (/leaves|leaf|grass|flower|mushroom|petal/i.test(m.name) || p.needAlphaTesting()) {
      tex.hasAlpha = true;
      s.transparencyMode = B.Material.MATERIAL_ALPHATEST;
      s.useAlphaFromDiffuseTexture = true;
      s.alphaCutOff = 0.4;
      s.backFaceCulling = false;
      s.twoSidedLighting = false;
    }
  } else s.diffuseColor = p.albedoColor.toGammaSpace();
  if (p.emissiveColor && p.emissiveColor.toLuminance() > 0.02) s.emissiveColor = p.emissiveColor.toGammaSpace();
  if (glow) {
    s.emissiveColor = new B.Color3(1, 0.62, 0.25);
    s.disableLighting = true;
  }
  if (p.emissiveTexture) s.emissiveTexture = p.emissiveTexture;
  s.specularColor = new B.Color3(0.06, 0.06, 0.06);
  s.specularPower = 24;
  s.maxSimultaneousLights = 5;
  return s;
}

export function load(name: string): Promise<B.AssetContainer> {
  let c = cache.get(name);
  if (!c) {
    c = B.LoadAssetContainerAsync(`${base}${name}.glb`, scene).then((k) => {
      for (const m of k.meshes) if (m.material) m.material = plain(m.material, name);
      for (const g of k.animationGroups) g.name = g.name.split('|').pop()!;
      return k;
    });
    c.catch((e) => {
      cache.delete(name);
      console.error('model', name, e);
    });
    cache.set(name, c);
  }
  return c;
}

export interface Clone {
  root: B.TransformNode;
  meshes: B.Mesh[];
  anims: Map<string, B.AnimationGroup>;
  dispose(): void;
}

/** A separate animated copy of a model, facing +z (north) with its feet at y = 0, unscaled. Materials are shared: use `ownMaterials` before tinting. */
export async function clone(name: string): Promise<Clone> {
  const person = name.startsWith('ch_');
  const [k, rig] = await Promise.all([load(name), person ? loadRig(base) : undefined]);
  const e = k.instantiateModelsToScene((n) => n, false, { doNotInstantiate: true });
  const root = new B.TransformNode(name, scene);
  for (const r of e.rootNodes) r.parent = root;
  const meshes = root.getChildMeshes(false).filter((m): m is B.Mesh => m instanceof B.Mesh && m.getTotalVertices() > 0);
  for (const m of meshes) {
    m.receiveShadows = true;
    m.isPickable = false;
    // skinned meshes move out of their rest-pose box, so don't cull by it
    m.alwaysSelectAsActiveMesh = true;
    shadows.addShadowCaster(m, false);
  }
  // skeletons keep the toes they were made with
  const anims = rig ? new RigClips(rig, new Map(root.getDescendants(false).filter((n): n is B.TransformNode => n instanceof B.TransformNode).map((n) => [n.name, n])), name.includes('Skeleton') ? /^toes/ : undefined) : new Map(e.animationGroups.map((g) => [g.name, g]));
  return {
    root,
    meshes,
    anims,
    dispose() {
      for (const m of meshes) shadows.removeShadowCaster(m, false);
      for (const g of anims.values()) g.dispose();
      for (const s of e.skeletons) s.dispose();
      root.dispose(false, false);
    },
  };
}

/** Gives a clone its own copies of its materials, so they can be tinted. Returns them by material name. */
export function ownMaterials(c: Clone): Map<string, B.StandardMaterial> {
  const out = new Map<string, B.StandardMaterial>();
  for (const m of c.meshes) {
    if (!m.material) continue;
    let s = out.get(m.material.name);
    if (!s) {
      s = (m.material as B.StandardMaterial).clone(m.material.name) as B.StandardMaterial;
      out.set(m.material.name, s);
    }
    m.material = s;
  }
  c.root.onDisposeObservable.addOnce(() => out.forEach((s) => s.dispose(false, false)));
  return out;
}

export interface PropPart {
  geo: B.VertexData;
  mat: B.StandardMaterial;
}
export interface Prop {
  parts: PropPart[];
  /** size of the model as authored */
  min: B.Vector3;
  max: B.Vector3;
}
const props = new Map<string, Promise<Prop>>();

/** Turns the triangles so that they agree with their normals (the loader leaves some models the other way round). */
function faceOut(g: B.VertexData) {
  const p = g.positions!, n = g.normals, x = g.indices!;
  if (!n) return;
  let sum = 0;
  for (let i = 0; i < x.length; i += 3) {
    const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    sum += Math.sign((uy * vz - uz * vy) * n[a] + (uz * vx - ux * vz) * n[a + 1] + (ux * vy - uy * vx) * n[a + 2]);
  }
  if (sum > 0) for (let i = 0; i < x.length; i += 3) [x[i + 1], x[i + 2]] = [x[i + 2], x[i + 1]];
}

/** A static model as raw geometry per material (already in our axes: front toward +z, feet at y = 0 as authored). */
export function prop(name: string): Promise<Prop> {
  let p = props.get(name);
  if (!p) {
    p = load(name).then((k) => {
      const parts: PropPart[] = [];
      const min = new B.Vector3(1e9, 1e9, 1e9);
      const max = min.scale(-1);
      for (const m of k.meshes) {
        if (!(m instanceof B.Mesh) || !m.getTotalVertices()) continue;
        const geo = B.VertexData.ExtractFromMesh(m, true, true);
        const world = m.computeWorldMatrix(true);
        geo.transform(world);
        faceOut(geo);
        for (let i = 0; i < geo.positions!.length; i += 3) {
          min.minimizeInPlaceFromFloats(geo.positions![i], geo.positions![i + 1], geo.positions![i + 2]);
          max.maximizeInPlaceFromFloats(geo.positions![i], geo.positions![i + 1], geo.positions![i + 2]);
        }
        parts.push({ geo, mat: m.material as B.StandardMaterial });
      }
      return { parts, min, max };
    });
    props.set(name, p);
  }
  return p;
}
