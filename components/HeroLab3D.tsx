"use client";

import type { HeroLabHandle, LabViewPreset } from "@/lib/three/heroLab";
import {
  isWebGLAvailable,
  prefersReducedMotion,
  shouldSkipWebGL,
} from "@/lib/three/webgl";
import { Cpu, LampDesk, Monitor, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

function HeroLabFallback() {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label="Schematic of an engineering workbench with Linux workstation, oscilloscope, ESP32 breadboard, soldering station, and overhanging desk lamp"
      className="h-full w-full"
    >
      <defs>
        <radialGradient id="lab-cone" cx="50%" cy="18%" r="65%">
          <stop offset="0%" stopColor="#ffbe76" stopOpacity="0.22" />
          <stop offset="60%" stopColor="#ffbe76" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0c0d0c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="440" fill="#0c0d0c" />
      <rect width="640" height="440" fill="url(#lab-cone)" />
      {/* Desk slab */}
      <polygon
        points="68,312 572,312 610,368 30,368"
        fill="#1e1713"
        stroke="#362c25"
        strokeWidth="1.5"
      />
      {/* ESD Mat */}
      <polygon
        points="146,318 500,318 524,356 122,356"
        fill="#122320"
        stroke="#274b44"
        strokeWidth="1.2"
      />
      {/* Monitor */}
      <rect
        x="116"
        y="156"
        width="196"
        height="112"
        rx="6"
        fill="#161817"
        stroke="#2f3331"
        strokeWidth="1.5"
      />
      <rect x="124" y="164" width="180" height="92" rx="3" fill="#090c0b" />
      <path
        d="M138 186 H204 M138 200 H232 M138 214 H188 M138 228 H220"
        stroke="#16c784"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M242 232 Q258 210 272 224 T294 218"
        fill="none"
        stroke="#e6ff55"
        strokeWidth="1.8"
      />
      <rect x="206" y="268" width="16" height="44" fill="#2d302e" />
      {/* Oscilloscope */}
      <rect
        x="348"
        y="188"
        width="144"
        height="94"
        rx="6"
        fill="#1c1f1e"
        stroke="#323735"
        strokeWidth="1.5"
      />
      <rect x="358" y="198" width="84" height="62" rx="3" fill="#06110e" />
      <path
        d="M362 229 Q378 204 394 229 T426 229 T438 229"
        fill="none"
        stroke="#22e39a"
        strokeWidth="2"
      />
      <circle cx="464" cy="214" r="7" fill="#464b49" />
      <circle cx="464" cy="236" r="7" fill="#464b49" />
      <circle cx="464" cy="256" r="5" fill="#d4aa54" />
      {/* ESP32 Breadboard */}
      <rect
        x="306"
        y="324"
        width="104"
        height="24"
        rx="3"
        fill="#dcdad0"
        stroke="#666"
      />
      <rect x="318" y="318" width="44" height="14" rx="2" fill="#064e3b" />
      <rect x="322" y="314" width="16" height="8" rx="1" fill="#9ea4aa" />
      <circle cx="354" cy="322" r="2.5" fill="#16c784" />
      {/* Desk Lamp */}
      <path
        d="M94 310 L132 178 L272 118"
        fill="none"
        stroke="#3b3e3c"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points="262,112 316,112 332,142 246,142"
        fill="#1c1d1c"
        stroke="#d4aa54"
        strokeWidth="1.4"
      />
      <circle cx="289" cy="142" r="7" fill="#ffe1b0" />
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

export default function HeroLab3D() {
  const rootRef = useRef<HTMLDivElement>(null);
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
    <div
      ref={rootRef}
      className="relative w-full overflow-hidden rounded-[24px] md:rounded-[28px] border select-none bg-[#0C0D0C] text-[#F2F2ED] shadow-[0_24px_64px_-24px_rgba(0,0,0,0.42)]"
      style={{ borderColor: "var(--line)" }}
    >
      {/* Ambient studio radial backdrop inside the dark lab chamber */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: lampOn
            ? "radial-gradient(ellipse 72% 62% at 50% 24%, rgba(255, 190, 118, 0.14), rgba(12, 13, 12, 0.96) 72%)"
            : "radial-gradient(ellipse 68% 60% at 38% 42%, rgba(22, 199, 132, 0.12), rgba(9, 10, 10, 0.98) 74%)",
        }}
      />

      {/* Top Lab Status Strip */}
      <div className="pointer-events-none relative z-10 flex items-center justify-between gap-2 px-4 pt-3.5 sm:px-5 sm:pt-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#141615]/92 px-2.5 py-1">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: lampOn ? "#ffbe76" : "#16c784" }}
          />
          <span className="mono text-[9.5px] tracking-[0.16em] uppercase text-white/85 whitespace-nowrap">
            {lampOn ? "Workbench · Dim Lamp On" : "Workbench · Night Mode"}
          </span>
        </div>

        <span className="hidden sm:inline mono text-[9px] tracking-[0.16em] uppercase text-white/50">
          ESP32 · Scope · Alpine
        </span>
      </div>

      {/* 3D Interactive Workbench Viewport */}
      <div className="relative w-full aspect-[4/3] sm:aspect-[16/11] lg:aspect-[16/11.5]">
        {!webglReady && (
          <div className="absolute inset-0">
            <HeroLabFallback />
          </div>
        )}

        <div
          ref={hostRef}
          role="img"
          aria-label="Interactive 3D hardware and Linux engineering workbench with glowing monitor, oscilloscope, ESP32 breadboard, multimeter, soldering station, and flickering dim desk lamp. Drag to orbit or toggle the lamp."
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            webglReady ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        />
      </div>

      {/* Interactive Lab Controls Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#101211]/95 px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleLamp}
            disabled={!webglReady}
            aria-pressed={lampOn}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 mono text-[9.5px] tracking-[0.14em] uppercase transition-colors cursor-pointer disabled:opacity-40"
            style={{
              borderColor: lampOn
                ? "rgba(255, 190, 118, 0.45)"
                : "rgba(255, 255, 255, 0.14)",
              background: lampOn
                ? "rgba(255, 190, 118, 0.14)"
                : "rgba(255, 255, 255, 0.04)",
              color: lampOn ? "#ffcf94" : "rgba(255, 255, 255, 0.78)",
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
                    : "rgba(255, 255, 255, 0.12)",
                  background: active
                    ? "rgba(22, 199, 132, 0.14)"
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

        <span className="hidden xl:inline mono text-[9px] tracking-[0.16em] uppercase text-white/45">
          Drag to orbit · Double-click lamp
        </span>
      </div>
    </div>
  );
}
