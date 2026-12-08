import { profile } from "@/data/profile";
import { projectCount } from "@/data/projects";
import { ArrowRight, Mail } from "lucide-react";
import HeroLab3D from "./HeroLab3D";

export default function Hero() {
  return (
    <HeroLab3D>
      <h1
        id="hero-title"
        className="font-black leading-[0.88] tracking-[-0.04em] text-[12vw] sm:text-[9vw] lg:text-[74px] xl:text-[88px] flex flex-col text-[#F5F4EF]"
      >
        <span>SHAJIN</span>
        <span className="flex flex-wrap items-baseline gap-[0.16em] mt-[0.02em]">
          <span className="text-[0.72em] font-extrabold tracking-tighter text-white/60">
            AHSAN
          </span>
          <span>
            SHUVO
            <sub className="mono text-[11px] md:text-[12px] font-medium tracking-widest ml-1.5 text-white/55">
              ©2026
            </sub>
          </span>
        </span>
      </h1>

      <div className="mt-6 max-w-[44ch]">
        <p className="text-[19px] md:text-[22px] leading-[1.22] tracking-[-0.02em] font-medium text-white/95">
          Building across Linux systems, web software, and embedded hardware.
        </p>
        <p className="mt-3 text-[14.5px] md:text-[15px] leading-[1.65] font-normal text-white/68">
          I like understanding how things work, from simple electronics to
          software. Still learning, still experimenting, one project at a time.
        </p>
      </div>

      <div className="pointer-events-auto mt-7 flex flex-wrap gap-3">
        <a
          href="#work"
          className="group h-11.5 px-6 rounded-full bg-[#F5F4EF] text-[#0A0B0A] mono text-[11.5px] tracking-wide sm:tracking-[0.14em] uppercase font-medium inline-flex items-center gap-2 hover:opacity-90 transition"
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
          className="h-11.5 px-6 rounded-full border border-white/18 bg-[#121413]/85 text-[#F5F4EF] mono text-[11.5px] tracking-[0.14em] uppercase font-medium inline-flex items-center gap-2 hover:bg-white/10 transition"
        >
          <Mail aria-hidden="true" size={14} /> Email Me
        </a>
      </div>
    </HeroLab3D>
  );
}
