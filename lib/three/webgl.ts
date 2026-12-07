/**
 * Lightweight WebGL capability, motion preference, and adaptive GPU tier helpers.
 * Zero Three.js imports so client shells stay tiny before lazy hydration.
 */

export type QualityTier = "low" | "mid" | "high";

export interface QualityProfile {
  tier: QualityTier;
  dpr: number;
  antialias: boolean;
  isNarrow: boolean;
  radialSegments: number;
  windCount: number;
  enableBump: boolean;
  /** Render-loop cap. Decorative scene: never burn 120Hz on it. */
  maxFps: number;
  /** Floor the adaptive DPR governor may step down to. */
  minDpr: number;
  /** Anisotropic filtering samples for procedural textures. */
  anisotropy: number;
}

let cachedWebGLSupport: boolean | null = null;

export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });

    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }

    // Release the probe context immediately so we never consume a browser slot.
    const loseExt = gl.getExtension("WEBGL_lose_context");
    loseExt?.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Data Saver / very constrained hardware: skip downloading and booting Three.js
 * entirely and keep the lightweight SVG scene.
 */
export function shouldSkipWebGL(): boolean {
  if (typeof navigator === "undefined") return true;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) return true;
  const type = nav.connection?.effectiveType;
  if (type === "slow-2g" || type === "2g") return true;
  if ((nav.deviceMemory ?? 4) < 2) return true;
  if ((nav.hardwareConcurrency ?? 4) <= 2) return true;
  return false;
}

export function getQualityProfile(containerWidth: number): QualityProfile {
  const isNarrow = containerWidth < 640;
  const nav =
    typeof navigator !== "undefined"
      ? (navigator as Navigator & { deviceMemory?: number })
      : null;

  const cores = nav?.hardwareConcurrency ?? 4;
  const memGb = nav?.deviceMemory ?? 4;
  const isCoarsePointer =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;

  const rawDpr =
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

  let tier: QualityTier;
  if (cores <= 4 || memGb <= 2 || (isCoarsePointer && cores <= 6)) {
    tier = "low";
  } else if (isNarrow || isCoarsePointer || cores <= 6 || memGb <= 4) {
    tier = "mid";
  } else {
    tier = "high";
  }

  if (tier === "low") {
    return {
      tier,
      // Render at 1x and let MSAA smooth edges: on tile-based mobile GPUs MSAA
      // resolves on-chip (near free), while extra DPR scales fill-rate quadratically.
      dpr: Math.min(rawDpr, 1),
      antialias: true,
      isNarrow,
      radialSegments: 10,
      windCount: 10,
      enableBump: false,
      maxFps: 30,
      minDpr: 0.75,
      anisotropy: 1,
    };
  }

  if (tier === "mid") {
    return {
      tier,
      dpr: Math.min(rawDpr, 1.5),
      antialias: true,
      isNarrow,
      radialSegments: 16,
      windCount: 20,
      enableBump: true,
      maxFps: 60,
      minDpr: 1,
      anisotropy: 2,
    };
  }

  return {
    tier,
    dpr: Math.min(rawDpr, 2),
    antialias: true,
    isNarrow,
    radialSegments: 22,
    windCount: 28,
    enableBump: true,
    maxFps: 60,
    minDpr: 1,
    anisotropy: 4,
  };
}

export function isDarkDocument(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}
