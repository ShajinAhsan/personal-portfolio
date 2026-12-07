"use client";

import type { DroneLabHandle } from "@/lib/three/droneLab";
import type {
  FlightStatus,
  PidPreset,
  TelemetrySnapshot,
} from "@/lib/three/pidSim";
import {
  isWebGLAvailable,
  prefersReducedMotion,
  shouldSkipWebGL,
} from "@/lib/three/webgl";
import { Compass, RotateCcw, SlidersHorizontal, Wind } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState, type ReactNode } from "react";

const STATUS_META: Record<
  FlightStatus,
  { label: string; shortLabel: string; dotClass: string; textStyle: string }
> = {
  locked: {
    label: "LOCKED",
    shortLabel: "LOCKED",
    dotClass: "bg-(--bd-green)",
    textStyle: "var(--bd-green)",
  },
  gust: {
    label: "GUST DETECTED",
    shortLabel: "GUST",
    dotClass: "bg-(--bd-red)",
    textStyle: "var(--bd-red)",
  },
  correcting: {
    label: "CORRECTING",
    shortLabel: "CORRECTING",
    dotClass: "bg-(--accent)",
    textStyle: "var(--accent)",
  },
};

const TRACE_SAMPLES = 72;
// HUD text, motor bars and trace repaint at ~24fps; the 3D view keeps its own rate
const HUD_INTERVAL_MS = 42;

export default function DroneLab3D({ fallback }: { fallback: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<DroneLabHandle | null>(null);

  // Direct DOM refs for 60fps telemetry without React re-renders
  const rollTextRef = useRef<HTMLSpanElement>(null);
  const pitchTextRef = useRef<HTMLSpanElement>(null);
  const driftTextRef = useRef<HTMLSpanElement>(null);
  const motorBarRefs = useRef<(HTMLSpanElement | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const traceCanvasRef = useRef<HTMLCanvasElement>(null);
  const traceCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const traceBufferRef = useRef<Float32Array>(new Float32Array(TRACE_SAMPLES));
  const traceHeadRef = useRef(0);
  const lastHudPaintRef = useRef(0);
  const lastMotorScaleRef = useRef<string[]>(["", "", "", ""]);
  const lastHudTextRef = useRef<[string, string, string]>(["", "", ""]);

  const [webglReady, setWebglReady] = useState(false);
  const [status, setStatus] = useState<FlightStatus>("locked");
  const [preset, setPreset] = useState<PidPreset>("tuned");
  const [showImu, setShowImu] = useState(false);

  const { resolvedTheme } = useTheme();
  const isDarkRef = useRef(false);

  useEffect(() => {
    const dark = resolvedTheme === "dark";
    isDarkRef.current = dark;
    handleRef.current?.setDark(dark);
  }, [resolvedTheme]);

  useEffect(() => {
    const root = rootRef.current;
    const host = canvasHostRef.current;
    if (!root || !host) return;
    if (prefersReducedMotion() || shouldSkipWebGL() || !isWebGLAvailable()) {
      return;
    }

    let cancelled = false;
    let mounted = false;
    let inView = false;

    const syncActive = () => {
      handleRef.current?.setActive(inView && !document.hidden);
    };

    const drawTrace = (rollDeg: number) => {
      const canvas = traceCanvasRef.current;
      if (!canvas) return;
      let ctx = traceCtxRef.current;
      if (!ctx || ctx.canvas !== canvas) {
        ctx = canvas.getContext("2d", { alpha: true });
        traceCtxRef.current = ctx;
      }
      if (!ctx) return;

      const buf = traceBufferRef.current;
      const head = traceHeadRef.current;
      buf[head] = rollDeg;
      traceHeadRef.current = (head + 1) % TRACE_SAMPLES;

      const w = canvas.width;
      const h = canvas.height;
      const mid = h * 0.5;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = isDarkRef.current
        ? "rgba(245, 244, 239, 0.16)"
        : "rgba(15, 15, 14, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(w, mid);
      ctx.stroke();

      ctx.strokeStyle = isDarkRef.current ? "#E6FF55" : "#006A4E";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < TRACE_SAMPLES; i++) {
        const idx = (traceHeadRef.current + i) % TRACE_SAMPLES;
        const val = Math.max(-32, Math.min(32, buf[idx]));
        const x = (i / (TRACE_SAMPLES - 1)) * w;
        const y = mid - (val / 32) * (mid - 3);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    const setText = (el: HTMLElement | null, slot: 0 | 1 | 2, text: string) => {
      // Skip identical writes: textContent always invalidates layout
      if (!el || lastHudTextRef.current[slot] === text) return;
      lastHudTextRef.current[slot] = text;
      el.textContent = text;
    };

    const onTelemetry = (s: TelemetrySnapshot) => {
      const now = performance.now();
      if (now - lastHudPaintRef.current < HUD_INTERVAL_MS) return;
      lastHudPaintRef.current = now;

      const lastScales = lastMotorScaleRef.current;
      for (let i = 0; i < 4; i++) {
        const bar = motorBarRefs.current[i];
        if (!bar) continue;
        const scale = s.motors[i].toFixed(2);
        if (scale !== lastScales[i]) {
          lastScales[i] = scale;
          bar.style.transform = `scaleX(${scale})`;
        }
      }

      setText(
        rollTextRef.current,
        0,
        `${s.rollDeg >= 0 ? "+" : ""}${s.rollDeg.toFixed(1)}°`,
      );
      setText(
        pitchTextRef.current,
        1,
        `${s.pitchDeg >= 0 ? "+" : ""}${s.pitchDeg.toFixed(1)}°`,
      );
      setText(driftTextRef.current, 2, `${s.driftCm.toFixed(1)}cm`);
      drawTrace(s.rollDeg);
    };

    const mountEngine = async () => {
      if (mounted || cancelled) return;
      mounted = true;
      try {
        const { mountDroneLab } = await import("@/lib/three/droneLab");
        if (cancelled) return;
        const handle = mountDroneLab(host, {
          onTelemetry,
          onStatusChange: setStatus,
          // Swap out the SVG only once real pixels exist (no blank flash,
          // and the fallback isn't torn down while shaders still compile)
          onReady: () => {
            if (!cancelled) setWebglReady(true);
          },
        });
        handleRef.current = handle;
        handle.setDark(document.documentElement.classList.contains("dark"));
        handle.setActive(inView && !document.hidden);
      } catch {
        // Keep the crisp SSR SVG fallback intact on any WebGL init issue
      }
    };

    const loadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          loadObserver.disconnect();
          void mountEngine();
        }
      },
      { rootMargin: "360px 0px" },
    );
    loadObserver.observe(root);

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        syncActive();
      },
      { threshold: 0.02 },
    );
    visObserver.observe(root);

    document.addEventListener("visibilitychange", syncActive);

    return () => {
      cancelled = true;
      loadObserver.disconnect();
      visObserver.disconnect();
      document.removeEventListener("visibilitychange", syncActive);
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  const handleTriggerGust = () => {
    handleRef.current?.triggerGust();
  };

  const handleTogglePreset = () => {
    const next: PidPreset = preset === "tuned" ? "raw" : "tuned";
    setPreset(next);
    handleRef.current?.setPreset(next);
  };

  const handleToggleImu = () => {
    const next = !showImu;
    setShowImu(next);
    handleRef.current?.setShowImu(next);
  };

  const handleResetView = () => {
    handleRef.current?.resetCamera();
  };

  const meta = STATUS_META[status];

  return (
    <div
      ref={rootRef}
      className="relative mt-10 md:mt-14 w-full overflow-hidden rounded-[22px] sm:rounded-[26px] border select-none flex flex-col sm:block"
      style={{
        borderColor: "var(--line)",
        background:
          "radial-gradient(ellipse 75% 65% at 50% 42%, color-mix(in srgb, var(--bg-2) 65%, var(--bg)), var(--bg))",
      }}
    >
      {/* Top status bar: docked above canvas on mobile, floating top-left on sm+ */}
      {webglReady && (
        <div
          className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5 bg-(--card)/80 sm:pointer-events-none sm:absolute sm:left-5 sm:top-4 sm:z-10 sm:flex-col sm:items-start sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0"
          style={{ borderColor: "var(--line)" }}
        >
          <div
            className="inline-flex w-fit items-center gap-2 rounded-full border px-2.5 py-1"
            style={{
              borderColor: `color-mix(in srgb, ${meta.textStyle} 38%, var(--line))`,
              background: "color-mix(in srgb, var(--card) 92%, transparent)",
            }}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass} ${
                status === "gust" ? "animate-ping" : ""
              }`}
            />
            <span
              className="mono text-[9px] sm:text-[10px] font-medium tracking-[0.16em] sm:tracking-[0.18em] uppercase whitespace-nowrap"
              style={{ color: meta.textStyle }}
            >
              <span className="sm:hidden">{meta.shortLabel}</span>
              <span className="hidden sm:inline">{meta.label}</span>
            </span>
          </div>
          <span className="mono text-[8.5px] sm:pl-1 sm:text-[9px] tracking-[0.16em] sm:tracking-[0.18em] uppercase text-(--text-2) whitespace-nowrap">
            MPU6050 · 6-DOF SIM
          </span>
        </div>
      )}

      {/* 3D Viewport Stage */}
      <div className="relative w-full aspect-16/11 sm:aspect-video lg:aspect-1000/460">
        {!webglReady && (
          <div data-pause="" className="absolute inset-0 [contain:strict]">
            {fallback}
          </div>
        )}

        <div
          ref={canvasHostRef}
          role="img"
          aria-label="Interactive 3D simulation of an ESP32 and MPU6050 quadcopter stabilizing against wind gusts. Drag to orbit or trigger a gust using the controls below."
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            webglReady ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[10%] bg-linear-to-r from-(--bg) to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[10%] bg-linear-to-l from-(--bg) to-transparent"
        />

        {webglReady && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-3 mono text-[8px] tracking-[0.16em] uppercase text-(--text-2)/75 sm:hidden"
          >
            Drag to orbit
          </span>
        )}
      </div>

      {/* Live Telemetry Panel: docked below canvas on mobile, floating top-right on sm+ */}
      {webglReady && (
        <div
          className="border-t px-3.5 py-2.5 bg-(--card)/70 sm:pointer-events-none sm:absolute sm:right-5 sm:top-4 sm:z-10 sm:rounded-xl sm:border sm:px-3 sm:py-2"
          style={{
            borderColor: "var(--line)",
            background: "color-mix(in srgb, var(--card) 90%, transparent)",
          }}
        >
          <div className="flex items-center justify-between gap-3 sm:block">
            <div className="grid grid-cols-3 gap-x-3.5 sm:gap-x-3 mono text-[10px] sm:text-[9px] tracking-[0.12em] uppercase">
              <div>
                <div className="text-[7.5px] sm:text-[8px] text-(--text-2)">
                  Roll
                </div>
                <span
                  ref={rollTextRef}
                  className="font-medium tabular-nums text-(--text)"
                >
                  +0.0°
                </span>
              </div>
              <div>
                <div className="text-[7.5px] sm:text-[8px] text-(--text-2)">
                  Pitch
                </div>
                <span
                  ref={pitchTextRef}
                  className="font-medium tabular-nums text-(--text)"
                >
                  +0.0°
                </span>
              </div>
              <div>
                <div className="text-[7.5px] sm:text-[8px] text-(--text-2)">
                  Drift
                </div>
                <span
                  ref={driftTextRef}
                  className="font-medium tabular-nums text-(--text)"
                >
                  0.0cm
                </span>
              </div>
            </div>

            <div
              className="flex items-center gap-2.5 sm:mt-2 sm:gap-3 sm:border-t sm:pt-2"
              style={{ borderColor: "var(--line)" }}
            >
              <canvas
                ref={traceCanvasRef}
                width={96}
                height={26}
                aria-hidden="true"
                className="h-[24px] w-[72px] sm:h-[26px] sm:w-[96px] shrink-0"
              />
              <div className="hidden min-[460px]:grid grid-cols-2 gap-x-2 sm:gap-x-2.5 gap-y-1 w-[68px] sm:w-[82px]">
                {(["M1", "M2", "M3", "M4"] as const).map((label, i) => (
                  <div key={label} className="flex items-center gap-1">
                    <span className="mono text-[7px] sm:text-[7.5px] text-(--text-2) w-3">
                      {label}
                    </span>
                    <span
                      className="h-1 flex-1 overflow-hidden rounded-full"
                      style={{ background: "var(--line)" }}
                    >
                      <span
                        ref={(el) => {
                          motorBarRefs.current[i] = el;
                        }}
                        className="block h-full w-full origin-left rounded-full"
                        style={{
                          background: "var(--bd-green)",
                          transform: "scaleX(0.52)",
                        }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Controls: single-row docked bar on mobile, floating bottom bar on sm+ */}
      {webglReady && (
        <div
          className="border-t px-3 py-2.5 bg-(--card)/85 sm:pointer-events-none sm:absolute sm:inset-x-5 sm:bottom-4 sm:z-10 sm:flex sm:items-center sm:justify-between sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0"
          style={{ borderColor: "var(--line)" }}
        >
          <div className="sm:pointer-events-auto flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleTriggerGust}
              className="inline-flex h-8.5 sm:h-8 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-(--text) px-3 sm:px-3.5 mono text-[9.5px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-(--bg) transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Wind aria-hidden="true" size={12} />
              Gust
            </button>

            <button
              type="button"
              onClick={handleTogglePreset}
              aria-pressed={preset === "raw"}
              className="inline-flex h-8.5 sm:h-8 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-2.5 sm:px-3 mono text-[9.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.14em] uppercase transition-colors hover:bg-(--bg-2) cursor-pointer whitespace-nowrap"
              style={{
                borderColor:
                  preset === "raw" ? "var(--accent)" : "var(--line)",
                background:
                  preset === "raw"
                    ? "color-mix(in srgb, var(--accent) 14%, var(--card))"
                    : "color-mix(in srgb, var(--card) 92%, transparent)",
                color: preset === "raw" ? "var(--accent)" : "var(--text)",
              }}
            >
              <SlidersHorizontal aria-hidden="true" size={11} />
              <span>
                <span className="hidden min-[360px]:inline">PID: </span>
                {preset === "tuned" ? "Tuned" : "Raw"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleImu}
              aria-pressed={showImu}
              className="inline-flex h-8.5 sm:h-8 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-2.5 sm:px-3 mono text-[9.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.14em] uppercase transition-colors hover:bg-(--bg-2) cursor-pointer whitespace-nowrap"
              style={{
                borderColor: showImu ? "var(--bd-green)" : "var(--line)",
                background: showImu
                  ? "color-mix(in srgb, var(--bd-green) 16%, var(--card))"
                  : "color-mix(in srgb, var(--card) 92%, transparent)",
                color: "var(--text)",
              }}
            >
              <Compass
                aria-hidden="true"
                size={11}
                style={{ color: showImu ? "var(--bd-green)" : undefined }}
              />
              <span>
                IMU<span className="hidden sm:inline"> Axes</span>
              </span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset 3D camera angle"
              title="Reset view"
              className="inline-flex h-8.5 w-8.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-(--bg-2) cursor-pointer"
              style={{
                borderColor: "var(--line)",
                background: "color-mix(in srgb, var(--card) 92%, transparent)",
              }}
            >
              <RotateCcw aria-hidden="true" size={12} />
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 mono text-[9px] tracking-[0.18em] uppercase text-(--text-2)">
            <span>Drag to orbit</span>
            <span aria-hidden="true">·</span>
            <span>Simulated physics</span>
          </div>
        </div>
      )}
    </div>
  );
}
