"use client";

import { Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const DOOM_TRACK_URL = "/audio/back-in-black-riff.m4a";

/**
 * Exact inline Marvel red-block logo button.
 * Clicking blacks out the whole screen like Dr. Doom arriving,
 * plays the pre-rendered Back in Black riff via hardware-decoded <audio>,
 * and reveals the Secret Wars message.
 */
export default function MarvelEasterEgg() {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  }, []);

  const closeOverlay = useCallback(() => {
    stopAudio();
    setOpen(false);
    setMuted(false);
    setPlaying(false);
    window.requestAnimationFrame(() => {
      triggerBtnRef.current?.focus({ preventScroll: true });
    });
  }, [stopAudio]);

  const triggerDoomArrival = () => {
    const el = audioRef.current;
    if (el) {
      el.muted = false;
      el.volume = 0.85;
      el.currentTime = 0;
      void el.play().catch(() => {});
    }
    setMuted(false);
    setOpen(true);
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (el && el.paused) {
      el.muted = false;
      void el.play().catch(() => {});
      setMuted(false);
      return;
    }
    setMuted((prev) => {
      const next = !prev;
      if (el) el.muted = next;
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeOverlay();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeOverlay]);

  // Safety cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  return (
    <>
      <audio
        ref={audioRef}
        src={DOOM_TRACK_URL}
        loop
        preload="none"
        playsInline
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        aria-hidden="true"
      />
      <button
        ref={triggerBtnRef}
        type="button"
        onClick={triggerDoomArrival}
        aria-label="Marvel"
        title="Click if you dare"
        className="group relative inline-flex align-middle -translate-y-[1px] mx-0.5 py-1 -my-1 cursor-pointer rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EC1D24] transition-transform duration-150 hover:scale-[1.06] active:scale-[0.96] motion-reduce:transition-none"
      >
        <svg
          viewBox="0 0 156 60"
          className="h-[1.22em] w-auto block shadow-[0_1px_5px_rgba(236,29,36,0.4)] transition-shadow duration-150 group-hover:shadow-[0_0_12px_rgba(236,29,36,0.65)]"
          aria-hidden="true"
        >
          <rect width="156" height="60" fill="#EC1D24" />
          {/* Exact condensed MARVEL vector letterforms (font-independent across all OS/browsers) */}
          <g fill="#FFFFFF" fillRule="evenodd">
            <path d="M7 6 H14 L20 28 L26 6 H33 V54 H27 V22 L21.5 42 H18.5 L13 22 V54 H7 Z" />
            <path d="M42 6 H50 L57 54 H50 L48.7 43 H43.3 L42 54 H35 Z M44 37 H48 L46 18 Z" />
            <path d="M59 6 H73 C78.5 6 81 9.5 81 17 V23 C81 28.5 79 31.5 75.5 32.8 L81.5 54 H74 L69 34 H66 V54 H59 Z M66 12 V28 H71.5 C73.5 28 74.5 26.5 74.5 23.5 V16.5 C74.5 13.5 73.5 12 71.5 12 Z" />
            <path d="M82 6 H89.2 L93 38 L96.8 6 H104 L97 54 H89 Z" />
            <path d="M106 6 H125 V13 H113 V26 H123 V33 H113 V47 H125.5 V54 H106 Z" />
            <path d="M128 6 H135.5 V47 H149 V54 H128 Z" />
          </g>
        </svg>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doom-secret-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeOverlay();
            }}
            className="doom-overlay fixed inset-0 z-[200] flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-[#020302] px-5 py-6 text-[#F5F4EF] select-none cursor-pointer"
          >
            {/* Atmospheric Dr. Doom emerald mist & arrival flash (clipped inside inset-0 wrapper) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div
                className="doom-mist absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse 68% 58% at 50% 54%, rgba(16, 138, 82, 0.24) 0%, rgba(0, 74, 42, 0.14) 38%, rgba(2, 3, 2, 0.96) 74%)",
                }}
              />
              <div
                className="doom-flash absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 50% 42%, rgba(52, 211, 153, 0.26), transparent 62%)",
                }}
              />
            </div>

            {/* Subtle metallic Doom mask silhouette watermark behind text */}
            <svg
              aria-hidden="true"
              viewBox="0 0 240 280"
              className="doom-mask pointer-events-none absolute h-[58vh] max-h-[380px] w-auto opacity-[0.11]"
            >
              {/* Hood */}
              <path
                d="M120 14 C56 14, 24 72, 20 156 L36 254 C68 232, 90 220, 120 220 C150 220, 172 232, 204 254 L220 156 C216 72, 184 14, 120 14 Z"
                fill="none"
                stroke="#16C784"
                strokeWidth="2.5"
              />
              {/* Iron mask face */}
              <path
                d="M120 52 C86 52, 68 84, 68 134 C68 176, 88 214, 120 224 C152 214, 172 176, 172 134 C172 84, 154 52, 120 52 Z"
                fill="#07130E"
                stroke="#22C55E"
                strokeWidth="2"
              />
              {/* Glowing Doom eyes */}
              <path
                d="M84 126 L110 134 L88 138 Z"
                fill="#34D399"
              />
              <path
                d="M156 126 L130 134 L152 138 Z"
                fill="#34D399"
              />
              {/* Mouth grille */}
              <rect
                x="96"
                y="174"
                width="48"
                height="20"
                rx="4"
                fill="none"
                stroke="#16C784"
                strokeWidth="1.6"
              />
              <line x1="108" y1="174" x2="108" y2="194" stroke="#16C784" strokeWidth="1.4" />
              <line x1="120" y1="174" x2="120" y2="194" stroke="#16C784" strokeWidth="1.4" />
              <line x1="132" y1="174" x2="132" y2="194" stroke="#16C784" strokeWidth="1.4" />
            </svg>

            {/* Top controls (safe-area friendly on notched phones through 4K desktop) */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 sm:gap-3 px-3.5 pt-[max(1rem,env(safe-area-inset-top))] pb-4 sm:px-7 sm:pt-[max(1.5rem,env(safe-area-inset-top))]">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted || !playing ? "Play or unmute music" : "Mute music"}
                className="pointer-events-auto inline-flex min-w-0 items-center gap-2 rounded-full border border-emerald-500/25 bg-black/65 px-2.5 sm:px-3 py-1.5 backdrop-blur-md transition hover:border-emerald-400/55 cursor-pointer"
              >
                <span className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                  <span
                    className={`doom-eq-1 w-[2.5px] rounded-full bg-emerald-400 transition-opacity ${
                      muted || !playing ? "opacity-30 [animation-play-state:paused]" : ""
                    }`}
                  />
                  <span
                    className={`doom-eq-2 w-[2.5px] rounded-full bg-emerald-400 transition-opacity ${
                      muted || !playing ? "opacity-30 [animation-play-state:paused]" : ""
                    }`}
                  />
                  <span
                    className={`doom-eq-3 w-[2.5px] rounded-full bg-emerald-400 transition-opacity ${
                      muted || !playing ? "opacity-30 [animation-play-state:paused]" : ""
                    }`}
                  />
                </span>
                <span className="mono truncate text-[9.5px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.14em] text-emerald-300/90">
                  {muted ? "Muted" : "Back in Black · Riff"}
                </span>
              </button>

              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute music" : "Mute music"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white/85 transition hover:border-emerald-400/50 hover:text-white cursor-pointer"
                >
                  {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeOverlay}
                  aria-label="Close Secret Wars scene"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 sm:px-4 mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-white/85 transition hover:border-white/40 hover:text-white cursor-pointer"
                >
                  <X size={15} />
                  <span className="hidden sm:inline">Exit</span>
                </button>
              </div>
            </div>

            {/* Centerpiece Cinematic Post-Credits Reveal */}
            <div className="doom-content pointer-events-none relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center px-2">
              <div className="mb-4 sm:mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/35 px-3.5 py-1 mono text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                Incoming Signal · Doomsday
              </div>

              <h2
                id="doom-secret-title"
                className="font-black tracking-[-0.03em] leading-[1.06] text-[clamp(1.75rem,6.4vw,4.25rem)] text-white drop-shadow-[0_6px_32px_rgba(16,185,129,0.28)]"
              >
                Tony Stark will be back in{" "}
                <span className="bg-linear-to-b from-emerald-300 via-emerald-400 to-emerald-600 bg-clip-text text-transparent">
                  Secret Wars
                </span>{" "}
                <span className="inline-block text-white/90">hehe</span>
              </h2>

              <div className="mt-6 sm:mt-8 h-px w-24 sm:w-32 bg-linear-to-r from-transparent via-emerald-400/70 to-transparent" />

              <p className="mt-4 mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-white/55">
                Tap anywhere or press ESC to return
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
