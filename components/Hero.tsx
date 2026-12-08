import { profile } from "@/data/profile";
import { projectCount } from "@/data/projects";
import { ArrowRight, Mail } from "lucide-react";
import HeroLab3D from "./HeroLab3D";
import TerminalCard from "./TerminalCard";

export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative mx-auto max-w-330 px-6 lg:px-8 pt-8 md:pt-12 pb-14"
    >
      <div className="relative grid grid-cols-12 gap-y-6 md:gap-x-6">
        <div className="col-span-12 flex flex-wrap items-center gap-3 mb-1 md:mb-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
            style={{ borderColor: "var(--line)", background: "var(--card)" }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: "var(--bd-green)" }}
            />
            <span className="mono text-[10px] tracking-[0.18em] uppercase">
              Chittagong, BD — 22°21&apos;N
            </span>
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="mono text-[10px] tracking-[0.18em] uppercase text-(--text-2)">
              Hardware &amp; Systems Lab / 01
            </span>
          </div>
        </div>

        <div className="col-span-12 grid lg:grid-cols-12 gap-8 lg:gap-9 items-center">
          <div className="lg:col-span-5">
            <h1
              id="hero-title"
              className="font-black leading-[0.88] tracking-[-0.04em] text-[12vw] sm:text-[9.5vw] lg:text-[68px] xl:text-[82px] flex flex-col"
            >
              <span>SHAJIN</span>
              <span className="flex flex-wrap items-baseline gap-[0.16em] mt-[0.02em]">
                <span className="text-[0.72em] font-extrabold tracking-tighter text-(--text-2) opacity-80">
                  AHSAN
                </span>
                <span>
                  SHUVO
                  <sub className="mono text-[11px] md:text-[12px] font-medium tracking-widest ml-1.5 text-(--text-2)">
                    ©2026
                  </sub>
                </span>
              </span>
            </h1>

            <div className="mt-6 max-w-[46ch]">
              <p className="text-[20px] md:text-[23px] leading-[1.2] tracking-[-0.02em] font-medium">
                Building across Linux systems, web software, and embedded
                hardware.
              </p>
              <p className="mt-3.5 text-[15px] leading-[1.65] font-normal text-(--text-2)">
                I like understanding how things work, from simple electronics to
                software. Still learning, still experimenting, one project at a
                time.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#work"
                className="group h-11.5 px-6 rounded-full bg-(--text) text-(--bg) mono text-[11.5px] tracking-wide sm:tracking-[0.14em] uppercase font-medium inline-flex items-center gap-2 hover:opacity-90 transition"
              >
                View Work — {projectCount} Projects
                <ArrowRight
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5"
                  size={15}
                />
              </a>
              <a
                href={`mailto:${profile.personalEmail}`}
                className="h-11.5 px-6 rounded-full border mono text-[11.5px] tracking-[0.14em] uppercase font-medium inline-flex items-center gap-2 hover:bg-(--bg-2) transition"
                style={{ borderColor: "var(--line)" }}
              >
                <Mail aria-hidden="true" size={14} /> Email Me
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <HeroLab3D />
          </div>
        </div>

        <div className="col-span-12 mt-6 mb-6 lg:mt-14 lg:mb-0">
          <TerminalCard />
        </div>
      </div>
    </section>
  );
}
