import HeroLab3D from "./HeroLab3D";

export default function Hero() {
  return (
    <HeroLab3D>
      <h1
        id="hero-title"
        className="font-black leading-[0.88] tracking-[-0.04em] text-[13vw] sm:text-[9.5vw] lg:text-[78px] xl:text-[92px] flex flex-col text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]"
      >
        <span>SHAJIN</span>
        <span className="flex flex-wrap items-baseline gap-[0.16em] mt-[0.02em]">
          <span className="text-[0.72em] font-extrabold tracking-tighter text-white/75">
            AHSAN
          </span>
          <span>
            SHUVO
            <sub className="mono text-[11px] md:text-[12px] font-medium tracking-widest ml-1.5 text-white/65">
              ©2026
            </sub>
          </span>
        </span>
      </h1>

      <div className="mt-7 max-w-[42ch] drop-shadow-[0_1px_12px_rgba(0,0,0,0.75)]">
        <p className="text-[20px] md:text-[23px] leading-[1.25] tracking-[-0.02em] font-medium text-white">
          I mess with Linux systems, web software, and hardware until they
          behave.
        </p>
        <p className="mt-3.5 text-[15px] md:text-[16px] leading-[1.68] font-normal text-white/82">
          Half software, half electronics, mostly curiosity. I take things apart
          to see how they work — and occasionally put them back together better.
        </p>
      </div>
    </HeroLab3D>
  );
}
