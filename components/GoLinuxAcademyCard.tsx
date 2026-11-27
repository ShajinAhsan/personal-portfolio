import type { Project } from "@/data/projects";
import { ArrowRight } from "lucide-react";
import ProjectCard from "./ProjectCard";

const STAGES = [
  "Beginner",
  "Adv. Beginner",
  "Competent",
  "Proficient",
  "Expert",
];

const STAGE_CHIPS = ["BEG", "ADV", "CMP", "PRO", "EXP"];

const GATE_SPECS = [
  { label: "Pack", value: "GLFS v1", accent: false },
  { label: "Verify", value: "SHA-256", accent: true },
  { label: "Sync", value: "OAuth + D1", accent: false },
];

function GoLinuxAcademyPreview() {
  return (
    <div
      data-pause=""
      className="relative min-h-[220px] md:min-h-0 p-3 bg-[#0F0F0E] md:col-span-7 md:order-first"
      aria-hidden="true"
    >
      <div
        className="h-full w-full rounded-[20px] border overflow-hidden relative p-5 flex flex-col justify-between bg-[#161614]"
        style={{
          borderColor: "var(--screen-line)",
        }}
      >
        <div className="flex justify-between items-center mono text-[9px] tracking-widest uppercase text-white/70">
          <span>academy.golinux.app / wargame</span>
          <div className="flex gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF5F57]" />
            <span className="h-2 w-2 rounded-full bg-[#FFBD2E]" />
            <span className="h-2 w-2 rounded-full bg-[#28CA42]" />
          </div>
        </div>

        <div className="mt-5">
          {/* Split-pane wargame view: mission brief on left, live terminal solve on right */}
          <div className="relative min-h-[156px] aspect-video lg:aspect-[21/9] overflow-hidden rounded-[12px] border border-[#2A2A26] bg-[#0F0F0E] px-2.5 py-6 flex items-center">
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />

            <div className="relative z-10 grid w-full grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="hidden sm:flex sm:col-span-5 rounded-[8px] border border-[#2A2A26] bg-[#161614] p-2 flex-col justify-between">
                <div>
                  <div className="mono text-[6.5px] tracking-wider uppercase text-white/60">
                    STAGE 02 · LVL 19
                  </div>
                  <div className="mt-1 text-[8px] sm:text-[9px] font-medium leading-snug text-white/90">
                    Decode hidden vault key
                  </div>
                </div>
                <div className="relative mt-2 h-4 rounded border border-[#2A2A26] bg-[#0F0F0E] px-1.5 flex items-center mono text-[6.5px]">
                  <span className="aca-flag-wait absolute left-1.5 whitespace-nowrap text-white/60">
                    SUBMIT SECRET…
                  </span>
                  <span className="aca-flag-ok absolute left-1.5 whitespace-nowrap text-[#16C784]">
                    ✓ VERIFIED
                  </span>
                </div>
              </div>

              <div className="sm:col-span-7 rounded-[8px] border border-[#2A2A26] bg-[#121210] p-2 mono text-[7px] sm:text-[8px] leading-tight space-y-0.5 overflow-hidden">
                <div className="aca-l1 truncate">
                  <span className="text-[#16C784]">root@academy</span>
                  <span className="text-white/50">:~# </span>
                  <span className="text-white/90">find . -name &quot;.*&quot;</span>
                </div>
                <div className="aca-l2 text-white/70 truncate">
                  ./vault/.cipher.b64
                </div>
                <div className="aca-l3 truncate">
                  <span className="text-[#16C784]">root@academy</span>
                  <span className="text-white/50">:~# </span>
                  <span className="text-white/90">
                    base64 -d vault/.cipher.b64
                  </span>
                </div>
                <div
                  className="aca-l4 truncate"
                  style={{ color: "var(--accent-2)" }}
                >
                  GLX&#123;a9f2-glfs-verified&#125;
                </div>
                <div className="aca-l5 text-[#16C784] truncate">
                  [glfs] /root → l20.glfs (no reboot)
                </div>
              </div>
            </div>

            <div className="absolute left-2 top-2 flex items-center gap-1 mono text-[7px] text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16C784] animate-pulse" />{" "}
              GLFS OVERLAY • /root
            </div>
            <div className="absolute right-2 top-2 h-3 w-28 mono text-[7px]">
              <span className="aca-st-probe absolute right-0 top-0 whitespace-nowrap text-[#FFBD2E]">
                ● PROBING /root
              </span>
              <span
                className="aca-st-check absolute right-0 top-0 whitespace-nowrap"
                style={{ color: "var(--accent-2)" }}
              >
                ● SHA-256 CHECK
              </span>
              <span className="aca-st-ok absolute right-0 top-0 whitespace-nowrap text-[#16C784]">
                ● LEVEL UNLOCKED
              </span>
            </div>
            <div className="absolute bottom-2 left-2 mono text-[7px] text-white/70">
              PRIVATE R2 PACKS
            </div>
            <div className="absolute bottom-2 right-2 mono text-[7px] text-white/70">
              HMAC COOKIE
            </div>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-2">
            {/* 5 mastery stages across 42 levels */}
            <div className="col-span-3 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
              <div className="flex justify-between mono text-[7px] text-white/70">
                <span>Mastery stages</span>
                <span>42 levels</span>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {STAGE_CHIPS.map((label, i) => (
                  <div
                    key={label}
                    className="rounded border border-[#2A2A26] bg-[#161614] p-1 text-center"
                  >
                    <div className="mono text-[6px] text-white/70">{label}</div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                      <div
                        className={`aca-bar-${i} h-full w-full origin-left rounded bg-[#16C784]`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Server gating & cloud sync */}
            <div className="col-span-2 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
              <div className="mono text-[7px] text-white/70">Gate &amp; sync</div>
              <div className="mt-1.5 space-y-1 mono text-[7px] leading-3">
                {GATE_SPECS.map((s) => (
                  <div key={s.label} className="flex justify-between">
                    <span className="text-white/60">{s.label}</span>
                    <span
                      className={s.accent ? "text-[#16C784]" : "text-white/85"}
                    >
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 mono text-[8px] tracking-[0.2em] uppercase text-white/70">
          Simulated Wargame Session — Play Live at academy.golinux.app
        </div>
      </div>
    </div>
  );
}

function GoLinuxAcademyDetails() {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-1.5 mono text-[10px]">
      {STAGES.map((stage, i) => (
        <span key={stage} className="inline-flex items-center gap-1.5">
          {i > 0 && (
            <ArrowRight
              aria-hidden="true"
              className="text-(--text-2)"
              size={11}
            />
          )}
          <span
            className="rounded-full border px-2 py-0.5"
            style={{ borderColor: "var(--control-line)" }}
          >
            {stage}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function GoLinuxAcademyCard({
  project: p,
}: {
  project: Project;
}) {
  return (
    <ProjectCard
      project={p}
      preview={<GoLinuxAcademyPreview />}
      extra={<GoLinuxAcademyDetails />}
    />
  );
}
