import { academy, academyMetrics, academyPillars } from "@/data/academy";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

export default function Academy() {
  return (
    <section
      id="academy"
      aria-labelledby="academy-title"
      className="mx-auto max-w-330 px-6 lg:px-8 py-14 md:py-24 border-t"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="grid grid-cols-12 gap-y-8 md:gap-x-8">
        <div className="col-span-12 md:col-span-3 min-w-0">
          <div className="md:sticky md:top-23 flex flex-col gap-4">
            <div className="mono text-[11px] tracking-[0.2em] uppercase text-(--text-2)">
              (04) — {academy.title}
            </div>
            <div
              className="h-px w-12"
              style={{ background: "var(--line-strong)" }}
            />
            <div className="mono text-[11px] leading-[1.65] text-(--text-2) space-y-1.5">
              <div className="font-medium text-(--text)">{academy.role}</div>
              <div>Interactive Linux Education</div>
              <div className="inline-flex items-center gap-2 pt-1">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#16C784]"
                />
                <span>Live · {academy.domain}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-12 md:col-span-9 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 min-w-0">
              <p className="mono text-[10px] tracking-[0.2em] uppercase text-(--bd-green)">
                Founded by Shajin Ahsan Shuvo
              </p>

              <h2
                id="academy-title"
                className="mt-3 text-[32px] md:text-[46px] font-bold tracking-[-0.03em] leading-[1.02] max-w-[18ch]"
              >
                Teaching Linux through practice, directly in the browser.
              </h2>

              <div className="mt-6 max-w-[54ch] space-y-4 text-[15px] leading-[1.75] text-(--text-2)">
                <p>
                  I founded{" "}
                  <span className="font-semibold text-(--text)">
                    {academy.title}
                  </span>{" "}
                  so anyone can learn the Linux command line practically — without
                  dual-booting, installing virtual machines, or worrying about
                  breaking their own computer.
                </p>
                <p>
                  Every lesson drops the learner into a real Alpine Linux
                  environment inside the browser, progressing through 42 guided,
                  hands-on challenges from first terminal commands to shell
                  scripting, Git forensics, and C compilation.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href={academy.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-6 rounded-full bg-(--text) text-(--bg) hover:opacity-90 transition inline-flex items-center gap-2 mono text-[11px] tracking-[0.14em] uppercase"
                >
                  Visit GoLinux Academy{" "}
                  <ArrowUpRight aria-hidden="true" size={14} />
                </a>
                <a
                  href={academy.startUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-6 rounded-full border hover:bg-(--bg-2) transition inline-flex items-center gap-2 mono text-[11px] tracking-[0.14em] uppercase"
                  style={{ borderColor: "var(--line)" }}
                >
                  Start Beginner Track
                </a>
              </div>
            </div>

            <figure className="lg:col-span-5 mx-auto w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[340px] lg:ml-auto lg:mr-0">
              <div
                className="relative rounded-[24px] border p-1.5 bg-(--card)"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[18px] bg-[#121210]">
                  <Image
                    src="/tux-shell.jpg"
                    alt="Minimal editorial illustration of the Linux penguin holding a command-line shell"
                    fill
                    sizes="(min-width: 1024px) 340px, (min-width: 640px) 300px, 260px"
                    className="object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5 dark:ring-white/10 rounded-[inherit]" />
                </div>
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between px-1 mono text-[9px] tracking-[0.16em] uppercase text-(--text-2)">
                <span>Tux · Shell</span>
                <span>Alpine Linux 3.21</span>
              </figcaption>
            </figure>
          </div>

          <dl
            className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-6 border-y py-6"
            style={{ borderColor: "var(--line)" }}
          >
            {academyMetrics.map((m) => (
              <div key={m.label}>
                <dt className="sr-only">{m.label}</dt>
                <dd className="text-[26px] md:text-[30px] font-bold tracking-[-0.03em] leading-none">
                  {m.value}
                </dd>
                <dd className="mt-1.5 mono text-[10px] tracking-[0.16em] uppercase text-(--text-2)">
                  {m.label}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-2 mono text-[10px] tracking-[0.2em] uppercase text-(--text-2)">
              <span>How It Teaches</span>
              <span>Real Alpine Linux</span>
            </div>

            <ol
              className="mt-4 border-t divide-y"
              style={{ borderColor: "var(--line)" }}
            >
              {academyPillars.map((pillar) => (
                <li
                  key={pillar.order}
                  className="grid grid-cols-12 items-baseline gap-x-3 sm:gap-x-4 gap-y-1.5 py-4"
                  style={{ borderColor: "var(--line)" }}
                >
                  <span className="col-span-2 sm:col-span-1 mono text-[11px] text-(--bd-green)">
                    {pillar.order}
                  </span>
                  <h3 className="col-span-10 sm:col-span-4 text-[15px] font-semibold tracking-[-0.01em]">
                    {pillar.title}
                  </h3>
                  <p className="col-span-12 sm:col-span-7 text-[13px] leading-relaxed text-(--text-2)">
                    {pillar.summary}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div
            className="mt-6 pt-5 border-t flex flex-wrap items-center justify-between gap-3 mono text-[11px] text-(--text-2)"
            style={{ borderColor: "var(--line)" }}
          >
            <span>Role: Founder &amp; Developer · Free, no account required</span>
            <a
              href="#project-07"
              className="underline decoration-(--bd-green) decoration-2 underline-offset-2 transition-colors hover:text-(--text)"
            >
              Powered by GoLinux
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
