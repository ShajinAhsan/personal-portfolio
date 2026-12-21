import { profile } from "@/data/profile";
import { getProject, projectCount } from "@/data/projects";
import { ExternalLink } from "lucide-react";
import { Suspense } from "react";
import AttendanceCard from "./AttendanceCard";
import AutonomousCarCard from "./AutonomousCarCard";
import DroneCard from "./DroneCard";
import GoLinuxCard from "./GoLinuxCard";
import { GithubIcon } from "./Icons";
import LineFollowerCard from "./LineFollowerCard";
import SocketCard from "./SocketCard";
import WeatherPreview, { WeatherFallback } from "./WeatherPreview";

const QUICK_JUMP_ORDER = ["07", "01", "03", "02", "05", "04", "06"] as const;

const STATUS_DOT = {
  live: "bg-[#16C784]",
  wip: "bg-(--bd-red)",
  prototype: "bg-(--text-3)",
} as const;

function WeatherProject() {
  const p = getProject("01");
  return (
    <article
      id={`project-${p.n}`}
      aria-labelledby={`project-${p.n}-title`}
      className="rounded-[28px] border overflow-hidden mb-6 grid grid-cols-1 md:grid-cols-12 transition-[border-color,box-shadow] duration-300 hover:shadow-[0_18px_48px_-24px_rgba(0,0,0,0.22)] dark:hover:shadow-[0_18px_48px_-24px_rgba(0,0,0,0.65)]"
      style={{ borderColor: "var(--control-line)", background: "var(--card)" }}
    >
      <div className="min-w-0 md:col-span-7 p-5 sm:p-7 md:p-9 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className="h-px w-5 sm:w-8 bg-current opacity-20 shrink-0" />
          <span className="mono whitespace-nowrap text-[10px] tracking-[0.2em] uppercase text-(--text-2)">
            Live since <time dateTime={p.year}>{p.year}</time>
          </span>
          <span
            data-pause=""
            className="ml-auto shrink-0 inline-flex items-center gap-1.5 mono text-[9px] px-2 py-1 rounded-full bg-[#16C784] text-black"
          >
            <span className="h-1 w-1 rounded-full bg-black/75 animate-pulse" />{" "}
            LIVE
          </span>
        </div>
        <h3
          id={`project-${p.n}-title`}
          className="mt-7 text-[28px] md:text-[34px] font-bold tracking-[-0.02em] leading-[0.95]"
        >
          {p.title}
        </h3>
        <div className="mono text-[12px] tracking-[0.14em] uppercase text-(--text-2) mt-2">
          {p.subtitle}
        </div>
        <p className="mt-5 text-[14px] md:text-[15px] leading-[1.6] text-(--text-2) max-w-[48ch]">
          {p.desc}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {p.tags.map((tag) => (
            <span
              key={tag}
              className="mono text-[10px] tracking-[0.12em] uppercase px-2.5 py-1 rounded-full border"
              style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-8 flex flex-wrap gap-3">
          {p.liveUrl && (
            <a
              href={p.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-5 rounded-full bg-(--text) text-(--bg) hover:opacity-90 transition inline-flex items-center gap-2 whitespace-nowrap mono text-[11px] tracking-wider uppercase"
            >
              Live Site <ExternalLink aria-hidden="true" size={12} />
            </a>
          )}
          {p.github && (
            <a
              href={p.github}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-5 rounded-full border hover:bg-(--bg-2) transition inline-flex items-center gap-2 whitespace-nowrap mono text-[11px] tracking-wider uppercase"
              style={{ borderColor: "var(--line)" }}
            >
              <GithubIcon size={12} /> GitHub
            </a>
          )}
        </div>
      </div>
      <Suspense fallback={<WeatherFallback />}>
        <WeatherPreview />
      </Suspense>
    </article>
  );
}

export default function Work() {
  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="mx-auto max-w-330 px-6 lg:px-8 py-14 md:py-24 border-t"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex flex-wrap items-end justify-between gap-6 mb-10 md:mb-14">
        <div>
          <div className="mono text-[11px] tracking-[0.2em] uppercase text-(--text-2) mb-4">
            (05) — Selected Work • {projectCount} Projects
          </div>
          <h2
            id="work-title"
            className="text-[36px] md:text-[60px] font-black tracking-[-0.04em] leading-[0.9]"
          >
            Projects that
            <br />
            taught me to build.
          </h2>
        </div>
        <div className="mono text-[12px] leading-normal text-(--text-2) max-w-[32ch]">
          Everything from my 2022 weather app to a browser Linux VM, computer
          vision, and stubborn drones. Half shipped, half still sitting on the
          desk, all on GitHub{" "}
          <a
            href={profile.github}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center underline decoration-(--bd-green) decoration-2 underline-offset-2"
          >
            {profile.githubHandle}
          </a>.
        </div>
      </div>

      <nav aria-label="Jump to project" className="mb-8 flex flex-wrap gap-2">
        {QUICK_JUMP_ORDER.map((n) => {
          const project = getProject(n);
          return (
            <a
              key={project.n}
              href={`#project-${project.n}`}
              className="inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 mono text-[10px] tracking-[0.12em] uppercase text-(--text-2) transition-colors hover:bg-(--bg-2) hover:text-(--text)"
              style={{ borderColor: "var(--line)", background: "var(--card)" }}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[project.status]}`}
              />
              <span>{project.title}</span>
            </a>
          );
        })}
      </nav>

      <GoLinuxCard project={getProject("07")} />
      <WeatherProject />
      <DroneCard project={getProject("03")} />
      <AutonomousCarCard project={getProject("02")} />
      <LineFollowerCard project={getProject("05")} />
      <SocketCard project={getProject("04")} />
      <AttendanceCard project={getProject("06")} />
    </section>
  );
}
