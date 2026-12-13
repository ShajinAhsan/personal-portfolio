import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { buildRealisticDrone } from "./buildDrone";
import { createStudioEnvMap } from "./droneTextures";
import { freezeStaticMatrices } from "./mergeStatic";
import {
  QuadcopterPidSim,
  type FlightStatus,
  type PidPreset,
  type TelemetrySnapshot,
} from "./pidSim";
import { getQualityProfile, isDarkDocument } from "./webgl";

export interface DroneLabHandle {
  setDark: (dark: boolean) => void;
  setActive: (active: boolean) => void;
  setPreset: (preset: PidPreset) => void;
  setShowImu: (show: boolean) => void;
  triggerGust: () => void;
  resetCamera: () => void;
  dispose: () => void;
}

export interface DroneLabOptions {
  onTelemetry?: (snapshot: TelemetrySnapshot) => void;
  onStatusChange?: (status: FlightStatus) => void;
  /** Fires once, after shaders are compiled and the first frame is on screen. */
  onReady?: () => void;
}

const FLOOR_Y = -1.18;

// ── Antialiased infinite-fade perspective drafting grid shader ──
const GRID_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GRID_FRAG = /* glsl */ `
  uniform vec3 uLineColor;
  uniform vec3 uMajorColor;
  uniform float uOpacity;
  uniform float uTime;

  varying vec3 vWorldPos;

  float gridFactor(vec2 coord, float stepSize) {
    vec2 scaled = coord / stepSize;
    vec2 grid = abs(fract(scaled - 0.5) - 0.5) / max(fwidth(scaled), vec2(0.0001));
    float line = min(grid.x, grid.y);
    return 1.0 - min(line, 1.0);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float minor = gridFactor(p, 0.55);
    float major = gridFactor(p, 2.2);

    float dist = length(p);
    float fade = smoothstep(7.2, 1.35, dist);

    float radar = smoothstep(0.18, 0.0, abs(fract(dist * 0.22 - uTime * 0.14) - 0.5)) * 0.16;

    float alpha = (minor * 0.32 + major * 0.68 + radar * major) * fade * uOpacity;
    vec3 col = mix(uLineColor, uMajorColor, clamp(major, 0.0, 1.0));
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// ── Soft projected ground shadow shader (zero shadow-map GPU overhead) ──
const SHADOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADOW_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length((vUv - 0.5) * 2.0);
    float a = smoothstep(1.0, 0.0, d);
    a = a * a * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

function createCircleLoop(radius: number, segments: number): BufferGeometry {
  const pos = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * radius;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = Math.sin(a) * radius;
  }
  const geom = new BufferGeometry();
  geom.setAttribute("position", new BufferAttribute(pos, 3));
  return geom;
}

function createDashedCircleSegments(
  radius: number,
  dashes: number,
): BufferGeometry {
  const pos = new Float32Array(dashes * 6);
  const step = (Math.PI * 2) / dashes;
  for (let i = 0; i < dashes; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.54;
    const idx = i * 6;
    pos[idx] = Math.cos(a0) * radius;
    pos[idx + 1] = 0;
    pos[idx + 2] = Math.sin(a0) * radius;
    pos[idx + 3] = Math.cos(a1) * radius;
    pos[idx + 4] = 0;
    pos[idx + 5] = Math.sin(a1) * radius;
  }
  const geom = new BufferGeometry();
  geom.setAttribute("position", new BufferAttribute(pos, 3));
  return geom;
}

export function mountDroneLab(
  container: HTMLElement,
  options: DroneLabOptions = {},
): DroneLabHandle {
  const rect = container.getBoundingClientRect();
  const width = Math.max(rect.width, 320);
  const height = Math.max(rect.height, 220);
  const quality = getQualityProfile(width);
  let activeDpr = quality.dpr;

  const renderer = new WebGLRenderer({
    antialias: quality.antialias,
    alpha: true,
    // Decorative scene: never wake a laptop's discrete GPU for it
    powerPreference: quality.tier === "low" ? "low-power" : "default",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(activeDpr);
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "pan-y";
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, width / height, 0.1, 45);

  // Bake lightweight procedural studio IBL environment map once (~3ms)
  let envRt = createStudioEnvMap(renderer);
  scene.environment = envRt.texture;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // ── Light & Dark Studio Lighting Palettes ──
  const lightTheme = {
    gridLine: new Color("#1F1F1D"),
    gridMajor: new Color("#0F0F0E"),
    gridOpacity: 0.22,
    shadowColor: new Color("#0F0F0E"),
    shadowOpacity: 0.24,
    propColor: new Color("#262622"),
    propOpacity: 0.62,
    windColor: new Color("#0F0F0E"),
    hemiSky: new Color("#FFFFFF"),
    hemiGround: new Color("#DDDAD0"),
    hemiIntensity: 1.25,
    keyIntensity: 2.0,
    rimIntensity: 0.95,
    envIntensity: 1.15,
    green: new Color("#006A4E"),
    red: new Color("#F42A41"),
    amber: new Color("#FF4D2E"),
    thrustRing: new Color("#006A4E"),
    attRing: new Color("#006A4E"),
  };

  const darkTheme = {
    gridLine: new Color("#8A8982"),
    gridMajor: new Color("#E6E4DC"),
    gridOpacity: 0.24,
    shadowColor: new Color("#000000"),
    shadowOpacity: 0.56,
    propColor: new Color("#F5F4EF"),
    propOpacity: 0.52,
    windColor: new Color("#F5F4EF"),
    hemiSky: new Color("#E8EDF5"),
    hemiGround: new Color("#19221E"),
    hemiIntensity: 0.85,
    keyIntensity: 2.15,
    rimIntensity: 1.45,
    envIntensity: 1.35,
    green: new Color("#0AA07A"),
    red: new Color("#FF4D5E"),
    amber: new Color("#FF6B4A"),
    thrustRing: new Color("#E6FF55"),
    attRing: new Color("#E6FF55"),
  };

  let targetTheme = isDarkDocument() ? 1 : 0;
  let currentTheme = targetTheme;
  scene.environmentIntensity =
    lightTheme.envIntensity +
    (darkTheme.envIntensity - lightTheme.envIntensity) * currentTheme;

  // ── 3-Point Studio Lighting ──
  const hemiLight = new HemisphereLight(
    new Color().lerpColors(lightTheme.hemiSky, darkTheme.hemiSky, currentTheme),
    new Color().lerpColors(
      lightTheme.hemiGround,
      darkTheme.hemiGround,
      currentTheme,
    ),
    lightTheme.hemiIntensity +
      (darkTheme.hemiIntensity - lightTheme.hemiIntensity) * currentTheme,
  );
  scene.add(hemiLight);

  const keyLight = new DirectionalLight(
    0xfffaf2,
    lightTheme.keyIntensity +
      (darkTheme.keyIntensity - lightTheme.keyIntensity) * currentTheme,
  );
  keyLight.position.set(4.5, 7.2, 5.2);
  scene.add(keyLight);

  const rimLight = new DirectionalLight(
    0x7bf2d2,
    lightTheme.rimIntensity +
      (darkTheme.rimIntensity - lightTheme.rimIntensity) * currentTheme,
  );
  rimLight.position.set(-5.2, 3.0, -4.5);
  scene.add(rimLight);

  // ── Studio Floor Grid ──
  const gridUniforms = {
    uLineColor: {
      value: new Color().lerpColors(
        lightTheme.gridLine,
        darkTheme.gridLine,
        currentTheme,
      ),
    },
    uMajorColor: {
      value: new Color().lerpColors(
        lightTheme.gridMajor,
        darkTheme.gridMajor,
        currentTheme,
      ),
    },
    uOpacity: {
      value:
        lightTheme.gridOpacity +
        (darkTheme.gridOpacity - lightTheme.gridOpacity) * currentTheme,
    },
    uTime: { value: 0 },
  };
  const floorGeom = track(new PlaneGeometry(16, 16));
  const floorMat = track(
    new ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      uniforms: gridUniforms,
      transparent: true,
      depthWrite: false,
    }),
  );
  const floorMesh = new Mesh(floorGeom, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y;
  scene.add(floorMesh);

  // ── Ground Hover Target Reticle ──
  const reticleGroup = new Group();
  reticleGroup.position.set(0, FLOOR_Y + 0.008, 0);
  scene.add(reticleGroup);

  const reticleColor = new Color().lerpColors(
    lightTheme.green,
    darkTheme.green,
    currentTheme,
  );
  const reticleMat = track(
    new LineBasicMaterial({
      color: reticleColor.clone(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );

  reticleGroup.add(
    new LineSegments(track(createDashedCircleSegments(0.95, 28)), reticleMat),
  );
  reticleGroup.add(new LineLoop(track(createCircleLoop(0.22, 32)), reticleMat));

  const crossPos = new Float32Array([
    -1.22, 0, 0, -0.82, 0, 0, 0.82, 0, 0, 1.22, 0, 0, 0, 0, -1.22, 0, 0, -0.82,
    0, 0, 0.82, 0, 0, 1.22,
  ]);
  const crossGeom = track(new BufferGeometry());
  crossGeom.setAttribute("position", new BufferAttribute(crossPos, 3));
  reticleGroup.add(new LineSegments(crossGeom, reticleMat));

  const pulseMat = track(
    new MeshBasicMaterial({
      color: reticleColor.clone(),
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
    }),
  );
  const pulseRing = new Mesh(track(new RingGeometry(0.93, 0.97, 40)), pulseMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.004;
  pulseRing.visible = false;
  reticleGroup.add(pulseRing);

  const tetherPositions = new Float32Array([0, 0, 0, 0, 0, 0]);
  const tetherPosAttr = new BufferAttribute(tetherPositions, 3);
  tetherPosAttr.setUsage(DynamicDrawUsage);
  const tetherGeom = track(new BufferGeometry());
  tetherGeom.setAttribute("position", tetherPosAttr);
  let lastTetherX = 0;
  let lastTetherZ = 0;
  const tetherMat = track(
    new LineBasicMaterial({
      color: reticleColor.clone(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  const tetherLine = new Line(tetherGeom, tetherMat);
  tetherLine.position.y = FLOOR_Y + 0.012;
  scene.add(tetherLine);

  // Projected soft contact shadow disc
  const shadowUniforms = {
    uColor: {
      value: new Color().lerpColors(
        lightTheme.shadowColor,
        darkTheme.shadowColor,
        currentTheme,
      ),
    },
    uOpacity: {
      value:
        lightTheme.shadowOpacity +
        (darkTheme.shadowOpacity - lightTheme.shadowOpacity) * currentTheme,
    },
  };
  const shadowMesh = new Mesh(
    track(new PlaneGeometry(2.45, 2.45)),
    track(
      new ShaderMaterial({
        vertexShader: SHADOW_VERT,
        fragmentShader: SHADOW_FRAG,
        uniforms: shadowUniforms,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = FLOOR_Y + 0.003;
  scene.add(shadowMesh);

  // ── Realistic Procedural Quadcopter Assembly ──
  const dronePosGroup = new Group();
  scene.add(dronePosGroup);

  const drone = buildRealisticDrone(quality, currentTheme > 0.5);
  dronePosGroup.add(drone.bodyGroup);

  // ── Toggleable MPU6050 3D IMU Attitude Gizmo ──
  const imuGroup = new Group();
  imuGroup.visible = false;
  dronePosGroup.add(imuGroup);

  const horizonMat = track(
    new LineBasicMaterial({
      color: 0x0aa07a,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  imuGroup.add(
    new LineSegments(track(createDashedCircleSegments(1.42, 36)), horizonMat),
  );

  const bodyAxesGroup = new Group();
  bodyAxesGroup.visible = false;
  drone.bodyGroup.add(bodyAxesGroup);

  const addAxisLine = (end: [number, number, number], hex: number) => {
    const arr = new Float32Array([0, 0.05, 0, end[0], end[1], end[2]]);
    const g = track(new BufferGeometry());
    g.setAttribute("position", new BufferAttribute(arr, 3));
    const m = track(
      new LineBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.92,
      }),
    );
    bodyAxesGroup.add(new Line(g, m));
  };
  addAxisLine([1.36, 0.05, 0], 0xff4d2e); // X (Pitch)
  addAxisLine([0, 1.08, 0], 0x16c784); // Y (Yaw / Thrust normal)
  addAxisLine([0, 0.05, 1.36], 0x38bdf8); // Z (Roll)

  const attRingMat = track(
    new LineBasicMaterial({
      color: new Color().lerpColors(
        lightTheme.attRing,
        darkTheme.attRing,
        currentTheme,
      ),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  bodyAxesGroup.add(new LineLoop(track(createCircleLoop(1.22, 48)), attRingMat));

  // ── 3D Aerodynamic Wind Gust Streaks (1 draw call, scaled by quality tier) ──
  const STREAK_COUNT = quality.windCount;
  const streakBase = new Float32Array(STREAK_COUNT * 4);
  for (let i = 0; i < STREAK_COUNT; i++) {
    streakBase[i * 4] = (Math.random() - 0.5) * 9.0;
    streakBase[i * 4 + 1] = (Math.random() - 0.5) * 2.2 + 0.1;
    streakBase[i * 4 + 2] = (Math.random() - 0.5) * 5.0;
    streakBase[i * 4 + 3] = 0.65 + Math.random() * 0.95;
  }
  const streakPositions = new Float32Array(STREAK_COUNT * 6);
  const streakPosAttr = new BufferAttribute(streakPositions, 3);
  streakPosAttr.setUsage(DynamicDrawUsage);
  const streakGeom = track(new BufferGeometry());
  streakGeom.setAttribute("position", streakPosAttr);
  const streakMat = track(
    new LineBasicMaterial({
      color: new Color().lerpColors(
        lightTheme.windColor,
        darkTheme.windColor,
        currentTheme,
      ),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: currentTheme > 0.5 ? AdditiveBlending : NormalBlending,
    }),
  );
  const streakMesh = new LineSegments(streakGeom, streakMat);
  streakMesh.visible = false;
  scene.add(streakMesh);

  // Freeze static scene matrices so Three.js skips redundant per-frame matrix recomputation
  freezeStaticMatrices(
    reticleGroup,
    new Set<Object3D>([pulseRing]),
  );
  floorMesh.updateMatrix();
  floorMesh.matrixAutoUpdate = false;
  tetherLine.updateMatrix();
  tetherLine.matrixAutoUpdate = false;
  streakMesh.updateMatrix();
  streakMesh.matrixAutoUpdate = false;
  hemiLight.updateMatrix();
  hemiLight.matrixAutoUpdate = false;
  keyLight.updateMatrix();
  keyLight.matrixAutoUpdate = false;
  rimLight.updateMatrix();
  rimLight.matrixAutoUpdate = false;
  imuGroup.updateMatrix();
  imuGroup.matrixAutoUpdate = false;
  bodyAxesGroup.updateMatrix();
  bodyAxesGroup.matrixAutoUpdate = false;

  // ── Physics & Camera Orbit State ──
  const sim = new QuadcopterPidSim();
  let lastReportedStatus: FlightStatus = sim.state.status;

  const DEFAULT_AZIMUTH = 0.42;
  const DEFAULT_ELEVATION = 0.36;
  const DESKTOP_DIST = 4.65;
  const MOBILE_DIST = 5.1;

  let targetAzimuth = DEFAULT_AZIMUTH;
  let targetElevation = DEFAULT_ELEVATION;
  let azimuth = DEFAULT_AZIMUTH;
  let elevation = DEFAULT_ELEVATION;
  let hoverNx = 0;
  let hoverNy = 0;

  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragBaseAz = 0;
  let dragBaseEl = 0;

  let viewWidth = width;
  let viewRect = container.getBoundingClientRect();
  const dom = renderer.domElement;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseAz = targetAzimuth;
    dragBaseEl = targetElevation;
    dom.setPointerCapture(e.pointerId);
    dom.style.cursor = "grabbing";
  };

  const onPointerEnter = () => {
    // Cache once per hover instead of forcing layout on every pointermove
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
    targetAzimuth = dragBaseAz - dx * 0.0075;
    targetElevation = Math.max(0.14, Math.min(0.95, dragBaseEl + dy * 0.0055));
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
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
    sim.triggerGust(1.05);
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
    viewWidth = w;
    viewRect = r;
    const q = getQualityProfile(w);
    activeDpr = Math.min(activeDpr, q.dpr);
    renderer.setPixelRatio(activeDpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // setSize clears the drawing buffer; repaint immediately if we're paused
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

  // Pre-allocated animation temporaries (0 per-frame allocations)
  const camTarget = new Vector3(0, -0.22, 0);
  const desiredReticleColor = new Color();
  const greenCol = new Color().lerpColors(
    lightTheme.green,
    darkTheme.green,
    currentTheme,
  );
  const redCol = new Color().lerpColors(
    lightTheme.red,
    darkTheme.red,
    currentTheme,
  );
  const amberCol = new Color().lerpColors(
    lightTheme.amber,
    darkTheme.amber,
    currentTheme,
  );
  pulseMat.color.copy(greenCol);

  // Dynamic frame-time governor: steps DPR down if the GPU can't hold the target frame rate
  const targetFrameMs = 1000 / quality.maxFps;
  // Small tolerance so vsync jitter doesn't drop every other frame at the cap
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

  const syncThemeColors = (t: number) => {
    scene.environmentIntensity =
      lightTheme.envIntensity +
      (darkTheme.envIntensity - lightTheme.envIntensity) * t;

    gridUniforms.uLineColor.value.lerpColors(
      lightTheme.gridLine,
      darkTheme.gridLine,
      t,
    );
    gridUniforms.uMajorColor.value.lerpColors(
      lightTheme.gridMajor,
      darkTheme.gridMajor,
      t,
    );
    gridUniforms.uOpacity.value =
      lightTheme.gridOpacity + (darkTheme.gridOpacity - lightTheme.gridOpacity) * t;

    shadowUniforms.uColor.value.lerpColors(
      lightTheme.shadowColor,
      darkTheme.shadowColor,
      t,
    );
    shadowUniforms.uOpacity.value =
      lightTheme.shadowOpacity +
      (darkTheme.shadowOpacity - lightTheme.shadowOpacity) * t;

    hemiLight.color.lerpColors(lightTheme.hemiSky, darkTheme.hemiSky, t);
    hemiLight.groundColor.lerpColors(
      lightTheme.hemiGround,
      darkTheme.hemiGround,
      t,
    );
    hemiLight.intensity =
      lightTheme.hemiIntensity +
      (darkTheme.hemiIntensity - lightTheme.hemiIntensity) * t;
    keyLight.intensity =
      lightTheme.keyIntensity +
      (darkTheme.keyIntensity - lightTheme.keyIntensity) * t;
    rimLight.intensity =
      lightTheme.rimIntensity +
      (darkTheme.rimIntensity - lightTheme.rimIntensity) * t;

    streakMat.color.lerpColors(lightTheme.windColor, darkTheme.windColor, t);
    const nextStreakBlending = t > 0.5 ? AdditiveBlending : NormalBlending;
    if (streakMat.blending !== nextStreakBlending) {
      streakMat.blending = nextStreakBlending;
    }
    attRingMat.color.lerpColors(lightTheme.attRing, darkTheme.attRing, t);
    greenCol.lerpColors(lightTheme.green, darkTheme.green, t);
    redCol.lerpColors(lightTheme.red, darkTheme.red, t);
    amberCol.lerpColors(lightTheme.amber, darkTheme.amber, t);
    pulseMat.color.copy(greenCol);

    drone.applyTheme(
      t,
      lightTheme.propColor,
      darkTheme.propColor,
      lightTheme.propOpacity,
      darkTheme.propOpacity,
      lightTheme.thrustRing,
      darkTheme.thrustRing,
    );
  };

  const renderFrame = (now: number) => {
    if (disposed || !active || contextLost) {
      rafId = 0;
      return;
    }

    rafId = requestAnimationFrame(renderFrame);

    const rawMs = now - lastTime;
    // Frame cap (30fps on low tier, 60fps elsewhere, incl. 120Hz displays)
    if (rawMs < minFrameMs) return;
    lastTime = now;

    // Sample steady-state frame times to auto-step DPR down on struggling low-end devices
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

    if (currentTheme !== targetTheme) {
      const diff = targetTheme - currentTheme;
      currentTheme =
        Math.abs(diff) <= 0.001
          ? targetTheme
          : currentTheme + diff * Math.min(1, dt * 7);
      syncThemeColors(currentTheme);
    }

    sim.step(dt);
    const s = sim.state;

    dronePosGroup.position.set(s.x, s.y + 0.14, s.z);
    drone.bodyGroup.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");

    const ledPulse = 0.6 + 0.4 * Math.sin(elapsed * 8.0);
    drone.imuLed.scale.setScalar(0.85 + ledPulse * 0.25);

    for (let i = 0; i < 4; i++) {
      const rotor = drone.rotors[i];
      const thrust = s.motors[i];
      const spinSpeed = (24 + thrust * 38) * rotor.dir;
      rotor.angle += spinSpeed * dt;
      rotor.propGroup.rotation.y = rotor.angle;
      rotor.discUniforms.uAngle.value = rotor.angle;
      rotor.discUniforms.uThrust.value = thrust;

      const ringScale = 0.72 + thrust * 0.55;
      rotor.thrustRing.scale.set(ringScale, ringScale, 1);
      rotor.thrustRing.position.y = -0.075 - thrust * 0.12;
      rotor.thrustMat.opacity = Math.max(0.05, (thrust - 0.25) * 0.48);
    }

    shadowMesh.position.x = s.x;
    shadowMesh.position.z = s.z;
    shadowMesh.scale.setScalar(Math.max(0.75, 1 - s.y * 0.32));

    if (s.x !== lastTetherX || s.z !== lastTetherZ) {
      lastTetherX = s.x;
      lastTetherZ = s.z;
      tetherPosAttr.setXYZ(1, s.x, 0, s.z);
      tetherPosAttr.needsUpdate = true;
    }

    if (s.status === "gust") desiredReticleColor.copy(redCol);
    else if (s.status === "correcting") desiredReticleColor.copy(amberCol);
    else desiredReticleColor.copy(greenCol);

    reticleMat.color.lerp(desiredReticleColor, Math.min(1, dt * 9));
    tetherMat.color.copy(reticleMat.color);

    if (s.lockPulse > 0) {
      pulseRing.visible = true;
      const progress = 1 - s.lockPulse;
      pulseRing.scale.setScalar(1 + progress * 0.65);
      pulseMat.opacity = s.lockPulse * 0.75;
    } else if (pulseRing.visible) {
      pulseRing.visible = false;
      pulseMat.opacity = 0;
    }

    const gi = s.gustIntensity;
    if (gi > 0.02) {
      streakMesh.visible = true;
      const gLen = Math.hypot(s.gustX, s.gustZ) || 1;
      const dirX = s.gustX / gLen;
      const dirZ = s.gustZ / gLen;
      const speed = (6.5 + gi * 9.5) * dt;
      const arr = streakPositions;

      for (let i = 0; i < STREAK_COUNT; i++) {
        let bx = streakBase[i * 4] + dirX * speed;
        const by = streakBase[i * 4 + 1];
        let bz = streakBase[i * 4 + 2] + dirZ * speed;
        const len = streakBase[i * 4 + 3] * (0.65 + gi * 0.85);

        if (bx > 4.6) bx -= 9.2;
        else if (bx < -4.6) bx += 9.2;
        if (bz > 2.8) bz -= 5.6;
        else if (bz < -2.8) bz += 5.6;

        streakBase[i * 4] = bx;
        streakBase[i * 4 + 2] = bz;

        const idx = i * 6;
        arr[idx] = bx;
        arr[idx + 1] = by;
        arr[idx + 2] = bz;
        arr[idx + 3] = bx - dirX * len;
        arr[idx + 4] = by;
        arr[idx + 5] = bz - dirZ * len;
      }
      streakPosAttr.needsUpdate = true;
      streakMat.opacity = gi * (currentTheme > 0.5 ? 0.54 : 0.56);
    } else if (streakMesh.visible) {
      streakMesh.visible = false;
      streakMat.opacity = 0;
    }

    gridUniforms.uTime.value = elapsed;

    const damp = 1 - Math.exp(-dt * 6.5);
    const parallaxAz = dragging ? 0 : hoverNx * 0.12;
    const parallaxEl = dragging ? 0 : -hoverNy * 0.06;
    azimuth += (targetAzimuth + parallaxAz - azimuth) * damp;
    elevation += (targetElevation + parallaxEl - elevation) * damp;

    const dist = viewWidth < 640 ? MOBILE_DIST : DESKTOP_DIST;
    const cosEl = Math.cos(elevation);
    camera.position.set(
      Math.sin(azimuth) * cosEl * dist,
      Math.sin(elevation) * dist + 0.12,
      Math.cos(azimuth) * cosEl * dist,
    );
    camera.lookAt(camTarget);

    renderer.render(scene, camera);

    if (!readyNotified) {
      readyNotified = true;
      options.onReady?.();
    }

    options.onTelemetry?.(s);
    if (s.status !== lastReportedStatus) {
      lastReportedStatus = s.status;
      options.onStatusChange?.(s.status);
    }
  };

  const startLoop = () => {
    if (disposed || contextLost || !ready || rafId !== 0) return;
    // Pretend one frame already elapsed so the first tick renders instead of being capped
    lastTime = performance.now() - targetFrameMs;
    rafId = requestAnimationFrame(renderFrame);
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  // Compile every shader program off the main thread where supported
  // (KHR_parallel_shader_compile) so the page never janks on first frame.
  const begin = () => {
    if (disposed) return;
    ready = true;
    if (active) startLoop();
  };
  renderer.compileAsync(scene, camera).then(begin, begin);

  return {
    setDark(dark: boolean) {
      targetTheme = dark ? 1 : 0;
    },
    setActive(next: boolean) {
      active = next;
      if (active) startLoop();
      else stopLoop();
    },
    setPreset(preset: PidPreset) {
      sim.setPreset(preset);
    },
    setShowImu(show: boolean) {
      imuGroup.visible = show;
      bodyAxesGroup.visible = show;
    },
    triggerGust() {
      sim.triggerGust(1.05);
    },
    resetCamera() {
      targetAzimuth = DEFAULT_AZIMUTH;
      targetElevation = DEFAULT_ELEVATION;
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

      drone.dispose();
      envRt.dispose();
      for (const item of disposables) item.dispose();
      renderer.dispose();
      dom.remove();
    },
  };
}
