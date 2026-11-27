import type { Project } from "@/data/projects";
import { ArrowRight } from "lucide-react";
import ProjectCard from "./ProjectCard";

const PIPELINE = ["Snapshot", "v86 WASM", "virtio-console", "OPFS"];

const SPECS = [
  { label: "RAM", value: "128 MB", accent: false },
  { label: "Boot", value: "< 1s", accent: true },
  { label: "Disk", value: "1 GiB", accent: false },
];

function GoLinuxPreview() {
  return (
    <div
      data-pause=""
      className="relative min-w-0 min-h-[220px] md:min-h-0 p-3 bg-[#0F0F0E] md:col-span-7 md:order-first"
      aria-hidden="true"
    >
      <div
        className="h-full w-full min-w-0 rounded-[20px] border overflow-hidden relative p-3.5 sm:p-5 flex flex-col justify-between bg-[#161614]"
        style={{
          borderColor: "var(--screen-line)",
        }}
      >
        <div className="flex justify-between items-center gap-2 mono text-[9px] tracking-widest uppercase text-white/70">
          <span className="min-w-0 truncate">terminal.golinux.app / hvc0</span>
          <div className="flex gap-1.5 shrink-0">
            <span className="h-2 w-2 rounded-full bg-[#FF5F57]" />
            <span className="h-2 w-2 rounded-full bg-[#FFBD2E]" />
            <span className="h-2 w-2 rounded-full bg-[#28CA42]" />
          </div>
        </div>

        <div className="mt-5 min-w-0">
          {/* Terminal viewport: snapshot wake, C compile via TinyCC, and disk layout */}
          <div className="relative min-h-[144px] aspect-video lg:aspect-[21/9] overflow-hidden rounded-[12px] border border-[#2A2A26] bg-[#0F0F0E]">
            <div
              className="absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />

            <div className="absolute inset-x-2.5 top-1/2 -translate-y-1/2 z-10 space-y-1 mono text-[6.5px] sm:text-[8px] leading-tight">
              <div className="glx-l1 text-white/60 truncate">
                [vm] snapshot restored (9.1 MiB zstd → 128 MB RAM) · 0.7s
              </div>
              <div className="glx-l2 truncate">
                <span className="text-[#16C784]">root@golinux</span>
                <span className="text-white/50">:~# </span>
                <span className="text-white/90">tcc -run hello.c</span>
              </div>
              <div
                className="glx-l3 truncate"
                style={{ color: "var(--accent-2)" }}
              >
                Hello from Alpine Linux inside WebAssembly!
              </div>
              <div className="glx-l4 truncate">
                <span className="text-[#16C784]">root@golinux</span>
                <span className="text-white/50">:~# </span>
                <span className="text-white/90">
                  uname -sr &amp;&amp; lsblk -no SIZE /dev/vda
                </span>
              </div>
              <div className="glx-l5 text-white/75 truncate">
                Linux 6.12-virt · 1G ext4 (121 .pack bundles)
              </div>
            </div>

            <div className="absolute left-2 top-2 flex items-center gap-1 mono text-[7px] text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16C784] animate-pulse" />
              <span>
                ALPINE<span className="hidden sm:inline"> 3.21</span> • v86
                <span className="hidden sm:inline"> WASM</span>
              </span>
            </div>
            <div className="absolute right-2 top-2 h-3 w-24 sm:w-28 mono text-[7px]">
              <span className="glx-st-boot absolute right-0 top-0 whitespace-nowrap text-[#FFBD2E]">
                ● RESTORING
              </span>
              <span
                className="glx-st-pack absolute right-0 top-0 whitespace-nowrap"
                style={{ color: "var(--accent-2)" }}
              >
                ● PAGING .PACK
              </span>
              <span className="glx-st-ready absolute right-0 top-0 whitespace-nowrap text-[#16C784]">
                ● READY (&lt;1s)
              </span>
            </div>
            <div className="absolute bottom-2 left-2 mono text-[7px] text-white/70">
              ZERO BACKEND
              <span className="hidden sm:inline"> • OFFLINE PWA</span>
            </div>
            <div className="glx-opfs absolute bottom-2 right-2 mono text-[7px] text-[#16C784]">
              OPFS SYNCED
            </div>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-2">
            {/* Client-side data path: R2 bundles → Service Worker → v86 → OPFS */}
            <div className="col-span-3 min-w-0 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
              <div className="flex justify-between gap-1 mono text-[7px] text-white/70">
                <span>Data path</span>
                <span className="hidden sm:inline-flex items-center gap-0.5">
                  R2 <ArrowRight aria-hidden="true" size={8} /> SW{" "}
                  <ArrowRight aria-hidden="true" size={8} /> v86{" "}
                  <ArrowRight aria-hidden="true" size={8} /> OPFS
                </span>
              </div>
              <svg viewBox="0 0 240 42" className="mt-2 h-9 w-full">
                {/* Base tracks */}
                <line
                  x1="34"
                  y1="21"
                  x2="74"
                  y2="21"
                  stroke="#3A3A34"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="100"
                  y1="21"
                  x2="140"
                  y2="21"
                  stroke="#3A3A34"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="166"
                  y1="21"
                  x2="206"
                  y2="21"
                  stroke="#3A3A34"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Animated signal draws */}
                <line
                  x1="34"
                  y1="21"
                  x2="74"
                  y2="21"
                  pathLength={100}
                  className="glx-wire-1"
                  stroke="#FFBD2E"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="100"
                  y1="21"
                  x2="140"
                  y2="21"
                  pathLength={100}
                  className="glx-wire-2"
                  strokeWidth="2"
                  strokeLinecap="round"
                  style={{ stroke: "var(--accent-2)" }}
                />
                <line
                  x1="166"
                  y1="21"
                  x2="206"
                  y2="21"
                  pathLength={100}
                  className="glx-wire-3"
                  stroke="#16C784"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Nodes */}
                {[
                  { x: 4, label: "R2", stroke: "#3A3A34" },
                  { x: 74, label: "SW", stroke: "#4F8FE0" },
                  { x: 140, label: "v86", stroke: "#8A909A" },
                  { x: 206, label: "OPFS", stroke: "#16C784" },
                ].map((n) => (
                  <g key={n.label}>
                    <rect
                      x={n.x}
                      y="9"
                      width="30"
                      height="24"
                      rx="5"
                      fill="#161614"
                      stroke={n.stroke}
                      strokeWidth="1"
                    />
                    <text
                      x={n.x + 15}
                      y="23.5"
                      textAnchor="middle"
                      className="mono"
                      fontSize="6.5"
                      fill="#E5E7EB"
                    >
                      {n.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* VM resource specs */}
            <div className="col-span-2 min-w-0 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
              <div className="mono text-[7px] text-white/70">VM specs</div>
              <div className="mt-1.5 space-y-1 mono text-[6.5px] sm:text-[7px] leading-3">
                {SPECS.map((s) => (
                  <div key={s.label} className="flex justify-between gap-1">
                    <span className="text-white/60">{s.label}</span>
                    <span
                      className={`whitespace-nowrap ${s.accent ? "text-[#16C784]" : "text-white/85"}`}
                    >
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                <div
                  className="glx-ram-bar h-full w-full origin-left rounded"
                  style={{ background: "var(--accent-2)" }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 mono text-[8px] tracking-[0.2em] uppercase text-white/70">
          Simulated Boot Sequence — Live VM at terminal.golinux.app
        </div>
      </div>
    </div>
  );
}

function GoLinuxDetails() {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-1.5 mono text-[10px]">
      {PIPELINE.map((step, i) => (
        <span key={step} className="inline-flex items-center gap-1.5">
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
            {step}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function GoLinuxCard({ project: p }: { project: Project }) {
  return (
    <ProjectCard
      project={p}
      preview={<GoLinuxPreview />}
      extra={<GoLinuxDetails />}
    />
  );
}
