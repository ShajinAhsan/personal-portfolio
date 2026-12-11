import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createPcbTexture, createStudioEnvMap } from "./droneTextures";
import {
  createBreadboardTexture,
  createDeskWoodTexture,
  createEsdMatTexture,
  createMonitorScreenTexture,
  createMultimeterLcdTexture,
  createScopeScreenTexture,
} from "./labTextures";
import { getQualityProfile, isDarkDocument } from "./webgl";

export type LabViewPreset = "overview" | "esp32" | "workstation";

export interface HeroLabHandle {
  setDark: (dark: boolean) => void;
  setActive: (active: boolean) => void;
  toggleLamp: () => void;
  setViewPreset: (preset: LabViewPreset) => void;
  dispose: () => void;
}

export interface HeroLabOptions {
  onReady?: () => void;
  onLampChange?: (on: boolean) => void;
}

// Soft analytical volumetric light cone for the architect desk lamp (0 shadow-map cost)
const CONE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CONE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    // vUv.y = 1 at lamp rim, 0 at desk
    float vertical = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);
    float alpha = vertical * edge * uIntensity * 0.22;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// Soft elliptical bench contact AO shadow (0 shadow-map cost)
const AO_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AO_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    float a = smoothstep(1.0, 0.15, d);
    a = a * a * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
  }
`;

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
 * Merges static non-instanced meshes under `root` by shared material so the entire
 * multi-tool hardware lab renders in ~24-30 draw calls total.
 */
function mergeStaticByMaterial(
  root: Group,
  skip: ReadonlySet<Object3D>,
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
      if (skip.has(p)) return;
    }
    victims.push(mesh);
  });

  const buckets = new Map<Material, BufferGeometry[]>();
  const sourceGeoms = new Set<BufferGeometry>();
  for (const mesh of victims) {
    rel.multiplyMatrices(rootInv, mesh.matrixWorld);
    const mat = mesh.material as Material;
    const list = buckets.get(mat) ?? [];
    list.push(toMergeable(mesh.geometry, rel));
    buckets.set(mat, list);
    sourceGeoms.add(mesh.geometry);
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

  const stillUsed = new Set<BufferGeometry>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) stillUsed.add(m.geometry);
  });
  for (const g of sourceGeoms) {
    if (!stillUsed.has(g)) g.dispose();
  }

  return merged;
}

// Creative infinite camera keyframes cycled slowly on desktop (~38s per full seamless loop).
// Every keyframe keeps `tx` shifted left so left-side hero typography stays razor-sharp.
const DESKTOP_TOUR: ReadonlyArray<{
  az: number;
  el: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
}> = [
  // 0: Balanced architectural 3/4 establishing view
  { az: 0.24, el: 0.38, dist: 5.4, tx: -1.38, ty: 0.32, tz: -0.02 },
  // 1: Low glide toward the glowing Alpine Linux monitor & mechanical keyboard
  { az: 0.44, el: 0.25, dist: 4.85, tx: -1.32, ty: 0.42, tz: -0.1 },
  // 2: High industrial overhead sweep across ESD mat, jumper wires & tools
  { az: 0.06, el: 0.56, dist: 5.3, tx: -1.24, ty: 0.22, tz: 0.06 },
  // 3: Intimate right-side angle gazing across oscilloscope, ESP32 & glowing iron
  { az: -0.32, el: 0.34, dist: 4.75, tx: -1.06, ty: 0.26, tz: 0.14 },
];

const TOUR_SEGMENT_SEC = 9.5; // 4 * 9.5s = 38s unhurried full loop

const VIEW_PRESETS: Record<
  LabViewPreset,
  { az: number; el: number; dist: number; tx: number; ty: number; tz: number }
> = {
  // Desktop frames the workbench cleanly in the right half so left typography sits over pure dark studio space
  overview: DESKTOP_TOUR[0],
  esp32: { az: -0.22, el: 0.54, dist: 2.85, tx: 0.42, ty: 0.14, tz: 0.24 },
  workstation: { az: 0.22, el: 0.26, dist: 3.2, tx: -0.78, ty: 0.44, tz: -0.14 },
};

export function mountHeroLab(
  container: HTMLElement,
  options: HeroLabOptions = {},
): HeroLabHandle {
  const rect = container.getBoundingClientRect();
  const width = Math.max(rect.width, 320);
  const height = Math.max(rect.height, 240);
  const quality = getQualityProfile(width);
  let activeDpr = Math.min(quality.dpr, 1.75);

  const renderer = new WebGLRenderer({
    antialias: quality.antialias,
    alpha: true,
    powerPreference: quality.tier === "low" ? "low-power" : "default",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(activeDpr);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "pan-y";
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, width / height, 0.1, 35);

  let envRt = createStudioEnvMap(renderer);
  scene.environment = envRt.texture;
  scene.environmentIntensity = 0.55;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const seg = Math.max(8, Math.min(quality.radialSegments, 16));
  const aniso = quality.anisotropy;

  // ── Procedural Textures (0 network requests) ──
  const woodTex = track(createDeskWoodTexture(aniso));
  const esdTex = track(createEsdMatTexture(aniso));
  const breadboardTex = track(createBreadboardTexture(aniso));
  const pcbTex = track(createPcbTexture(aniso));
  const meterLcdTex = track(createMultimeterLcdTexture(aniso));
  const lowPower = quality.tier === "low";
  const monitorScreen = track(createMonitorScreenTexture(aniso, lowPower));
  const scopeScreen = track(createScopeScreenTexture(aniso, lowPower));

  // ── Shared PBR Materials ──
  const woodMat = track(
    new MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.06 }),
  );
  const pegboardMat = track(
    new MeshStandardMaterial({ color: 0x161817, roughness: 0.86, metalness: 0.08 }),
  );
  const darkMetalMat = track(
    new MeshStandardMaterial({ color: 0x1b1c1b, roughness: 0.38, metalness: 0.78 }),
  );
  const brushedAluMat = track(
    new MeshStandardMaterial({ color: 0x8c9196, roughness: 0.28, metalness: 0.88 }),
  );
  const brassMat = track(
    new MeshStandardMaterial({ color: 0xd4aa54, roughness: 0.26, metalness: 0.9 }),
  );
  const copperMat = track(
    new MeshStandardMaterial({ color: 0xc9733b, roughness: 0.28, metalness: 0.88 }),
  );
  const esdMat = track(
    new MeshStandardMaterial({ map: esdTex, roughness: 0.84, metalness: 0.04 }),
  );
  const breadboardMat = track(
    new MeshStandardMaterial({ map: breadboardTex, roughness: 0.62, metalness: 0.04 }),
  );
  const pcbMat = track(
    new MeshStandardMaterial({ map: pcbTex, roughness: 0.44, metalness: 0.18 }),
  );
  const bluePcbMat = track(
    new MeshStandardMaterial({ color: 0x154c79, roughness: 0.42, metalness: 0.22 }),
  );
  const scopeBodyMat = track(
    new MeshStandardMaterial({ color: 0x2a2d2c, roughness: 0.52, metalness: 0.24 }),
  );
  const rubberMat = track(
    new MeshStandardMaterial({ color: 0x141413, roughness: 0.88, metalness: 0.04 }),
  );
  const yellowToolMat = track(
    new MeshStandardMaterial({ color: 0xe3a81e, roughness: 0.44, metalness: 0.08 }),
  );
  const wireRedMat = track(
    new MeshStandardMaterial({ color: 0xd93b3b, roughness: 0.5, metalness: 0.05 }),
  );
  const wireGreenMat = track(
    new MeshStandardMaterial({ color: 0x18a36c, roughness: 0.5, metalness: 0.05 }),
  );
  const wireYellowMat = track(
    new MeshStandardMaterial({ color: 0xe6c23a, roughness: 0.5, metalness: 0.05 }),
  );
  const solderHandleMat = track(
    new MeshStandardMaterial({ color: 0x1f5f7a, roughness: 0.46, metalness: 0.16 }),
  );

  const monitorScreenMat = track(
    new MeshBasicMaterial({ map: monitorScreen.texture }),
  );
  const scopeScreenMat = track(
    new MeshBasicMaterial({ map: scopeScreen.texture }),
  );
  const meterLcdMat = track(
    new MeshBasicMaterial({ map: meterLcdTex }),
  );

  // Dynamic emissive materials (excluded from static merge)
  const lampBulbMat = track(
    new MeshBasicMaterial({ color: new Color(0xffe1b0) }),
  );
  const espLedMat = track(
    new MeshBasicMaterial({ color: new Color(0x16c784) }),
  );
  const pwrLedMat = track(
    new MeshBasicMaterial({ color: new Color(0xff5a36) }),
  );
  const ironTipMat = track(
    new MeshStandardMaterial({
      color: 0x8a8f94,
      emissive: new Color(0xff4a1c),
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );

  // ── Scene Root ──
  const labRoot = new Group();
  scene.add(labRoot);
  const dynamicSkip = new Set<Object3D>();

  // ── 1. Walnut Studio Workbench & Back Pegboard Wall ──
  const deskTop = new Mesh(new BoxGeometry(4.5, 0.14, 2.3), woodMat);
  deskTop.position.set(0, -0.07, 0);
  labRoot.add(deskTop);

  // Desk steel frame rails & legs
  const legGeom = new BoxGeometry(0.08, 0.9, 0.08);
  for (const [lx, lz] of [
    [-2.08, -0.98],
    [2.08, -0.98],
    [-2.08, 0.98],
    [2.08, 0.98],
  ]) {
    const leg = new Mesh(legGeom, darkMetalMat);
    leg.position.set(lx, -0.56, lz);
    labRoot.add(leg);
  }

  // Subtle dark architectural pegboard back wall + top organizer shelf
  const backWall = new Mesh(new BoxGeometry(4.5, 1.95, 0.08), pegboardMat);
  backWall.position.set(0, 0.9, -1.16);
  labRoot.add(backWall);

  const backTrim = new Mesh(new BoxGeometry(4.52, 0.04, 0.1), darkMetalMat);
  backTrim.position.set(0, 1.88, -1.16);
  labRoot.add(backTrim);

  // Floating parts shelf on the back wall (top right)
  const shelf = new Mesh(new BoxGeometry(1.55, 0.035, 0.28), darkMetalMat);
  shelf.position.set(1.15, 1.24, -1.0);
  labRoot.add(shelf);

  // Component organizer bins on shelf
  const binColors = [darkMetalMat, yellowToolMat, darkMetalMat, solderHandleMat];
  for (let i = 0; i < 4; i++) {
    const bin = new Mesh(new BoxGeometry(0.28, 0.16, 0.2), binColors[i]);
    bin.position.set(0.62 + i * 0.34, 1.34, -1.0);
    labRoot.add(bin);
  }

  // ── 2. Anti-Static ESD Mat ──
  const esdMesh = new Mesh(new BoxGeometry(2.75, 0.012, 1.46), esdMat);
  esdMesh.position.set(0.18, 0.006, 0.14);
  labRoot.add(esdMesh);

  // ── 3. Main Linux / ESP32 Workstation Monitor ──
  const monitorGroup = new Group();
  monitorGroup.position.set(-0.72, 0, -0.58);
  monitorGroup.rotation.y = 0.22;
  labRoot.add(monitorGroup);

  const standBase = new Mesh(new BoxGeometry(0.56, 0.025, 0.36), darkMetalMat);
  standBase.position.set(0, 0.0125, -0.02);
  monitorGroup.add(standBase);

  const standNeck = new Mesh(new BoxGeometry(0.11, 0.56, 0.06), brushedAluMat);
  standNeck.position.set(0, 0.29, -0.1);
  monitorGroup.add(standNeck);

  const bezel = new Mesh(new BoxGeometry(1.64, 0.88, 0.05), darkMetalMat);
  bezel.position.set(0, 0.68, 0);
  monitorGroup.add(bezel);

  const chin = new Mesh(new BoxGeometry(1.64, 0.045, 0.056), brushedAluMat);
  chin.position.set(0, 0.25, 0.004);
  monitorGroup.add(chin);

  const monScreenMesh = new Mesh(
    track(new PlaneGeometry(1.54, 0.78)),
    monitorScreenMat,
  );
  monScreenMesh.position.set(0, 0.695, 0.027);
  monitorGroup.add(monScreenMesh);
  dynamicSkip.add(monScreenMesh);

  // ── 4. Compact 65% Mechanical Keyboard (Instanced Keycaps!) + Mouse ──
  const kbGroup = new Group();
  kbGroup.position.set(-0.72, 0.012, 0.34);
  kbGroup.rotation.y = 0.14;
  labRoot.add(kbGroup);

  const kbCase = new Mesh(new BoxGeometry(0.96, 0.04, 0.34), darkMetalMat);
  kbCase.position.set(0, 0.02, 0);
  kbGroup.add(kbCase);

  const keyGeom = track(new BoxGeometry(0.048, 0.022, 0.048));
  const keyMat = track(
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.08 }),
  );
  const KEY_COLS = 13;
  const KEY_ROWS = 4;
  const keyCount = KEY_COLS * KEY_ROWS;
  const keyInst = track(new InstancedMesh(keyGeom, keyMat, keyCount));
  const dummy = new Object3D();
  const darkKeyCol = new Color(0x272928);
  const modKeyCol = new Color(0x3a3d3b);
  const escKeyCol = new Color(0xff4d2e);
  let kIdx = 0;
  for (let r = 0; r < KEY_ROWS; r++) {
    for (let c = 0; c < KEY_COLS; c++) {
      dummy.position.set(
        -0.41 + c * 0.068,
        0.046 + (KEY_ROWS - 1 - r) * 0.002,
        -0.11 + r * 0.072,
      );
      dummy.rotation.set(0.06, 0, 0);
      dummy.scale.set(
        r === 3 && c >= 4 && c <= 8 ? 1.15 : 1,
        1,
        1,
      );
      dummy.updateMatrix();
      keyInst.setMatrixAt(kIdx, dummy.matrix);
      if (r === 0 && c === 0) keyInst.setColorAt(kIdx, escKeyCol);
      else if (c === 0 || c === KEY_COLS - 1) keyInst.setColorAt(kIdx, modKeyCol);
      else keyInst.setColorAt(kIdx, darkKeyCol);
      kIdx++;
    }
  }
  keyInst.instanceMatrix.needsUpdate = true;
  if (keyInst.instanceColor) keyInst.instanceColor.needsUpdate = true;
  kbGroup.add(keyInst);

  // Wireless Mouse
  const mouseBody = new Mesh(new BoxGeometry(0.16, 0.055, 0.25), darkMetalMat);
  mouseBody.position.set(-0.08, 0.038, 0.38);
  mouseBody.rotation.y = 0.08;
  labRoot.add(mouseBody);

  // ── 5. Benchtop Digital Oscilloscope (Right-Back) ──
  const scopeGroup = new Group();
  scopeGroup.position.set(1.06, 0, -0.54);
  scopeGroup.rotation.y = -0.34;
  labRoot.add(scopeGroup);

  const scopeBody = new Mesh(new BoxGeometry(1.08, 0.62, 0.44), scopeBodyMat);
  scopeBody.position.set(0, 0.31, 0);
  scopeGroup.add(scopeBody);

  const scopeFace = new Mesh(new BoxGeometry(1.02, 0.54, 0.03), darkMetalMat);
  scopeFace.position.set(0, 0.31, 0.215);
  scopeGroup.add(scopeFace);

  const scopeHandle = new Mesh(new BoxGeometry(0.62, 0.04, 0.06), brushedAluMat);
  scopeHandle.position.set(0, 0.65, 0);
  scopeGroup.add(scopeHandle);

  const scopeScreenMesh = new Mesh(
    track(new PlaneGeometry(0.56, 0.37)),
    scopeScreenMat,
  );
  scopeScreenMesh.position.set(-0.17, 0.33, 0.233);
  scopeGroup.add(scopeScreenMesh);
  dynamicSkip.add(scopeScreenMesh);

  // Oscilloscope rotary knobs & BNC jacks (instanced!)
  const knobGeom = track(new CylinderGeometry(0.034, 0.038, 0.04, 10));
  const knobInst = track(new InstancedMesh(knobGeom, brushedAluMat, 7));
  const knobPositions: Array<[number, number, number, number]> = [
    [0.24, 0.46, 0.245, 1.0],
    [0.39, 0.46, 0.245, 1.0],
    [0.24, 0.32, 0.245, 0.85],
    [0.39, 0.32, 0.245, 0.85],
    [0.22, 0.16, 0.245, 0.62],
    [0.33, 0.16, 0.245, 0.62],
    [0.44, 0.16, 0.245, 0.62],
  ];
  for (let i = 0; i < knobPositions.length; i++) {
    const [kx, ky, kz, sc] = knobPositions[i];
    dummy.position.set(kx, ky, kz);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    knobInst.setMatrixAt(i, dummy.matrix);
  }
  knobInst.instanceMatrix.needsUpdate = true;
  scopeGroup.add(knobInst);

  // ── 6. ESP32-WROOM-32 + Breadboard + MPU6050 + Jumper Wires (Hero Foreground!) ──
  const benchProto = new Group();
  benchProto.position.set(0.62, 0.012, 0.26);
  benchProto.rotation.y = -0.14;
  labRoot.add(benchProto);

  // Solderless Breadboard
  const breadboard = new Mesh(new BoxGeometry(0.88, 0.044, 0.44), breadboardMat);
  breadboard.position.set(0, 0.022, 0);
  benchProto.add(breadboard);

  // ESP32-WROOM-32 DevKit perched on breadboard
  const espPcb = new Mesh(new BoxGeometry(0.36, 0.018, 0.2), pcbMat);
  espPcb.position.set(-0.16, 0.066, 0);
  benchProto.add(espPcb);

  const espShield = new Mesh(new BoxGeometry(0.14, 0.026, 0.13), brushedAluMat);
  espShield.position.set(-0.24, 0.086, 0);
  benchProto.add(espShield);

  const espUsb = new Mesh(new BoxGeometry(0.046, 0.022, 0.065), brushedAluMat);
  espUsb.position.set(0.015, 0.08, 0);
  benchProto.add(espUsb);

  // MPU6050 6-DOF Gyro Breakout right next to ESP32
  const mpuPcb = new Mesh(new BoxGeometry(0.16, 0.014, 0.14), bluePcbMat);
  mpuPcb.position.set(0.24, 0.062, -0.02);
  benchProto.add(mpuPcb);

  const mpuChip = new Mesh(new BoxGeometry(0.055, 0.016, 0.055), rubberMat);
  mpuChip.position.set(0.24, 0.074, -0.02);
  benchProto.add(mpuChip);

  // Instanced Gold GPIO Header Pins (26 pins in 1 draw call!)
  const pinGeom = track(new BoxGeometry(0.009, 0.032, 0.009));
  const pinInst = track(new InstancedMesh(pinGeom, brassMat, 26));
  let pIdx = 0;
  for (let i = 0; i < 10; i++) {
    const px = -0.3 + i * 0.032;
    for (const pz of [-0.082, 0.082]) {
      dummy.position.set(px, 0.056, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pinInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  for (let i = 0; i < 6; i++) {
    dummy.position.set(0.175 + i * 0.025, 0.056, 0.045);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pinInst.setMatrixAt(pIdx++, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  benchProto.add(pinInst);

  // Blinking ESP32 & MPU6050 SMD LEDs (dynamic!)
  const espLed = new Mesh(track(new SphereGeometry(0.016, 8, 8)), espLedMat);
  espLed.position.set(-0.06, 0.082, -0.045);
  benchProto.add(espLed);
  dynamicSkip.add(espLed);

  const pwrLed = new Mesh(track(new SphereGeometry(0.014, 8, 8)), pwrLedMat);
  pwrLed.position.set(-0.06, 0.082, 0.045);
  benchProto.add(pwrLed);
  dynamicSkip.add(pwrLed);

  const mpuLed = new Mesh(track(new SphereGeometry(0.013, 8, 8)), espLedMat);
  mpuLed.position.set(0.28, 0.076, -0.055);
  benchProto.add(mpuLed);
  dynamicSkip.add(mpuLed);

  // Arched colorful jumper wires connecting ESP32 <-> MPU6050
  const addWire = (
    p0: [number, number, number],
    peak: [number, number, number],
    p1: [number, number, number],
    mat: Material,
    radius = 0.0085,
  ) => {
    const curve = new CatmullRomCurve3([
      new Vector3(...p0),
      new Vector3(...peak),
      new Vector3(...p1),
    ]);
    const mesh = new Mesh(new TubeGeometry(curve, 12, radius, 6, false), mat);
    benchProto.add(mesh);
  };
  addWire([-0.08, 0.046, -0.14], [0.06, 0.17, -0.16], [0.18, 0.046, -0.08], wireRedMat);
  addWire([-0.05, 0.046, -0.14], [0.09, 0.15, -0.12], [0.21, 0.046, -0.08], rubberMat);
  addWire([-0.02, 0.046, 0.14], [0.1, 0.16, 0.17], [0.23, 0.046, 0.08], wireYellowMat);
  addWire([0.01, 0.046, 0.14], [0.13, 0.14, 0.13], [0.26, 0.046, 0.08], wireGreenMat);

  // USB cable snaking from ESP32 toward monitor/workstation
  const usbCurve = new CatmullRomCurve3([
    new Vector3(0.65, 0.09, 0.26),
    new Vector3(0.35, 0.025, 0.06),
    new Vector3(-0.08, 0.022, -0.22),
    new Vector3(-0.56, 0.05, -0.52),
  ]);
  labRoot.add(new Mesh(new TubeGeometry(usbCurve, 18, 0.013, 6, false), rubberMat));

  // ── 7. Precision Soldering Station + Iron + Brass Sponge + Solder Spool (Far Right) ──
  const solderGroup = new Group();
  solderGroup.position.set(1.56, 0, 0.34);
  solderGroup.rotation.y = -0.36;
  labRoot.add(solderGroup);

  const stationBox = new Mesh(new BoxGeometry(0.42, 0.22, 0.36), darkMetalMat);
  stationBox.position.set(0, 0.11, -0.12);
  solderGroup.add(stationBox);

  const stationDial = new Mesh(new CylinderGeometry(0.055, 0.06, 0.04, 12), yellowToolMat);
  stationDial.rotation.x = Math.PI / 2;
  stationDial.position.set(-0.07, 0.11, 0.07);
  solderGroup.add(stationDial);

  const ironStandBase = new Mesh(new BoxGeometry(0.24, 0.03, 0.3), darkMetalMat);
  ironStandBase.position.set(0.06, 0.015, 0.24);
  solderGroup.add(ironStandBase);

  // Soldering iron resting at an angle
  const ironHandle = new Mesh(new CylinderGeometry(0.026, 0.03, 0.32, 10), solderHandleMat);
  ironHandle.position.set(0.06, 0.22, 0.29);
  ironHandle.rotation.x = 0.82;
  solderGroup.add(ironHandle);

  const ironBarrel = new Mesh(new CylinderGeometry(0.012, 0.015, 0.22, 8), brushedAluMat);
  ironBarrel.position.set(0.06, 0.07, 0.13);
  ironBarrel.rotation.x = 0.82;
  solderGroup.add(ironBarrel);

  const ironTip = new Mesh(track(new ConeGeometry(0.012, 0.06, 8)), ironTipMat);
  ironTip.position.set(0.06, 0.024, 0.055);
  ironTip.rotation.x = -Math.PI + 0.82;
  solderGroup.add(ironTip);
  dynamicSkip.add(ironTip);

  // Brass sponge cup + Solder spool
  const brassCup = new Mesh(new CylinderGeometry(0.095, 0.085, 0.09, seg), brassMat);
  brassCup.position.set(-0.28, 0.045, 0.28);
  solderGroup.add(brassCup);

  const spoolCore = new Mesh(new CylinderGeometry(0.075, 0.075, 0.11, seg), brushedAluMat);
  spoolCore.position.set(-0.28, 0.055, 0.06);
  solderGroup.add(spoolCore);
  for (const sy of [0.008, 0.108]) {
    const flange = new Mesh(new CylinderGeometry(0.11, 0.11, 0.012, seg), solderHandleMat);
    flange.position.set(-0.28, sy, 0.06);
    solderGroup.add(flange);
  }

  // ── 8. Digital Multimeter (Left Foreground) ──
  const meterGroup = new Group();
  meterGroup.position.set(-1.62, 0.01, 0.24);
  meterGroup.rotation.y = 0.42;
  meterGroup.rotation.x = -0.34;
  labRoot.add(meterGroup);

  const meterHolster = new Mesh(new BoxGeometry(0.38, 0.1, 0.62), yellowToolMat);
  meterHolster.position.set(0, 0.11, 0);
  meterGroup.add(meterHolster);

  const meterFace = new Mesh(new BoxGeometry(0.32, 0.02, 0.54), darkMetalMat);
  meterFace.position.set(0, 0.16, 0);
  meterGroup.add(meterFace);

  const meterLcd = new Mesh(track(new PlaneGeometry(0.25, 0.13)), meterLcdMat);
  meterLcd.rotation.x = -Math.PI / 2;
  meterLcd.position.set(0, 0.172, -0.15);
  meterGroup.add(meterLcd);
  dynamicSkip.add(meterLcd);

  const meterDial = new Mesh(new CylinderGeometry(0.095, 0.1, 0.032, seg), rubberMat);
  meterDial.position.set(0, 0.178, 0.03);
  meterGroup.add(meterDial);

  const dialBar = new Mesh(new BoxGeometry(0.022, 0.015, 0.15), yellowToolMat);
  dialBar.position.set(0, 0.195, 0.03);
  dialBar.rotation.y = -0.45;
  meterGroup.add(dialBar);

  // Precision Screwdriver lying next to the ESD mat
  const driverHandle = new Mesh(new CylinderGeometry(0.022, 0.025, 0.24, 8), wireRedMat);
  driverHandle.rotation.z = Math.PI / 2;
  driverHandle.rotation.y = 0.35;
  driverHandle.position.set(-0.18, 0.026, 0.72);
  labRoot.add(driverHandle);

  const driverShaft = new Mesh(new CylinderGeometry(0.007, 0.007, 0.28, 6), brushedAluMat);
  driverShaft.rotation.z = Math.PI / 2;
  driverShaft.rotation.y = 0.35;
  driverShaft.position.set(0.05, 0.026, 0.64);
  labRoot.add(driverShaft);

  // Spare 2207 brushless drone motor (copper stator + dark bell) resting on ESD mat
  const spareStator = new Mesh(new CylinderGeometry(0.082, 0.082, 0.055, seg), copperMat);
  spareStator.position.set(0.68, 0.04, 0.68);
  labRoot.add(spareStator);

  const spareBell = new Mesh(new CylinderGeometry(0.094, 0.096, 0.032, seg), darkMetalMat);
  spareBell.position.set(0.68, 0.072, 0.68);
  labRoot.add(spareBell);

  const spareShaft = new Mesh(new CylinderGeometry(0.014, 0.014, 0.04, 8), brushedAluMat);
  spareShaft.position.set(0.68, 0.1, 0.68);
  labRoot.add(spareShaft);

  // ── 9. Articulated Architect Desk Lamp (Overhanging with Dim Flickering Light!) ──
  const lampGroup = new Group();
  lampGroup.position.set(-1.82, 0, -0.78);
  labRoot.add(lampGroup);

  const lampClamp = new Mesh(new CylinderGeometry(0.11, 0.12, 0.08, seg), darkMetalMat);
  lampClamp.position.set(0, 0.04, 0);
  lampGroup.add(lampClamp);

  const lowerArm = new Mesh(new CylinderGeometry(0.022, 0.022, 1.12, 8), darkMetalMat);
  lowerArm.position.set(0.24, 0.56, 0.16);
  lowerArm.rotation.z = -0.38;
  lowerArm.rotation.x = 0.28;
  lampGroup.add(lowerArm);

  const elbowJoint = new Mesh(new SphereGeometry(0.045, 10, 10), brassMat);
  elbowJoint.position.set(0.45, 1.05, 0.31);
  lampGroup.add(elbowJoint);

  const upperArm = new Mesh(new CylinderGeometry(0.019, 0.019, 1.56, 8), darkMetalMat);
  upperArm.position.set(1.18, 1.44, 0.56);
  upperArm.rotation.z = -1.12;
  upperArm.rotation.y = -0.34;
  lampGroup.add(upperArm);

  // Lamp Shade Head positioned cleanly above the ESP32 ESD workbench (clear of monitor!)
  const shadeHead = new Group();
  shadeHead.position.set(1.94, 1.72, 0.84);
  shadeHead.rotation.z = -0.22;
  shadeHead.rotation.x = 0.1;
  lampGroup.add(shadeHead);

  const shadeCap = new Mesh(new CylinderGeometry(0.06, 0.075, 0.1, seg), brassMat);
  shadeCap.position.y = 0.14;
  shadeHead.add(shadeCap);

  const shadeCone = new Mesh(new ConeGeometry(0.26, 0.26, seg, 1, true), darkMetalMat);
  shadeCone.material = track(
    new MeshStandardMaterial({
      color: 0x181918,
      roughness: 0.36,
      metalness: 0.72,
      side: DoubleSide,
    }),
  );
  shadeHead.add(shadeCone);

  const shadeRim = new Mesh(new TorusGeometry(0.26, 0.01, 6, seg), brassMat);
  shadeRim.rotation.x = Math.PI / 2;
  shadeRim.position.y = -0.13;
  shadeHead.add(shadeRim);

  const lampBulb = new Mesh(track(new SphereGeometry(0.068, 10, 10)), lampBulbMat);
  lampBulb.position.y = -0.05;
  shadeHead.add(lampBulb);
  dynamicSkip.add(lampBulb);

  // Soft analytical volumetric tungsten cone beneath the lamp
  const coneUniforms = {
    uColor: { value: new Color(0xffbe76) },
    uIntensity: { value: 1.0 },
  };
  const lightConeMat = track(
    new ShaderMaterial({
      vertexShader: CONE_VERT,
      fragmentShader: CONE_FRAG,
      uniforms: coneUniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    }),
  );
  const lightCone = new Mesh(
    track(new ConeGeometry(1.18, 1.52, 20, 1, true)),
    lightConeMat,
  );
  lightCone.position.set(0, -0.84, 0);
  shadeHead.add(lightCone);
  dynamicSkip.add(lightCone);

  // Soft elliptical AO contact shadow on the desk (zero shadow-map GPU overhead)
  const aoUniforms = { uOpacity: { value: 0.42 } };
  const aoMat = track(
    new ShaderMaterial({
      vertexShader: AO_VERT,
      fragmentShader: AO_FRAG,
      uniforms: aoUniforms,
      transparent: true,
      depthWrite: false,
    }),
  );
  const aoPlane = new Mesh(track(new PlaneGeometry(4.2, 2.0)), aoMat);
  aoPlane.rotation.x = -Math.PI / 2;
  aoPlane.position.set(0, 0.002, 0.02);
  labRoot.add(aoPlane);
  dynamicSkip.add(aoPlane);

  // Merge ALL static workbench geometry per material (cuts ~70 meshes -> ~18 draw calls!)
  for (const g of mergeStaticByMaterial(labRoot, dynamicSkip)) {
    track(g);
  }

  // ── 10. Moody Studio Lighting (Dim Flickering Architect Lamp + Glowing Screens) ──
  const hemiLight = new HemisphereLight(0x88a2b8, 0x111211, 0.34);
  scene.add(hemiLight);

  // Subtle cool architectural moon/room rim light so silhouettes stay readable when lamp is OFF
  const ambientRim = new SpotLight(0x6ea8c9, 1.8, 14, Math.PI * 0.48, 0.9, 1.2);
  ambientRim.position.set(3.2, 3.6, -2.6);
  ambientRim.target.position.set(0, 0.2, 0);
  scene.add(ambientRim);
  scene.add(ambientRim.target);

  // Main Dim Tungsten Architect Desk Lamp (turns on & off with realistic starter flicker!)
  const deskLampLight = new SpotLight(0xffbe76, 13.5, 9.5, Math.PI * 0.44, 0.78, 1.3);
  deskLampLight.position.set(0.12, 1.66, 0.06);
  deskLampLight.target.position.set(0.32, 0.0, 0.18);
  scene.add(deskLampLight);
  scene.add(deskLampLight.target);

  // Cool emerald screen spill from the Linux monitor + oscilloscope (shines when lamp turns OFF!)
  const monitorGlow = new PointLight(0x2ce39b, 1.35, 3.4, 1.7);
  monitorGlow.position.set(-0.62, 0.62, -0.25);
  scene.add(monitorGlow);

  const scopeGlow = new PointLight(0x28d69a, 0.72, 2.2, 1.8);
  scopeGlow.position.set(0.92, 0.36, -0.22);
  scene.add(scopeGlow);

  // Subtle warm glow near the hot soldering iron tip
  const ironGlow = new PointLight(0xff5b24, 0.32, 1.1, 2.0);
  ironGlow.position.set(1.58, 0.1, 0.42);
  scene.add(ironGlow);

  // ── Dim Lamp On/Off + Realistic Flicker State Machine ──
  let lampTargetOn = true;
  let lampTimer = 6.2; // Starts ON, first dim toggle after ~6.2s
  let flickerTimer = 0; // > 0 runs realistic starter flicker
  let lampPower = 1.0;
  let darkMode = isDarkDocument();

  const triggerLampSwitch = (nextOn: boolean) => {
    lampTargetOn = nextOn;
    flickerTimer = nextOn ? 0.52 : 0.34;
    options.onLampChange?.(nextOn);
  };

  // ── Orbit & Preset Camera State ──
  let activePreset: LabViewPreset = "overview";
  const getResolvedPreset = (preset: LabViewPreset, w: number) => {
    const p = VIEW_PRESETS[preset];
    if (preset === "overview" && w < 1024) {
      // On mobile/tablet, place the workbench cleanly in the lower half below the hero copy
      return { az: 0.3, el: 0.44, dist: w < 520 ? 6.8 : 5.9, tx: 0.02, ty: 1.2, tz: 0.04 };
    }
    return p;
  };
  const initPreset = getResolvedPreset("overview", width);
  let targetAz = initPreset.az;
  let targetEl = initPreset.el;
  let targetDist = initPreset.dist;
  let az = targetAz;
  let el = targetEl;
  let dist = targetDist;

  const targetLook = new Vector3(initPreset.tx, initPreset.ty, initPreset.tz);
  const currentLook = targetLook.clone();

  let hoverNx = 0;
  let hoverNy = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragBaseAz = 0;
  let dragBaseEl = 0;
  // Smoothly pauses autonomous camera drift during manual drag, resumes gently after idle
  let manualHoldTimer = 0;
  let tourTime = 0;
  const tourLook = new Vector3();

  let viewWidth = width;
  let viewRect = container.getBoundingClientRect();
  const dom = renderer.domElement;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    manualHoldTimer = 5.5;
    targetAz = az;
    targetEl = el;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseAz = targetAz;
    dragBaseEl = targetEl;
    dom.setPointerCapture(e.pointerId);
    dom.style.cursor = "grabbing";
  };

  const onPointerEnter = () => {
    viewRect = dom.getBoundingClientRect();
  };

  const onPointerMove = (e: PointerEvent) => {
    const r = viewRect;
    if (r.width > 0 && r.height > 0) {
      hoverNx = ((e.clientX - r.left) / r.width) * 2 - 1;
      hoverNy = ((e.clientY - r.top) / r.height) * 2 - 1;
    }
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    targetAz = Math.max(-0.95, Math.min(0.95, dragBaseAz - dx * 0.0065));
    targetEl = Math.max(0.18, Math.min(0.92, dragBaseEl + dy * 0.005));
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    manualHoldTimer = 5.5;
    if (dom.hasPointerCapture(e.pointerId)) {
      dom.releasePointerCapture(e.pointerId);
    }
    dom.style.cursor = "grab";
  };

  const onPointerLeave = () => {
    hoverNx = 0;
    hoverNy = 0;
  };

  const onDoubleClick = () => {
    lampTimer = 8.5;
    triggerLampSwitch(!lampTargetOn);
  };

  dom.style.cursor = "grab";
  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointerenter", onPointerEnter, { passive: true });
  dom.addEventListener("pointermove", onPointerMove, { passive: true });
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  dom.addEventListener("pointerleave", onPointerLeave, { passive: true });
  dom.addEventListener("dblclick", onDoubleClick);

  const resize = () => {
    const r = container.getBoundingClientRect();
    const w = Math.max(r.width, 1);
    const h = Math.max(r.height, 1);
    const crossedBp = (viewWidth < 1024) !== (w < 1024);
    viewWidth = w;
    viewRect = r;
    if (crossedBp && activePreset === "overview") {
      const p = getResolvedPreset("overview", w);
      targetAz = p.az;
      targetEl = p.el;
      targetDist = p.dist;
      targetLook.set(p.tx, p.ty, p.tz);
    }
    const q = getQualityProfile(w);
    activeDpr = Math.min(activeDpr, q.dpr, 1.75);
    renderer.setPixelRatio(activeDpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (readyNotified && !contextLost && rafId === 0) {
      renderer.render(scene, camera);
    }
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    stopLoop();
  };
  const onContextRestored = () => {
    if (disposed) return;
    contextLost = false;
    envRt.dispose();
    envRt = createStudioEnvMap(renderer);
    scene.environment = envRt.texture;
    if (active && ready) startLoop();
  };
  dom.addEventListener("webglcontextlost", onContextLost);
  dom.addEventListener("webglcontextrestored", onContextRestored);

  // Cap FPS to VSync divisors (30fps low, 60fps mid/high) so 60Hz displays don't
  // drop every other frame or trip the DPR governor on false frame-time inflation
  const targetFrameMs = 1000 / quality.maxFps;
  const minFrameMs = targetFrameMs - 2;
  let perfSampleCount = 0;
  let perfTimeAccum = 0;
  let governorDone = activeDpr <= quality.minDpr;

  let rafId = 0;
  let active = true;
  let ready = false;
  let readyNotified = false;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;

  const bulbOffCol = new Color(0x2a2621);
  const bulbOnCol = new Color(0xffe1b0);

  const renderFrame = (now: number) => {
    if (disposed || !active || contextLost) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(renderFrame);

    const rawMs = now - lastTime;
    if (rawMs < minFrameMs) return;
    lastTime = now;

    if (!governorDone && rawMs > 4 && rawMs < 120) {
      perfTimeAccum += rawMs;
      perfSampleCount += 1;
      if (perfSampleCount >= 40) {
        const avgMs = perfTimeAccum / perfSampleCount;
        if (avgMs > targetFrameMs * 1.45 && activeDpr > quality.minDpr) {
          activeDpr = Math.max(
            quality.minDpr,
            Number((activeDpr * 0.8).toFixed(2)),
          );
          renderer.setPixelRatio(activeDpr);
          perfSampleCount = 0;
          perfTimeAccum = 0;
          if (activeDpr <= quality.minDpr) governorDone = true;
        } else {
          governorDone = true;
        }
      }
    }

    const dt = Math.min(rawMs / 1000, 0.05);
    elapsed += dt;

    // ── Dim Lamp Autonomous On/Off + Organic Flicker ──
    lampTimer -= dt;
    if (lampTimer <= 0) {
      const next = !lampTargetOn;
      lampTimer = next ? 7.8 : 4.6;
      triggerLampSwitch(next);
    }

    if (flickerTimer > 0) {
      flickerTimer = Math.max(0, flickerTimer - dt);
      // Multi-harmonic tungsten starter stutter
      const s =
        Math.sin(elapsed * 58.0) * 0.45 +
        Math.sin(elapsed * 117.0) * 0.35 +
        0.5;
      if (lampTargetOn) {
        lampPower = s > 0.35 ? 0.88 : 0.18;
      } else {
        lampPower = s > 0.6 ? 0.55 : 0.04;
      }
    } else {
      const targetPower = lampTargetOn
        ? 0.92 + Math.sin(elapsed * 3.1) * 0.03 + Math.sin(elapsed * 11.7) * 0.015
        : 0.0;
      lampPower += (targetPower - lampPower) * Math.min(1, dt * 8);
    }

    // Apply lamp power across light, volumetric cone, bulb glow, and environment
    deskLampLight.intensity = lampPower * 12.5;
    coneUniforms.uIntensity.value = lampPower;
    lampBulbMat.color.lerpColors(bulbOffCol, bulbOnCol, Math.min(1, lampPower * 1.1));

    // When the desk lamp dims/turns off, room light drops into moody Night Lab mode
    // so the Linux monitor, oscilloscope, multimeter, and ESP32 LEDs shine!
    const roomBase = darkMode ? 0.24 : 0.34;
    hemiLight.intensity = roomBase + lampPower * 0.32;
    scene.environmentIntensity = (darkMode ? 0.32 : 0.44) + lampPower * 0.42;
    aoUniforms.uOpacity.value = 0.28 + lampPower * 0.22;

    // Calm ESP32 UART LED pulse & gentle screen ambient breathing
    const txBlink = 0.5 + 0.5 * Math.sin(elapsed * 2.6);
    espLed.scale.setScalar(0.8 + txBlink * 0.28);
    mpuLed.scale.setScalar(0.88 + Math.sin(elapsed * 1.4) * 0.14);
    monitorGlow.intensity = 1.15 + Math.sin(elapsed * 1.2) * 0.08 + (1 - lampPower) * 0.45;
    scopeGlow.intensity = 0.65 + (1 - lampPower) * 0.35;
    ironTipMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 1.1) * 0.12;

    // Update live procedural displays (internally throttled to 0.8-1.2Hz / 2.5-4Hz)
    monitorScreen.update(elapsed);
    scopeScreen.update(elapsed);

    // Slow infinite multi-angle camera tour (pauses cleanly while dragging, resumes after idle)
    if (!dragging && manualHoldTimer > 0) {
      manualHoldTimer = Math.max(0, manualHoldTimer - dt);
    }

    let desiredAz = targetAz;
    let desiredEl = targetEl;
    let desiredDist = targetDist;
    tourLook.copy(targetLook);

    if (activePreset === "overview" && !dragging && manualHoldTimer <= 0) {
      tourTime += dt;
      if (viewWidth >= 1024) {
        const total = DESKTOP_TOUR.length;
        const pos = (tourTime / TOUR_SEGMENT_SEC) % total;
        const idx0 = Math.floor(pos);
        const idx1 = (idx0 + 1) % total;
        const frac = pos - idx0;
        // Cosine ease-in-out for buttery zero-jerk transitions between angles
        const ease = 0.5 - 0.5 * Math.cos(frac * Math.PI);
        const a = DESKTOP_TOUR[idx0];
        const b = DESKTOP_TOUR[idx1];
        desiredAz = a.az + (b.az - a.az) * ease;
        desiredEl = a.el + (b.el - a.el) * ease;
        desiredDist = a.dist + (b.dist - a.dist) * ease;
        tourLook.set(
          a.tx + (b.tx - a.tx) * ease,
          a.ty + (b.ty - a.ty) * ease,
          a.tz + (b.tz - a.tz) * ease,
        );
      } else {
        // Mobile/tablet: slow hypnotic horizontal sway + gentle vertical breathing below text
        const base = getResolvedPreset("overview", viewWidth);
        const w1 = tourTime * 0.16;
        desiredAz = base.az + Math.sin(w1) * 0.34;
        desiredEl = base.el + Math.cos(w1 * 0.72) * 0.08;
        desiredDist = base.dist + Math.sin(w1 * 0.5) * 0.35;
        tourLook.set(base.tx, base.ty, base.tz);
      }
    }

    // Smooth camera orbit + subtle pointer parallax
    const damp = 1 - Math.exp(-dt * (dragging ? 8.5 : 2.2));
    const parallaxAz = dragging ? 0 : hoverNx * 0.07;
    const parallaxEl = dragging ? 0 : -hoverNy * 0.04;
    az += (desiredAz + parallaxAz - az) * damp;
    el += (desiredEl + parallaxEl - el) * damp;
    const mobileScale =
      activePreset !== "overview" && viewWidth < 520 ? 1.18 : 1.0;
    dist += (desiredDist * mobileScale - dist) * damp;
    currentLook.lerp(tourLook, damp);

    const cosEl = Math.cos(el);
    camera.position.set(
      currentLook.x + Math.sin(az) * cosEl * dist,
      currentLook.y + Math.sin(el) * dist,
      currentLook.z + Math.cos(az) * cosEl * dist,
    );
    camera.lookAt(currentLook);

    renderer.render(scene, camera);

    if (!readyNotified) {
      readyNotified = true;
      options.onReady?.();
    }
  };

  const startLoop = () => {
    if (disposed || contextLost || !ready || rafId !== 0) return;
    lastTime = performance.now() - targetFrameMs;
    rafId = requestAnimationFrame(renderFrame);
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const begin = () => {
    if (disposed) return;
    ready = true;
    if (active) startLoop();
  };
  renderer.compileAsync(scene, camera).then(begin, begin);

  return {
    setDark(dark: boolean) {
      darkMode = dark;
    },
    setActive(next: boolean) {
      active = next;
      if (active) startLoop();
      else stopLoop();
    },
    toggleLamp() {
      lampTimer = 9.5;
      triggerLampSwitch(!lampTargetOn);
    },
    setViewPreset(preset: LabViewPreset) {
      activePreset = preset;
      const p = getResolvedPreset(preset, viewWidth);
      targetAz = p.az;
      targetEl = p.el;
      targetDist = p.dist;
      targetLook.set(p.tx, p.ty, p.tz);
    },
    dispose() {
      disposed = true;
      stopLoop();
      ro.disconnect();
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointerenter", onPointerEnter);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("pointerleave", onPointerLeave);
      dom.removeEventListener("dblclick", onDoubleClick);
      dom.removeEventListener("webglcontextlost", onContextLost);
      dom.removeEventListener("webglcontextrestored", onContextRestored);

      envRt.dispose();
      for (const item of disposables) item.dispose();
      renderer.dispose();
      dom.remove();
    },
  };
}
