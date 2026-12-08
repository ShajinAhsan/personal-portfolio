"use client";

import type { HeroLabHandle, LabViewPreset } from "@/lib/three/heroLab";
import {
  isWebGLAvailable,
  prefersReducedMotion,
  shouldSkipWebGL,
} from "@/lib/three/webgl";
import { Cpu, LampDesk, Monitor, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState, type ReactNode } from "react";

function HeroLabFallback() {
  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Schematic of an engineering workbench with Linux workstation, oscilloscope, ESP32 breadboard, soldering station, and overhanging desk lamp"
      className="h-full w-full"
    >
      <defs>
        <radialGradient id="lab-cone-full" cx="68%" cy="22%" r="55%">
          <stop offset="0%" stopColor="#ffbe76" stopOpacity="0.2" />
          <stop offset="55%" stopColor="#ffbe76" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#0a0b0a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="#0a0b0a" />
      <rect width="1280" height="720" fill="url(#lab-cone-full)" />
      {/* Right-aligned workbench schematic */}
      <g transform="translate(520, 120)">
        <polygon
          points="56,370 676,370 720,440 16,440"
          fill="#1e1713"
          stroke="#362c25"
          strokeWidth="1.5"
        />
        <polygon
          points="146,378 584,378 614,426 116,426"
          fill="#122320"
          stroke="#274b44"
          strokeWidth="1.2"
        />
        <rect
          x="112"
          y="186"
          width="226"
          height="130"
          rx="6"
          fill="#161817"
          stroke="#2f3331"
          strokeWidth="1.5"
        />
        <rect x="122" y="196" width="206" height="106" rx="3" fill="#090c0b" />
        <path
          d="M138 222 H214 M138 238 H246 M138 254 H196 M138 270 H234"
          stroke="#16c784"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M258 274 Q276 248 292 264 T318 258"
          fill="none"
          stroke="#e6ff55"
          strokeWidth="2"
        />
        <rect x="216" y="316" width="18" height="54" fill="#2d302e" />
        <rect
          x="382"
          y="224"
          width="168"
          height="108"
          rx="6"
          fill="#1c1f1e"
          stroke="#323735"
          strokeWidth="1.5"
        />
        <rect x="394" y="236" width="98" height="72" rx="3" fill="#06110e" />
        <path
          d="M398 272 Q416 242 434 272 T472 272 T488 272"
          fill="none"
          stroke="#22e39a"
          strokeWidth="2.2"
        />
        <rect
          x="334"
          y="386"
          width="124"
          height="28"
          rx="3"
          fill="#dcdad0"
          stroke="#666"
        />
        <rect x="348" y="378" width="52" height="16" rx="2" fill="#064e3b" />
        <circle cx="390" cy="383" r="3" fill="#16c784" />
        <path
          d="M84 368 L130 212 L346 132"
          fill="none"
          stroke="#3b3e3c"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon
          points="334,126 398,126 416,162 316,162"
          fill="#1c1d1c"
          stroke="#d4aa54"
          strokeWidth="1.5"
        />
        <circle cx="366" cy="162" r="8" fill="#ffe1b0" />
      </g>
    </svg>
  );
}

const PRESET_BUTTONS: ReadonlyArray<{
  id: LabViewPreset;
  label: string;
  icon: "overview" | "esp32" | "workstation";
}> = [
  { id: "overview", label: "Bench", icon: "overview" },
  { id: "esp32", label: "ESP32", icon: "esp32" },
  { id: "workstation", label: "Linux", icon: "workstation" },
];

export default function HeroLab3D({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HeroLabHandle | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [lampOn, setLampOn] = useState(true);
  const [preset, setPreset] = useState<LabViewPreset>("overview");

  const { resolvedTheme } = useTheme();

  useEffect(() => {
    handleRef.current?.setDark(resolvedTheme === "dark");
  }, [resolvedTheme]);

  useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!root || !host) return;
    if (prefersReducedMotion() || shouldSkipWebGL() || !isWebGLAvailable()) {
      return;
    }

    let cancelled = false;
    let inView = true;

    const syncActive = () => {
      handleRef.current?.setActive(inView && !document.hidden);
    };

    const mount = async () => {
      try {
        const { mountHeroLab } = await import("@/lib/three/heroLab");
        if (cancelled) return;
        const handle = mountHeroLab(host, {
          onReady: () => {
            if (!cancelled) setWebglReady(true);
          },
          onLampChange: (on) => {
            if (!cancelled) setLampOn(on);
          },
        });
        handleRef.current = handle;
        handle.setDark(document.documentElement.classList.contains("dark"));
        handle.setActive(inView && !document.hidden);
      } catch {
        // Keep schematic SVG fallback intact if WebGL fails
      }
    };

    void mount();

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
      visObserver.disconnect();
      document.removeEventListener("visibilitychange", syncActive);
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  const handleToggleLamp = () => {
    handleRef.current?.toggleLamp();
  };

  const handleSelectPreset = (next: LabViewPreset) => {
    setPreset(next);
    handleRef.current?.setViewPreset(next);
  };

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="relative w-full min-h-[calc(100svh-4rem)] overflow-hidden border-b bg-[#0A0B0A] text-[#F5F4EF] select-none"
      style={{ borderColor: "var(--line)" }}
    >
      {/* Full-bleed studio backdrop gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background: lampOn
            ? "radial-gradient(ellipse 65% 70% at 68% 36%, rgba(255, 190, 118, 0.14), rgba(10, 11, 10, 0.98) 72%)"
            : "radial-gradient(ellipse 60% 65% at 62% 46%, rgba(22, 199, 132, 0.12), rgba(8, 9, 9, 0.99) 74%)",
        }}
      />

      {/* Full-screen Interactive 3D Lab Stage */}
      <div className="absolute inset-0 z-0">
        {!webglReady && (
          <div className="absolute inset-0">
            <HeroLabFallback />
          </div>
        )}

        <div
          ref={hostRef}
          role="img"
          aria-label="Full-screen interactive 3D hardware and Linux engineering workbench with glowing monitor, oscilloscope, ESP32 breadboard, multimeter, soldering station, and flickering dim desk lamp. Drag anywhere to orbit or toggle the lamp."
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            webglReady ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        />
      </div>

      {/* Subtle directional contrast scrims (zero box borders, keeps left/top typography crisp) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(10, 11, 10, 0.94) 0%, rgba(10, 11, 10, 0.72) 28%, rgba(10, 11, 10, 0.18) 50%, rgba(10, 11, 10, 0) 68%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(10, 11, 10, 0.94) 0%, rgba(10, 11, 10, 0.74) 38%, rgba(10, 11, 10, 0.12) 64%, rgba(10, 11, 10, 0.55) 100%)",
        }}
      />

      {/* Foreground Hero Content + Floating Lab HUD (pointer-events-none so open canvas stays draggable!) */}
      <div className="pointer-events-none relative z-20 mx-auto flex min-h-[calc(100svh-4rem)] max-w-330 flex-col justify-between px-6 lg:px-8 py-7 md:py-10">
        {/* Top Metadata + Live Lamp Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-[#121413]/90 px-3.5 py-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: "#0aa07a" }}
              />
              <span className="mono text-[10px] tracking-[0.18em] uppercase text-white/90">
                Chittagong, BD — 22°21&apos;N
              </span>
            </div>
            <span className="hidden sm:inline mono text-[10px] tracking-[0.18em] uppercase text-white/55">
              Hardware &amp; Systems Lab / 01
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-[#121413]/90 px-3 py-1.5">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: lampOn ? "#ffbe76" : "#16c784" }}
            />
            <span className="mono text-[9.5px] tracking-[0.16em] uppercase text-white/85 whitespace-nowrap">
              {lampOn ? "Dim Lamp On" : "Night Lab Mode"}
            </span>
          </div>
        </div>

        {/* Hero Typography (left-anchored on desktop, top-anchored on mobile) */}
        <div className="my-auto pt-8 pb-44 sm:pb-52 lg:py-12 lg:max-w-[520px]">
          {children}
        </div>

        {/* Bottom Floating Lab Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 sm:gap-1.5 rounded-2xl sm:rounded-full border border-white/12 bg-[#101211]/92 p-1 sm:p-1.5">
            <button
              type="button"
              onClick={handleToggleLamp}
              disabled={!webglReady}
              aria-pressed={lampOn}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 sm:px-3 mono text-[9px] sm:text-[9.5px] tracking-[0.1em] sm:tracking-[0.14em] uppercase transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
              style={{
                borderColor: lampOn
                  ? "rgba(255, 190, 118, 0.45)"
                  : "rgba(255, 255, 255, 0.14)",
                background: lampOn
                  ? "rgba(255, 190, 118, 0.16)"
                  : "rgba(255, 255, 255, 0.04)",
                color: lampOn ? "#ffcf94" : "rgba(255, 255, 255, 0.8)",
              }}
            >
              <LampDesk aria-hidden="true" size={12} />
              Lamp: {lampOn ? "On" : "Off"}
            </button>

            {PRESET_BUTTONS.map((btn) => {
              const active = preset === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleSelectPreset(btn.id)}
                  disabled={!webglReady}
                  aria-pressed={active}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 mono text-[9.5px] tracking-[0.12em] uppercase transition-colors cursor-pointer disabled:opacity-40"
                  style={{
                    borderColor: active
                      ? "rgba(22, 199, 132, 0.48)"
                      : "transparent",
                    background: active
                      ? "rgba(22, 199, 132, 0.16)"
                      : "transparent",
                    color: active ? "#6ee7b7" : "rgba(255, 255, 255, 0.72)",
                  }}
                >
                  {btn.icon === "overview" && (
                    <RotateCcw aria-hidden="true" size={11} />
                  )}
                  {btn.icon === "esp32" && <Cpu aria-hidden="true" size={11} />}
                  {btn.icon === "workstation" && (
                    <Monitor aria-hidden="true" size={11} />
                  )}
                  {btn.label}
                </button>
              );
            })}
          </div>

          <span className="hidden md:inline rounded-full border border-white/10 bg-[#101211]/85 px-3 py-1.5 mono text-[9px] tracking-[0.16em] uppercase text-white/55">
            Drag anywhere to orbit · Double-click lamp
          </span>
        </div>
      </div>
    </section>
  );
}
