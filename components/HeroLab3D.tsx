"use client";

import type { HeroLabHandle } from "@/lib/three/heroLab";
import {
  isWebGLAvailable,
  prefersReducedMotion,
  shouldSkipWebGL,
} from "@/lib/three/webgl";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState, type ReactNode } from "react";

function HeroLabFallback() {
  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Engineering workbench with Linux workstation, oscilloscope, ESP32 breadboard, soldering station, and overhanging desk lamp"
      className="h-full w-full"
    >
      <defs>
        <radialGradient id="lab-cone-full" cx="72%" cy="22%" r="52%">
          <stop offset="0%" stopColor="#ffbe76" stopOpacity="0.2" />
          <stop offset="55%" stopColor="#ffbe76" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#080908" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="#080908" />
      <rect width="1280" height="720" fill="url(#lab-cone-full)" />
      <g transform="translate(580, 120)">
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

export default function HeroLab3D({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const warmBackdropRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HeroLabHandle | null>(null);

  const [webglReady, setWebglReady] = useState(false);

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
            if (!cancelled && warmBackdropRef.current) {
              // Compositor-only opacity swap: 0 React re-renders and 0 full-viewport gradient repaints
              warmBackdropRef.current.style.opacity = on ? "1" : "0";
            }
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

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="relative w-full min-h-[calc(100svh-4rem)] overflow-hidden border-b bg-[#080908] text-[#FAFAFA] select-none"
      style={{ borderColor: "var(--line)" }}
    >
      {/* Full-bleed studio backdrop gradients (composited opacity cross-fade on lamp toggle) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 58% 64% at 68% 46%, rgba(22, 199, 132, 0.12), rgba(7, 8, 8, 0.99) 72%)",
        }}
      />
      <div
        ref={warmBackdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 motion-reduce:transition-none"
        style={{
          opacity: 1,
          background:
            "radial-gradient(ellipse 62% 68% at 72% 36%, rgba(255, 190, 118, 0.14), rgba(8, 9, 8, 0.98) 70%)",
        }}
      />

      {/* Full-screen Interactive 3D Lab Stage (drag to orbit, double-click for lamp) */}
      <div className="absolute inset-0 z-0">
        {!webglReady && (
          <div className="absolute inset-0">
            <HeroLabFallback />
          </div>
        )}

        <div
          ref={hostRef}
          role="img"
          aria-label="Full-screen interactive 3D hardware and Linux engineering workbench with glowing monitor, oscilloscope, ESP32 breadboard, multimeter, soldering station, and flickering dim desk lamp."
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            webglReady ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        />
      </div>

      {/* Clean high-contrast readability scrims so typography pops effortlessly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(8, 9, 8, 0.98) 0%, rgba(8, 9, 8, 0.92) 30%, rgba(8, 9, 8, 0.45) 48%, rgba(8, 9, 8, 0) 68%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 lg:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(8, 9, 8, 0.99) 0%, rgba(8, 9, 8, 0.96) 46%, rgba(8, 9, 8, 0.48) 62%, rgba(8, 9, 8, 0) 78%)",
        }}
      />

      {/* Clean Foreground Typography (zero pills, zero clutter, full-canvas drag intact) */}
      <div className="pointer-events-none relative z-20 mx-auto flex min-h-[calc(100svh-4rem)] max-w-330 items-start lg:items-center px-6 lg:px-8 pt-14 pb-64 sm:pt-16 sm:pb-72 lg:py-16">
        <div className="max-w-[490px]">{children}</div>
      </div>
    </section>
  );
}
