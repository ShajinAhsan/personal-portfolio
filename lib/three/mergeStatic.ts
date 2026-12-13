import {
  type BufferGeometry,
  type Group,
  type InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Non-indexed clone limited to the attributes every part shares, so mixed sources merge cleanly. */
export function toMergeable(
  src: BufferGeometry,
  matrix?: Matrix4,
): BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      g.deleteAttribute(name);
    }
  }
  g.clearGroups();
  if (matrix) g.applyMatrix4(matrix);
  return g;
}

/**
 * Collapses static non-instanced meshes under `root` into one mesh per material
 * using a single pruned O(V) DFS (skipping dynamic subtrees entirely).
 * Automatically disposes replaced source geometries that are no longer referenced.
 */
export function mergeStaticByMaterial(
  root: Group,
  skip: ReadonlySet<Object3D>,
): BufferGeometry[] {
  root.updateMatrixWorld(true);
  const rootInv = new Matrix4().copy(root.matrixWorld).invert();
  const rel = new Matrix4();

  const victims: Mesh[] = [];
  const retainedGeoms = new Set<BufferGeometry>();

  const collectRetained = (obj: Object3D) => {
    const mesh = obj as Mesh;
    if (mesh.isMesh) retainedGeoms.add(mesh.geometry);
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      collectRetained(children[i]);
    }
  };

  const visit = (obj: Object3D) => {
    if (obj !== root && skip.has(obj)) {
      collectRetained(obj);
      return;
    }

    const mesh = obj as Mesh;
    if (mesh.isMesh) {
      if (
        (obj as InstancedMesh).isInstancedMesh ||
        Array.isArray(mesh.material)
      ) {
        retainedGeoms.add(mesh.geometry);
      } else {
        victims.push(mesh);
      }
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      visit(children[i]);
    }
  };

  visit(root);

  const buckets = new Map<Material, BufferGeometry[]>();
  const sourceGeoms = new Set<BufferGeometry>();

  for (let i = 0; i < victims.length; i++) {
    const mesh = victims[i];
    rel.multiplyMatrices(rootInv, mesh.matrixWorld);
    const mat = mesh.material as Material;
    let list = buckets.get(mat);
    if (!list) {
      list = [];
      buckets.set(mat, list);
    }
    list.push(toMergeable(mesh.geometry, rel));
    sourceGeoms.add(mesh.geometry);
    mesh.removeFromParent();
  }

  const merged: BufferGeometry[] = [];
  for (const [mat, parts] of buckets) {
    const geom = mergeGeometries(parts, false);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    if (!geom) continue;
    const mesh = new Mesh(geom, mat);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    root.add(mesh);
    merged.push(geom);
  }

  for (const g of sourceGeoms) {
    if (!retainedGeoms.has(g)) g.dispose();
  }

  return merged;
}

/**
 * Freezes static scene graph matrices (matrixAutoUpdate = false) for every node
 * not in `dynamic`. Static ancestors still recurse into dynamic children in Three.js
 * without recomputing their own matrices.
 */
export function freezeStaticMatrices(
  root: Object3D,
  dynamic?: ReadonlySet<Object3D>,
): void {
  root.updateMatrixWorld(true);

  const freeze = (obj: Object3D) => {
    if (!dynamic?.has(obj)) {
      obj.matrixAutoUpdate = false;
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      freeze(children[i]);
    }
  };

  freeze(root);
}
