import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createCarbonTextures, createPcbTexture } from "./droneTextures";
import type { QualityProfile } from "./webgl";

export interface RotorRig {
  propGroup: Group;
  discUniforms: {
    uColor: { value: Color };
    uAngle: { value: number };
    uThrust: { value: number };
    uOpacity: { value: number };
  };
  thrustRing: Mesh;
  thrustMat: MeshBasicMaterial;
  dir: number;
  angle: number;
}

export interface BuiltDrone {
  bodyGroup: Group;
  rotors: RotorRig[];
  imuLed: Mesh;
  applyTheme: (
    t: number,
    propLight: Color,
    propDark: Color,
    propOpLight: number,
    propOpDark: number,
    thrustLight: Color,
    thrustDark: Color,
  ) => void;
  dispose: () => void;
}

// ── Motion-blur tri-blade spinning propeller disc shader ──
const PROP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PROP_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAngle;
  uniform float uThrust;
  uniform float uOpacity;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || r < 0.14) discard;

    float theta = atan(p.y, p.x) + uAngle;
    // Tri-blade motion-blur sweep with subtle pitch shimmer
    float blades = pow(0.5 + 0.5 * cos(theta * 3.0), 4.5);
    float innerWash = smoothstep(0.14, 0.36, r) * smoothstep(1.0, 0.82, r);
    float tipVortex = smoothstep(0.87, 0.96, r) * smoothstep(1.0, 0.96, r);
    float midBand = smoothstep(0.35, 0.65, r) * smoothstep(0.85, 0.65, r) * 0.16;

    float alpha = (innerWash * (0.09 + blades * 0.34) + tipVortex * 0.42 + midBand)
      * (0.62 + uThrust * 0.58)
      * uOpacity;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.72));
  }
`;

function createChamferedDeckShape(
  halfW: number,
  halfL: number,
  noseW: number,
  tailW: number,
  waistZ: number,
): Shape {
  const s = new Shape();
  s.moveTo(-noseW, halfL);
  s.lineTo(noseW, halfL);
  s.lineTo(halfW, waistZ);
  s.lineTo(halfW, -waistZ);
  s.lineTo(tailW, -halfL);
  s.lineTo(-tailW, -halfL);
  s.lineTo(-halfW, -waistZ);
  s.lineTo(-halfW, waistZ);
  s.closePath();
  return s;
}

function createTaperedArmShape(length: number): Shape {
  // Arm lies along +Y in 2D shape space (rotated onto XZ plane after extrusion)
  const s = new Shape();
  const baseHalfW = 0.072;
  const midHalfW = 0.044;
  const padR = 0.118;

  s.moveTo(-baseHalfW, 0);
  s.lineTo(baseHalfW, 0);
  s.lineTo(midHalfW, length - padR * 0.65);
  s.absarc(0, length, padR, -Math.PI * 0.18, Math.PI * 1.18, false);
  s.lineTo(-midHalfW, length - padR * 0.65);
  s.closePath();
  return s;
}

function createRoundedRectShape(w: number, h: number, r: number): Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const s = new Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  s.closePath();
  return s;
}

function createAirfoilBladeGeometry(dir: 1 | -1): BufferGeometry {
  // Tapered curved FPV prop blade shape extruded very thin (positive normals for both CW and CCW)
  const s = new Shape();
  s.moveTo(0.03, -0.016);
  s.quadraticCurveTo(0.18, -0.044, 0.34, -0.028);
  s.quadraticCurveTo(0.425, -0.014, 0.425, 0.008);
  s.quadraticCurveTo(0.415, 0.028, 0.31, 0.032);
  s.quadraticCurveTo(0.16, 0.034, 0.03, 0.016);
  s.closePath();

  const geom = new ExtrudeGeometry(s, {
    depth: 0.007,
    bevelEnabled: false,
    curveSegments: 8,
  });
  // Lay blade flat in XZ plane with realistic pitch angle (~14 deg), opposing for CW vs CCW
  geom.rotateX(-Math.PI / 2);
  geom.rotateX(0.24 * dir);
  return geom;
}

/** Non-indexed clone limited to the attributes every part shares, so mixed sources merge cleanly. */
function toMergeable(src: BufferGeometry, matrix?: Matrix4): BufferGeometry {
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
 * Collapses every static (non-animated) mesh under `root` into one mesh per material.
 * The procedural drone is ~60 tiny meshes; draw-call count, not triangles, is what
 * hurts low-end GPUs and the per-frame matrix traversal on weak CPUs.
 */
function mergeStaticMeshes(
  root: Group,
  dynamic: ReadonlySet<Object3D>,
): BufferGeometry[] {
  root.updateMatrixWorld(true);
  const rootInv = new Matrix4().copy(root.matrixWorld).invert();
  const rel = new Matrix4();

  const victims: Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || (obj as InstancedMesh).isInstancedMesh) return;
    if (Array.isArray(mesh.material)) return;
    for (let p: Object3D | null = obj; p && p !== root; p = p.parent) {
      if (dynamic.has(p)) return;
    }
    victims.push(mesh);
  });

  const buckets = new Map<Material, BufferGeometry[]>();
  for (const mesh of victims) {
    rel.multiplyMatrices(rootInv, mesh.matrixWorld);
    const mat = mesh.material as Material;
    const list = buckets.get(mat) ?? [];
    list.push(toMergeable(mesh.geometry, rel));
    buckets.set(mat, list);
    mesh.removeFromParent();
  }

  const merged: BufferGeometry[] = [];
  for (const [mat, parts] of buckets) {
    const geom = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!geom) continue;
    const mesh = new Mesh(geom, mat);
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    merged.push(geom);
  }
  return merged;
}

export function buildRealisticDrone(
  quality: QualityProfile,
  initialDark: boolean,
): BuiltDrone {
  const bodyGroup = new Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const seg = quality.radialSegments;
  const carbonTex = track(createCarbonTextures(quality.anisotropy));
  const pcbTex = track(createPcbTexture(quality.anisotropy));

  // ── Photorealistic PBR Materials (powered by Studio PMREM IBL) ──
  const carbonMat = track(
    new MeshStandardMaterial({
      color: new Color(initialDark ? "#d8d8d2" : "#b8b8b0"),
      map: carbonTex.map,
      roughnessMap: carbonTex.roughnessMap,
      bumpMap: quality.enableBump ? carbonTex.roughnessMap : null,
      bumpScale: 0.004,
      roughness: 0.52,
      metalness: 0.34,
    }),
  );

  const anodizedDarkMat = track(
    new MeshStandardMaterial({
      color: 0x262623,
      roughness: 0.32,
      metalness: 0.78,
    }),
  );

  const anodizedTitaniumMat = track(
    new MeshStandardMaterial({
      color: 0x8e9298,
      roughness: 0.24,
      metalness: 0.92,
    }),
  );

  const brassMat = track(
    new MeshStandardMaterial({
      color: 0xd6ae58,
      roughness: 0.24,
      metalness: 0.92,
    }),
  );

  const copperMat = track(
    new MeshStandardMaterial({
      color: 0xc8743c,
      roughness: 0.28,
      metalness: 0.9,
    }),
  );

  const pcbMat = track(
    new MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.44,
      metalness: 0.18,
    }),
  );

  const shieldNickelMat = track(
    new MeshStandardMaterial({
      color: 0xcad0d6,
      roughness: 0.22,
      metalness: 0.94,
    }),
  );

  const matteRubberMat = track(
    new MeshStandardMaterial({
      color: 0x1a1a18,
      roughness: 0.82,
      metalness: 0.06,
    }),
  );

  const batteryWrapMat = track(
    new MeshStandardMaterial({
      color: 0x232422,
      roughness: 0.42,
      metalness: 0.2,
    }),
  );

  const limeStrapMat = track(
    new MeshStandardMaterial({
      color: 0xe6ff55,
      emissive: 0x6f8412,
      emissiveIntensity: 0.24,
      roughness: 0.58,
      metalness: 0.05,
    }),
  );

  const xt60YellowMat = track(
    new MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  const wireRedMat = track(
    new MeshStandardMaterial({
      color: 0xd9383a,
      roughness: 0.5,
      metalness: 0.05,
    }),
  );

  const lensGlassMat = track(
    new MeshStandardMaterial({
      color: 0x0b1f29,
      emissive: 0x052822,
      emissiveIntensity: 0.35,
      roughness: 0.04,
      metalness: 0.96,
    }),
  );

  const propBladeMat = track(
    new MeshStandardMaterial({
      color: 0x2b2d2a,
      roughness: 0.36,
      metalness: 0.28,
    }),
  );

  const navFrontMat = track(new MeshBasicMaterial({ color: 0xff4d5e }));
  const navRearMat = track(new MeshBasicMaterial({ color: 0x16c784 }));
  const imuLedMat = track(new MeshBasicMaterial({ color: 0xe6ff55 }));

  // ── 1. Chamfered Carbon-Fiber Bottom & Top CNC Chassis Plates ──
  const bottomShape = createChamferedDeckShape(0.32, 0.48, 0.16, 0.14, 0.26);
  const bottomGeom = track(
    new ExtrudeGeometry(bottomShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  bottomGeom.rotateX(Math.PI / 2);
  const bottomPlate = new Mesh(bottomGeom, carbonMat);
  bottomPlate.position.y = -0.03;
  bodyGroup.add(bottomPlate);

  const topShape = createChamferedDeckShape(0.24, 0.4, 0.13, 0.12, 0.22);
  const topGeom = track(
    new ExtrudeGeometry(topShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  topGeom.rotateX(Math.PI / 2);
  const topPlate = new Mesh(topGeom, carbonMat);
  topPlate.position.y = 0.15;
  bodyGroup.add(topPlate);

  // Recessed top silicone grip pad with subtle lime index bar
  const gripPad = new Mesh(
    track(new BoxGeometry(0.28, 0.007, 0.34)),
    matteRubberMat,
  );
  gripPad.position.set(0, 0.155, -0.02);
  bodyGroup.add(gripPad);

  const canopyStripe = new Mesh(
    track(new BoxGeometry(0.22, 0.009, 0.055)),
    limeStrapMat,
  );
  canopyStripe.position.set(0, 0.158, 0.08);
  bodyGroup.add(canopyStripe);

  // ── 2. Instanced Knurled Brass Standoffs (1 draw call for all 4) ──
  const standoffCoords: [number, number][] = [
    [-0.17, -0.24],
    [0.17, -0.24],
    [-0.17, 0.22],
    [0.17, 0.22],
  ];
  const standoffGeom = track(new CylinderGeometry(0.02, 0.02, 0.17, Math.min(seg, 12)));
  const standoffMesh = track(
    new InstancedMesh(standoffGeom, brassMat, standoffCoords.length),
  );
  const dummy = new Object3D();
  for (let i = 0; i < standoffCoords.length; i++) {
    const [sx, sz] = standoffCoords[i];
    dummy.position.set(sx, 0.044, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    standoffMesh.setMatrixAt(i, dummy.matrix);
  }
  standoffMesh.instanceMatrix.needsUpdate = true;
  bodyGroup.add(standoffMesh);

  // ── 3. Detailed Electronics Stack (4-in-1 ESC + Emerald FC PCB + ESP32 + MPU6050) ──
  // Lower 4-in-1 ESC heatsink slab
  const escBoard = new Mesh(
    track(new BoxGeometry(0.36, 0.02, 0.36)),
    anodizedDarkMat,
  );
  escBoard.position.set(0, -0.008, -0.01);
  bodyGroup.add(escBoard);

  // Upper Flight Controller PCB with procedural silkscreen & gold vias
  const fcPcb = new Mesh(track(new BoxGeometry(0.38, 0.018, 0.38)), pcbMat);
  fcPcb.position.set(0, 0.038, -0.01);
  bodyGroup.add(fcPcb);

  // ESP32-WROOM-32 module (dark substrate + brushed nickel RF shield + side USB-C port)
  const espBase = new Mesh(
    track(new BoxGeometry(0.17, 0.01, 0.24)),
    anodizedDarkMat,
  );
  espBase.position.set(0, 0.052, -0.06);
  bodyGroup.add(espBase);

  const espShield = new Mesh(
    track(new BoxGeometry(0.155, 0.028, 0.17)),
    shieldNickelMat,
  );
  espShield.position.set(0, 0.07, -0.08);
  bodyGroup.add(espShield);

  const usbPort = new Mesh(
    track(new BoxGeometry(0.036, 0.022, 0.075)),
    anodizedTitaniumMat,
  );
  usbPort.position.set(0.185, 0.055, 0.02);
  bodyGroup.add(usbPort);

  // MPU6050 6-axis IMU sensor IC at center of gravity + heartbeat LED
  const mpuBoard = new Mesh(
    track(new BoxGeometry(0.11, 0.012, 0.11)),
    anodizedDarkMat,
  );
  mpuBoard.position.set(0, 0.054, 0.095);
  bodyGroup.add(mpuBoard);

  const mpuDie = new Mesh(
    track(new BoxGeometry(0.056, 0.014, 0.056)),
    matteRubberMat,
  );
  mpuDie.position.set(0, 0.065, 0.095);
  bodyGroup.add(mpuDie);

  const imuLed = new Mesh(track(new SphereGeometry(0.015, 10, 10)), imuLedMat);
  imuLed.position.set(0.038, 0.068, 0.115);
  bodyGroup.add(imuLed);

  // ── 4. Front Machined FPV Camera Cage + Multi-Element Coated Lens ──
  const camPlateGeom = track(new BoxGeometry(0.016, 0.155, 0.14));
  for (const side of [-1, 1]) {
    const camPlate = new Mesh(camPlateGeom, anodizedTitaniumMat);
    camPlate.position.set(side * 0.108, 0.044, 0.34);
    bodyGroup.add(camPlate);
  }

  const camBody = new Mesh(
    track(new BoxGeometry(0.175, 0.145, 0.13)),
    anodizedDarkMat,
  );
  camBody.position.set(0, 0.044, 0.33);
  bodyGroup.add(camBody);

  const lensBarrel = new Mesh(
    track(new CylinderGeometry(0.056, 0.064, 0.11, seg)),
    anodizedDarkMat,
  );
  lensBarrel.rotation.x = Math.PI / 2;
  lensBarrel.position.set(0, 0.044, 0.425);
  bodyGroup.add(lensBarrel);

  const lensRing = new Mesh(
    track(new TorusGeometry(0.056, 0.006, 8, seg)),
    anodizedTitaniumMat,
  );
  lensRing.position.set(0, 0.044, 0.478);
  bodyGroup.add(lensRing);

  const lensGlass = new Mesh(
    track(new SphereGeometry(0.048, seg, Math.max(8, Math.floor(seg * 0.6)))),
    lensGlassMat,
  );
  lensGlass.scale.set(1, 1, 0.4);
  lensGlass.position.set(0, 0.044, 0.474);
  bodyGroup.add(lensGlass);

  // ── 5. Rear 5.8GHz Lollipop VTX Antenna ──
  const antGroup = new Group();
  antGroup.position.set(0, 0.08, -0.4);
  antGroup.rotation.x = -0.62;
  bodyGroup.add(antGroup);

  const antBase = new Mesh(
    track(new CylinderGeometry(0.024, 0.028, 0.05, 10)),
    brassMat,
  );
  antGroup.add(antBase);

  const antStem = new Mesh(
    track(new CylinderGeometry(0.011, 0.011, 0.32, 8)),
    matteRubberMat,
  );
  antStem.position.y = 0.17;
  antGroup.add(antStem);

  const antDome = new Mesh(
    track(new CylinderGeometry(0.042, 0.036, 0.075, seg)),
    anodizedDarkMat,
  );
  antDome.position.y = 0.35;
  antGroup.add(antDome);

  const antCap = new Mesh(
    track(new SphereGeometry(0.042, seg, 10)),
    anodizedDarkMat,
  );
  antCap.scale.set(1, 0.55, 1);
  antCap.position.y = 0.385;
  antGroup.add(antCap);

  const antRing = new Mesh(
    track(new TorusGeometry(0.041, 0.005, 6, seg)),
    navRearMat,
  );
  antRing.rotation.x = Math.PI / 2;
  antRing.position.y = 0.34;
  antGroup.add(antRing);

  // ── 6. Underslung Rounded 4S LiPo Battery + Dual Straps + XT60 Connector ──
  const lipoShape = createRoundedRectShape(0.32, 0.145, 0.028);
  const lipoGeom = track(
    new ExtrudeGeometry(lipoShape, {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    }),
  );
  lipoGeom.translate(0, 0, -0.28);
  const battery = new Mesh(lipoGeom, batteryWrapMat);
  battery.position.set(0, -0.145, -0.02);
  bodyGroup.add(battery);

  const strapGeom = track(new BoxGeometry(0.35, 0.168, 0.068));
  for (const zOff of [-0.14, 0.1]) {
    const strap = new Mesh(strapGeom, limeStrapMat);
    strap.position.set(0, -0.142, zOff);
    bodyGroup.add(strap);
  }

  // Yellow XT60 plug + power lead tucked at rear
  const xt60 = new Mesh(
    track(new BoxGeometry(0.07, 0.042, 0.09)),
    xt60YellowMat,
  );
  xt60.position.set(0.08, -0.09, -0.35);
  xt60.rotation.y = 0.32;
  bodyGroup.add(xt60);

  const leadGeom = track(new CylinderGeometry(0.012, 0.012, 0.14, 8));
  const posLead = new Mesh(leadGeom, wireRedMat);
  posLead.position.set(0.055, -0.055, -0.27);
  posLead.rotation.x = 1.15;
  posLead.rotation.z = -0.35;
  bodyGroup.add(posLead);

  // ── 7. Carbon Landing Skids with Rubber Shock Pads ──
  const skidStrutGeom = track(new CylinderGeometry(0.013, 0.016, 0.25, 8));
  const skidRailGeom = track(new CylinderGeometry(0.015, 0.015, 0.68, 10));
  const skidTipGeom = track(new CylinderGeometry(0.02, 0.02, 0.05, 8));
  for (const side of [-1, 1]) {
    const rail = new Mesh(skidRailGeom, anodizedDarkMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 0.29, -0.275, -0.01);
    bodyGroup.add(rail);

    for (const zEnd of [-0.33, 0.31]) {
      const cap = new Mesh(skidTipGeom, matteRubberMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(side * 0.29, -0.275, zEnd);
      bodyGroup.add(cap);
    }

    for (const zOff of [-0.18, 0.16]) {
      const strut = new Mesh(skidStrutGeom, carbonMat);
      strut.position.set(side * 0.23, -0.16, zOff);
      strut.rotation.z = side * 0.42;
      bodyGroup.add(strut);
    }
  }

  // ── 8. Tapered Carbon X-Frame Arms + Instanced 2207 Motors + Tri-Blade Props ──
  // Order matches pidSim.ts: [FL, FR, BL, BR]
  const MOTOR_SPEC: ReadonlyArray<{
    x: number;
    z: number;
    dir: 1 | -1;
    front: boolean;
  }> = [
    { x: -0.82, z: 0.68, dir: 1, front: true },
    { x: 0.82, z: 0.68, dir: -1, front: true },
    { x: -0.82, z: -0.68, dir: -1, front: false },
    { x: 0.82, z: -0.68, dir: 1, front: false },
  ];

  const armLen = Math.hypot(0.82, 0.68);
  const armShape = createTaperedArmShape(armLen);
  const armGeom = track(
    new ExtrudeGeometry(armShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    }),
  );
  // Orient arm flat in XZ plane pointing along +Z
  armGeom.rotateX(Math.PI / 2);

  // Instanced motor components (5 draw calls total for all 4 brushless motors!)
  const motorBaseGeom = track(new CylinderGeometry(0.102, 0.106, 0.024, seg));
  const statorGeom = track(new CylinderGeometry(0.088, 0.088, 0.056, seg));
  const bellGeom = track(new CylinderGeometry(0.098, 0.104, 0.072, seg));
  const crownRingGeom = track(new TorusGeometry(0.088, 0.009, 8, seg));
  const locknutGeom = track(new CylinderGeometry(0.022, 0.032, 0.044, 6)); // Hex M5 flange nut!
  const wireGeom = track(new CylinderGeometry(0.013, 0.013, armLen * 0.72, 6));

  const motorBaseInst = track(new InstancedMesh(motorBaseGeom, anodizedDarkMat, 4));
  const statorInst = track(new InstancedMesh(statorGeom, copperMat, 4));
  const bellInst = track(new InstancedMesh(bellGeom, anodizedDarkMat, 4));
  const crownInst = track(new InstancedMesh(crownRingGeom, anodizedTitaniumMat, 4));
  const locknutInst = track(new InstancedMesh(locknutGeom, anodizedTitaniumMat, 4));

  // Instanced M3 titanium hex bolts (4 top deck + 4 bottom deck + 4x2 arm mount bolts = 16 bolts in 1 draw call!)
  const boltMatrices: Matrix4[] = [];
  const pushBolt = (x: number, y: number, z: number) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    boltMatrices.push(dummy.matrix.clone());
  };
  for (const [sx, sz] of standoffCoords) {
    pushBolt(sx, 0.16, sz);
    pushBolt(sx, -0.06, sz);
  }

  // Shared rotor geometries (proper outward normals for CW & CCW blades)
  const bladeCwGeom = track(createAirfoilBladeGeometry(1));
  const bladeCcwGeom = track(createAirfoilBladeGeometry(-1));
  const propHubGeom = track(new CylinderGeometry(0.038, 0.042, 0.032, Math.min(seg, 12)));
  // Hub + 3 pitched blades fused into one geometry per spin direction:
  // 1 draw call per rotor instead of 4.
  const buildPropGeom = (blade: BufferGeometry) => {
    const parts = [toMergeable(propHubGeom)];
    const rot = new Matrix4();
    for (let b = 0; b < 3; b++) {
      parts.push(toMergeable(blade, rot.makeRotationY((b * Math.PI * 2) / 3)));
    }
    const geom = mergeGeometries(parts, false) ?? toMergeable(propHubGeom);
    for (const p of parts) p.dispose();
    return geom;
  };
  const propCwGeom = track(buildPropGeom(bladeCwGeom));
  const propCcwGeom = track(buildPropGeom(bladeCcwGeom));
  // Source parts are only needed for the merge above
  bladeCwGeom.dispose();
  bladeCcwGeom.dispose();
  propHubGeom.dispose();
  const propDiscGeom = track(new PlaneGeometry(0.94, 0.94));
  const ledBezelGeom = track(new CylinderGeometry(0.028, 0.032, 0.02, 10));
  const ledDomeGeom = track(new SphereGeometry(0.022, 10, 8));
  const thrustRingGeom = track(new TorusGeometry(0.34, 0.011, 8, Math.max(20, seg)));

  const rotors: RotorRig[] = [];
  // Objects that animate every frame and therefore must stay separate meshes
  const dynamicParts = new Set<Object3D>([imuLed]);

  for (let i = 0; i < MOTOR_SPEC.length; i++) {
    const spec = MOTOR_SPEC[i];
    const yawAngle = Math.atan2(spec.x, spec.z);

    // Tapered beveled carbon arm
    const arm = new Mesh(armGeom, carbonMat);
    arm.position.set(0, -0.026, 0);
    arm.rotation.y = yawAngle;
    bodyGroup.add(arm);

    // Arm hub bolts
    pushBolt(spec.x * 0.25, -0.018, spec.z * 0.25);
    pushBolt(spec.x * 0.88, -0.018, spec.z * 0.88);

    // Braided ESC motor wire tucked along arm edge
    const wire = new Mesh(wireGeom, matteRubberMat);
    wire.rotation.order = "YXZ";
    wire.rotation.y = yawAngle;
    wire.rotation.x = Math.PI / 2;
    const perpX = Math.cos(yawAngle) * 0.045;
    const perpZ = -Math.sin(yawAngle) * 0.045;
    wire.position.set(spec.x * 0.5 + perpX, -0.036, spec.z * 0.5 + perpZ);
    bodyGroup.add(wire);

    // Populate instanced motor stack at (spec.x, y, spec.z)
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(spec.x, 0.0, spec.z);
    dummy.updateMatrix();
    motorBaseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spec.x, 0.038, spec.z);
    dummy.updateMatrix();
    statorInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spec.x, 0.068, spec.z);
    dummy.updateMatrix();
    bellInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spec.x, 0.104, spec.z);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(spec.x, 0.148, spec.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    locknutInst.setMatrixAt(i, dummy.matrix);

    // Per-motor dynamic pod (spinning tri-blade prop + motion-blur disc + LED + thrust ring)
    const pod = new Group();
    pod.position.set(spec.x, 0.0, spec.z);
    bodyGroup.add(pod);

    const propGroup = new Group();
    propGroup.position.y = 0.126;
    pod.add(propGroup);
    dynamicParts.add(propGroup);

    propGroup.add(
      new Mesh(spec.dir === 1 ? propCwGeom : propCcwGeom, propBladeMat),
    );

    const discUniforms = {
      uColor: { value: new Color(initialDark ? "#F5F4EF" : "#262622") },
      uAngle: { value: Math.random() * Math.PI * 2 },
      uThrust: { value: 0.52 },
      uOpacity: { value: initialDark ? 0.52 : 0.62 },
    };
    const discMat = track(
      new ShaderMaterial({
        vertexShader: PROP_VERT,
        fragmentShader: PROP_FRAG,
        uniforms: discUniforms,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      }),
    );
    const discMesh = new Mesh(propDiscGeom, discMat);
    discMesh.rotation.x = -Math.PI / 2;
    discMesh.position.y = 0.132;
    pod.add(discMesh);
    dynamicParts.add(discMesh);

    // Recessed arm-tip LED bezel + lens
    const ledBezel = new Mesh(ledBezelGeom, anodizedDarkMat);
    ledBezel.position.y = -0.056;
    pod.add(ledBezel);

    const led = new Mesh(ledDomeGeom, spec.front ? navFrontMat : navRearMat);
    led.position.y = -0.068;
    pod.add(led);

    // Dynamic downwash thrust ring
    const thrustMat = track(
      new MeshBasicMaterial({
        color: new Color(initialDark ? "#E6FF55" : "#006A4E"),
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    const thrustRing = new Mesh(thrustRingGeom, thrustMat);
    thrustRing.rotation.x = Math.PI / 2;
    thrustRing.position.y = -0.095;
    pod.add(thrustRing);
    dynamicParts.add(thrustRing);

    rotors.push({
      propGroup,
      discUniforms,
      thrustRing,
      thrustMat,
      dir: spec.dir,
      angle: Math.random() * Math.PI * 2,
    });
  }

  motorBaseInst.instanceMatrix.needsUpdate = true;
  statorInst.instanceMatrix.needsUpdate = true;
  bellInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  locknutInst.instanceMatrix.needsUpdate = true;
  bodyGroup.add(motorBaseInst, statorInst, bellInst, crownInst, locknutInst);

  // Add instanced M3 hex bolts
  const boltGeom = track(new CylinderGeometry(0.013, 0.013, 0.01, 6));
  const boltInst = track(
    new InstancedMesh(boltGeom, anodizedTitaniumMat, boltMatrices.length),
  );
  for (let i = 0; i < boltMatrices.length; i++) {
    boltInst.setMatrixAt(i, boltMatrices[i]);
  }
  boltInst.instanceMatrix.needsUpdate = true;
  bodyGroup.add(boltInst);

  // ~60 static meshes → ~15 (one per material). Source geometries are freed right away.
  const staticSources = new Set<BufferGeometry>();
  bodyGroup.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh && !(o as InstancedMesh).isInstancedMesh) staticSources.add(m.geometry);
  });
  for (const g of mergeStaticMeshes(bodyGroup, dynamicParts)) track(g);
  const stillUsed = new Set<BufferGeometry>();
  bodyGroup.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) stillUsed.add(m.geometry);
  });
  for (const g of staticSources) if (!stillUsed.has(g)) g.dispose();

  const carbonLightCol = new Color("#b8b8b0");
  const carbonDarkCol = new Color("#dadad4");

  return {
    bodyGroup,
    rotors,
    imuLed,
    applyTheme(
      t,
      propLight,
      propDark,
      propOpLight,
      propOpDark,
      thrustLight,
      thrustDark,
    ) {
      carbonMat.color.lerpColors(carbonLightCol, carbonDarkCol, t);
      for (const r of rotors) {
        r.discUniforms.uColor.value.lerpColors(propLight, propDark, t);
        r.discUniforms.uOpacity.value = propOpLight + (propOpDark - propOpLight) * t;
        r.thrustMat.color.lerpColors(thrustLight, thrustDark, t);
      }
    },
    dispose() {
      for (const item of disposables) item.dispose();
    },
  };
}
