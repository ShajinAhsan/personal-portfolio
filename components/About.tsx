import { games } from "@/data/profile";
import AboutIntro from "./AboutIntro";
import GamesList from "./GameList";
import MarvelEasterEgg from "./MarvelEasterEgg";
import Skills from "./Skills";

export default function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="mx-auto max-w-330 px-6 lg:px-8 py-14 md:py-20 border-t"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="grid grid-cols-12 gap-y-8 md:gap-x-8">
        <div className="col-span-12 md:col-span-3">
          <div className="sticky top-23 flex flex-col gap-4">
            <div className="mono text-[11px] tracking-[0.2em] uppercase text-(--text-2)">
              (02) — About
            </div>
            <div
              className="h-px w-12"
              style={{ background: "var(--line-strong)" }}
            />
            <div className="hidden md:block mono text-[11px] leading-[1.6] text-(--text-2) max-w-[20ch]">
              Input: Curiosity
              <br />
              Output: Working things
            </div>
          </div>
        </div>

        <div className="col-span-12 md:col-span-9">
          <div className="grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <h2
                id="about-title"
                className="text-[30px] md:text-[42px] font-bold tracking-[-0.03em] leading-[0.95] max-w-[22ch]"
              >
                Learning how things work, mostly by breaking them first.
              </h2>

              <AboutIntro extra={<GamesList games={games} />}>
                <p>
                  I&apos;m{" "}
                  <span className="font-semibold text-(--text)">
                    Shajin Ahsan Shuvo
                  </span>
                  , a{" "}
                  <span className="font-semibold">
                    Computer Science &amp; Engineering student at CUET
                  </span>{" "}
                  from Madarganj, Jamalpur, currently living in Chittagong.
                  I&apos;ve always had an unhealthy need to know what&apos;s
                  under the hood, and engineering gave me an official excuse to
                  wire things up and call it studying.
                </p>

                <p>
                  I jump between full-stack web apps and stubborn little Arduino
                  and ESP32 boards. That has somehow resulted in a WiFi wall
                  socket, a line-following car, an in-browser Linux VM, and a
                  drone that is currently negotiating with gravity. Every
                  project teaches me something new, usually what not to plug
                  into 5V.
                </p>

                <p>
                  When I&apos;m not debugging, I&apos;m distro-hopping across
                  Debian, Ubuntu, Kali, Alpine, and Arch (yes, I broke my own
                  desktop more than once). I also geek out over cybersecurity,
                  DevOps, astronomy, and archaeology. When my brain officially
                  clocks out, I disappear into
                  <span className="border-b border-(--bd-green)">
                    {" "}
                    story-driven games
                  </span>
                  , and I watch <MarvelEasterEgg /> too.
                </p>
              </AboutIntro>
            </div>
            <Skills />
          </div>
        </div>
      </div>
    </section>
  );
}
