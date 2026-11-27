import { academy, academyFacts, academyStages } from "@/data/academy";
import { ArrowUpRight, ExternalLink } from "lucide-react";

const STAGE_CHIPS = ["BEG", "ADV", "CMP", "PRO", "EXP"];

const GATE_SPECS = [
  { label: "Pack", value: "GLFS v1", accent: false },
  { label: "Verify", value: "SHA-256", accent: true },
  { label: "Sync", value: "OAuth + D1", accent: false },
];

export default function Academy() {
  return (
    <section
      id="academy"
      aria-labelledby="academy-title"
      className="mx-auto max-w-330 px-6 lg:px-8 py-14 md:py-24 border-t"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="mono text-[11px] tracking-[0.2em] uppercase mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-(--text-2)">(04) — {academy.title}</span>
            <span
              className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px]"
              style={{ borderColor: "var(--line)", background: "var(--card)" }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#16C784] animate-pulse" />
              Live • Free • {academy.levels} Levels
            </span>
          </div>
          <h2
            id="academy-title"
            className="text-[36px] md:text-[60px] font-black tracking-[-0.04em] leading-[0.9]"
          >
            Deep dive into
            <br />
            <span className="text-(--bd-green)">Linux</span> by doing.
          </h2>
        </div>

        <div className="flex flex-col items-start gap-4 max-w-[38ch]">
          <p className="mono text-[12px] leading-normal text-(--text-2)">
            An OverTheWire Bandit-style wargame running GoLinux&apos;s Alpine
            3.21 WebAssembly VM. Swaps per-level GLFS overlays into{" "}
            <code>/root</code> in milliseconds with no VM reboot and server-gated
            progression.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={academy.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-5 rounded-full bg-(--text) text-(--bg) hover:opacity-90 transition inline-flex items-center gap-2 whitespace-nowrap mono text-[10px] tracking-widest uppercase"
            >
              Launch Academy <ExternalLink aria-hidden="true" size={12} />
            </a>
            <a
              href={academy.startUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-5 rounded-full border hover:bg-(--bg-2) transition inline-flex items-center gap-2 whitespace-nowrap mono text-[10px] tracking-widest uppercase"
              style={{ borderColor: "var(--line)" }}
            >
              Start Beginner <ArrowUpRight aria-hidden="true" size={13} />
            </a>
          </div>
        </div>
      </div>

      <div className="mt-10 md:mt-14 grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: simulated interactive wargame terminal */}
        <div
          data-pause=""
          aria-hidden="true"
          className="lg:col-span-7 rounded-[28px] border p-3 bg-[#0F0F0E]"
          style={{ borderColor: "var(--control-line)" }}
        >
          <div
            className="h-full w-full rounded-[20px] border overflow-hidden relative p-5 flex flex-col justify-between bg-[#161614]"
            style={{ borderColor: "var(--screen-line)" }}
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
              <div className="relative min-h-[176px] aspect-video lg:aspect-[21/9] overflow-hidden rounded-[12px] border border-[#2A2A26] bg-[#0F0F0E] px-2.5 py-6 flex items-center">
                <div
                  className="absolute inset-0 opacity-[0.07]"
                  style={{
                    backgroundImage:
                      "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                />

                <div className="relative z-10 grid w-full grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="hidden sm:flex sm:col-span-5 rounded-[8px] border border-[#2A2A26] bg-[#161614] p-2.5 flex-col justify-between">
                    <div>
                      <div className="mono text-[6.5px] tracking-wider uppercase text-white/60">
                        STAGE 02 · LVL 19
                      </div>
                      <div className="mt-1 text-[8.5px] sm:text-[9.5px] font-medium leading-snug text-white/90">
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

                  <div className="sm:col-span-7 rounded-[8px] border border-[#2A2A26] bg-[#121210] p-2.5 mono text-[7px] sm:text-[8px] leading-tight space-y-0.5 overflow-hidden">
                    <div className="aca-l1 truncate">
                      <span className="text-[#16C784]">root@academy</span>
                      <span className="text-white/50">:~# </span>
                      <span className="text-white/90">
                        find . -name &quot;.*&quot;
                      </span>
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
                      GLAC-7F2A-9C1E-GLFS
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
                <div className="col-span-3 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
                  <div className="flex justify-between mono text-[7px] text-white/70">
                    <span>Mastery stages</span>
                    <span>{academy.levels} levels</span>
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-1">
                    {STAGE_CHIPS.map((label, i) => (
                      <div
                        key={label}
                        className="rounded border border-[#2A2A26] bg-[#161614] p-1 text-center"
                      >
                        <div className="mono text-[6px] text-white/70">
                          {label}
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                          <div
                            className={`aca-bar-${i} h-full w-full origin-left rounded bg-[#16C784]`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="col-span-2 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
                  <div className="mono text-[7px] text-white/70">
                    Gate &amp; sync
                  </div>
                  <div className="mt-1.5 space-y-1 mono text-[7px] leading-3">
                    {GATE_SPECS.map((s) => (
                      <div key={s.label} className="flex justify-between">
                        <span className="text-white/60">{s.label}</span>
                        <span
                          className={
                            s.accent ? "text-[#16C784]" : "text-white/85"
                          }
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

        {/* Right: 5 mastery stages curriculum roadmap */}
        <div
          className="lg:col-span-5 rounded-[28px] border bg-(--card) p-6 md:p-7 flex flex-col justify-between"
          style={{ borderColor: "var(--control-line)" }}
        >
          <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: "var(--line)" }}>
            <span className="mono text-[10px] tracking-[0.2em] uppercase text-(--text-2)">
              Curriculum • {academy.stagesCount} Stages
            </span>
            <span className="mono text-[10px] tracking-[0.16em] uppercase text-(--bd-green)">
              {academy.levels} Levels
            </span>
          </div>

          <ol className="mt-4 space-y-2.5">
            {academyStages.map((stage) => (
              <li key={stage.id}>
                <a
                  href={stage.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-3 rounded-[16px] border p-3.5 transition-colors hover:bg-(--bg-2)"
                  style={{ borderColor: "var(--line)" }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono text-[10px] text-(--bd-green)">
                        {stage.order}
                      </span>
                      <h3 className="text-[14px] font-semibold leading-tight">
                        {stage.title}
                      </h3>
                      <span
                        className="mono rounded-full border px-2 py-0.5 text-[9px] tracking-[0.12em] uppercase text-(--text-2)"
                        style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
                      >
                        {stage.levels}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12px] leading-snug text-(--text-2)">
                      {stage.summary}
                    </p>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    size={14}
                    className="mt-0.5 shrink-0 text-(--text-2) transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                  />
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {academy.tags.map((tag) => (
          <span
            key={tag}
            className="mono text-[10px] tracking-[0.12em] uppercase px-2.5 py-1 rounded-full border"
            style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
          >
            {tag}
          </span>
        ))}
      </div>

      <dl
        className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 border-t pt-6"
        style={{ borderColor: "var(--line)" }}
      >
        {academyFacts.map((f) => (
          <div key={f.k}>
            <dt className="mono text-[10px] tracking-[0.2em] uppercase text-(--text-2)">
              {f.k}
            </dt>
            <dd className="mt-1 text-[15px] font-medium">{f.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
