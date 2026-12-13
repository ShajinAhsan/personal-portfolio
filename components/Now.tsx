import { now } from "@/data/now";
import DroneLab3D from "./DroneLab3D";
import DroneScene from "./DroneScene";

export default function Now() {
  return (
    <section
      id="now"
      aria-labelledby="now-title"
      className="mx-auto max-w-330 px-6 lg:px-8 py-14 md:py-24 border-t"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="mono text-[11px] tracking-[0.2em] uppercase mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-(--text-2)">(06) — Now</span>
            <span
              className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px]"
              style={{ borderColor: "var(--line)", background: "var(--card)" }}
            >
              <span
                data-pause=""
                className="h-1.5 w-1.5 rounded-full bg-(--bd-green) animate-pulse"
              />
              Currently • {now.label}
            </span>
          </div>
          <h2
            id="now-title"
            className="text-[36px] md:text-[60px] font-black tracking-[-0.04em] leading-[0.9]"
          >
            {now.heading[0]}
            <br />
            {now.heading[1]}
          </h2>
        </div>
        <div className="mono text-[12px] leading-[1.5] max-w-[32ch]">
          <p className="text-(--text-2)">{now.blurb}</p>
          <p className="mt-2 text-[10px] tracking-[0.2em] uppercase text-(--text-2)">
            Updated {now.updated}
          </p>
        </div>
      </div>

      <DroneLab3D fallback={<DroneScene />} />

      <dl
        className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-6"
        style={{ borderColor: "var(--line)" }}
      >
        {now.facts.map((f) => (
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
