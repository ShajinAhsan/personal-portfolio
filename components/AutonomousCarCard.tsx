import type { Project } from "@/data/projects";
import { ArrowRight } from "lucide-react";
import ProjectCard from "./ProjectCard";

type DetectedObject = {
  id: "car" | "truck" | "person" | "sign";
  label: string;
  tag: string;
  conf: string;
  /** Three distance readings synced to the 12s motion cycle (moving actors update live; static stays constant) */
  dists: readonly [string, string, string];
  color: string;
  box: [x: number, y: number, w: number, h: number];
  tagWidth: number;
  hazard?: boolean;
};

const OBJECTS: readonly DetectedObject[] = [
  {
    id: "car",
    label: "Sedan",
    tag: "CAR · 0.96",
    conf: "0.96",
    dists: ["18.2m", "19.8m", "21.5m"],
    color: "var(--accent-2)",
    box: [164, 82, 86, 52],
    tagWidth: 48,
  },
  {
    id: "truck",
    label: "Box truck",
    tag: "TRUCK · 0.93",
    conf: "0.93",
    dists: ["42.0m", "35.4m", "28.8m"],
    color: "#60A5FA",
    box: [80, 56, 56, 62],
    tagWidth: 54,
  },
  {
    id: "person",
    label: "Pedestrian",
    tag: "PERSON · 0.91",
    conf: "0.91",
    dists: ["11.4m", "10.5m", "9.6m !"],
    color: "#FF5F57",
    box: [292, 86, 36, 68],
    tagWidth: 58,
    hazard: true,
  },
  {
    id: "sign",
    label: "Stop sign",
    tag: "SIGN · 0.98",
    conf: "0.98",
    dists: ["22.0m", "22.0m", "22.0m"],
    color: "#FFBD2E",
    box: [352, 42, 30, 30],
    tagWidth: 48,
  },
];

const PIPELINE = ["Camera", "Detect", "Classify", "Track", "Plan"] as const;

const CAPABILITIES = [
  "Multi-class real-time detection for cars, trucks, pedestrians, and road signs",
  "Drivable ego-lane segmentation with distance and collision-risk estimation",
] as const;

const SKYLINE_WINDOWS = [
  [18, 58],
  [24, 58],
  [24, 63],
  [44, 51],
  [50, 51],
  [44, 57],
  [50, 62],
  [146, 60],
  [152, 60],
  [234, 57],
  [240, 57],
  [240, 62],
  [266, 52],
  [272, 52],
  [266, 58],
  [278, 58],
  [308, 59],
  [314, 59],
] as const;

// Full-width perspective zebra crossing spanning the entire road (past left frame edge → right curb)
const CROSSWALK_RATIO = (158 - 74) / (147 - 74);
const ZEBRA_BARS = Array.from({ length: 12 }, (_, i) => {
  const xFar0 = -16 + i * 26;
  const xFar1 = xFar0 + 15;
  const xNear0 = 204 + (xFar0 - 204) * CROSSWALK_RATIO;
  const xNear1 = 204 + (xFar1 - 204) * CROSSWALK_RATIO;
  return `${xFar0.toFixed(1)},147 ${xFar1.toFixed(1)},147 ${xNear1.toFixed(1)},158 ${xNear0.toFixed(1)},158`;
});

function bracketPath(x: number, y: number, w: number, h: number) {
  const l = Number(Math.min(8, w * 0.26, h * 0.26).toFixed(2));
  return `M${x} ${y + l} V${y} H${x + l} M${x + w - l} ${y} H${x + w} V${y + l} M${x + w} ${y + h - l} V${y + h} H${x + w - l} M${x + l} ${y + h} H${x} V${y + h - l}`;
}

const OBJECTS_RENDER = OBJECTS.map((obj, index) => {
  const [x, y, w, h] = obj.box;
  const tagX = Math.min(x, 412 - obj.tagWidth);
  return {
    ...obj,
    index,
    x,
    y,
    w,
    h,
    tagX,
    d: bracketPath(x, y, w, h),
  };
});

const [CAR_BOX, TRUCK_BOX, PERSON_BOX, SIGN_BOX] = OBJECTS_RENDER;

function LiveDistanceText({
  dists,
  className,
}: {
  dists: readonly [string, string, string];
  className?: string;
}) {
  if (dists[0] === dists[1] && dists[1] === dists[2]) {
    return <span className={className}>{dists[0]}</span>;
  }
  return (
    <span className={`relative inline-grid ${className ?? ""}`}>
      <span className="av-d0 col-start-1 row-start-1 text-right">
        {dists[0]}
      </span>
      <span className="av-d1 col-start-1 row-start-1 text-right">
        {dists[1]}
      </span>
      <span className="av-d2 col-start-1 row-start-1 text-right">
        {dists[2]}
      </span>
    </span>
  );
}

function DetectionOverlay({ obj }: { obj: (typeof OBJECTS_RENDER)[number] }) {
  const isStatic = obj.dists[0] === obj.dists[1] && obj.dists[1] === obj.dists[2];
  return (
    <g>
      {/* Brief amber scan-lock flash */}
      <g className={`av-scan-${obj.index}`}>
        <path
          d={obj.d}
          fill="none"
          stroke="#FFBD2E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x={obj.tagX}
          y={obj.y - 10}
          width="34"
          height="8"
          rx="1.5"
          fill="#FFBD2E"
        />
        <text
          x={obj.tagX + 2.8}
          y={obj.y - 4.3}
          className="mono"
          fontSize="5"
          fontWeight="600"
          fill="#0F0F0E"
        >
          DETECT…
        </text>
      </g>

      {/* Locked object detection box (blinking rectangle + corner brackets + live distance) */}
      <g className={`av-det-${obj.index}`}>
        <g
          className="av-box-blink"
          style={{
            animationDuration: obj.hazard ? "0.95s" : "1.5s",
            animationDelay: `${obj.index * 0.25}s`,
          }}
        >
          <rect
            x={obj.x}
            y={obj.y}
            width={obj.w}
            height={obj.h}
            fill={obj.color}
            fillOpacity={obj.hazard ? 0.14 : 0.08}
            stroke={obj.color}
            strokeOpacity="0.58"
            strokeWidth="1"
          />
          <path
            d={obj.d}
            fill="none"
            stroke={obj.color}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
        <rect
          x={obj.tagX}
          y={obj.y - 10}
          width={obj.tagWidth}
          height="8"
          rx="1.5"
          fill={obj.color}
        />
        <text
          x={obj.tagX + 2.8}
          y={obj.y - 4.3}
          className="mono"
          fontSize="5"
          fontWeight="600"
          fill="#0F0F0E"
        >
          {obj.tag}
        </text>

        {isStatic ? (
          <text
            x={obj.tagX}
            y={obj.y + obj.h + 7.5}
            className="mono"
            fontSize="5"
            fill={obj.color}
            opacity="0.92"
          >
            {obj.dists[0]}
          </text>
        ) : (
          <g className="mono" fontSize="5" fill={obj.color}>
            <text x={obj.tagX} y={obj.y + obj.h + 7.5} className="av-d0">
              {obj.dists[0]}
            </text>
            <text x={obj.tagX} y={obj.y + obj.h + 7.5} className="av-d1">
              {obj.dists[1]}
            </text>
            <text x={obj.tagX} y={obj.y + obj.h + 7.5} className="av-d2">
              {obj.dists[2]}
            </text>
          </g>
        )}
      </g>
    </g>
  );
}

function AutonomousCarPreview() {
  return (
    <div
      data-pause=""
      className="relative min-w-0 min-h-55 md:min-h-0 p-3 bg-[#0F0F0E] md:col-span-7 [contain:layout_style_paint]"
      aria-hidden="true"
    >
      <div
        className="h-full w-full min-w-0 rounded-[20px] border overflow-hidden relative p-3.5 sm:p-5 flex flex-col justify-between bg-[#161614]"
        style={{ borderColor: "var(--screen-line)" }}
      >
        <div className="flex justify-between items-center gap-2 mono text-[9px] tracking-widest uppercase text-white/70">
          <span className="min-w-0 truncate">
            Autonomous Car / Perception HUD
          </span>
          <div className="flex gap-1.5 shrink-0">
            <span className="h-2 w-2 rounded-full bg-[#FF5F57]" />
            <span className="h-2 w-2 rounded-full bg-[#FFBD2E]" />
            <span className="h-2 w-2 rounded-full bg-[#28CA42]" />
          </div>
        </div>

        <div className="mt-5 min-w-0">
          {/* Forward camera frame: ego car stopped at crosswalk; traffic moves away & pedestrian crosses */}
          <div className="relative aspect-video lg:aspect-[21/10] overflow-hidden rounded-[12px] border border-[#2A2A26] bg-[#090B10]">
            <svg
              viewBox="0 0 420 190"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                {/* Twilight sky + warm city horizon haze */}
                <linearGradient id="av-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#080B12" />
                  <stop offset="55%" stopColor="#121824" />
                  <stop offset="86%" stopColor="#1E222B" />
                  <stop offset="100%" stopColor="#2B2626" />
                </linearGradient>

                <radialGradient
                  id="av-horizon-glow"
                  cx="48%"
                  cy="74"
                  r="190"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#FFB86C" stopOpacity="0.16" />
                  <stop offset="45%" stopColor="#6E85B7" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#080B12" stopOpacity="0" />
                </radialGradient>

                {/* Asphalt surface with depth shading */}
                <linearGradient
                  id="av-road"
                  x1="0"
                  y1="74"
                  x2="0"
                  y2="190"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#202329" />
                  <stop offset="28%" stopColor="#181B20" />
                  <stop offset="72%" stopColor="#111317" />
                  <stop offset="100%" stopColor="#0B0C0F" />
                </linearGradient>

                {/* Sidewalk concrete */}
                <linearGradient
                  id="av-sidewalk"
                  x1="0"
                  y1="74"
                  x2="0"
                  y2="190"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#1D2024" />
                  <stop offset="100%" stopColor="#131518" />
                </linearGradient>

                {/* Ego-car headlight projection on asphalt */}
                <radialGradient
                  id="av-headlight"
                  cx="206"
                  cy="188"
                  r="115"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#DCEBFF" stopOpacity="0.16" />
                  <stop offset="55%" stopColor="#BFD9FF" stopOpacity="0.05" />
                  <stop offset="100%" stopColor="#BFD9FF" stopOpacity="0" />
                </radialGradient>

                {/* Streetlamp warm halo */}
                <radialGradient id="av-lamp-glow">
                  <stop offset="0%" stopColor="#FFE4A8" stopOpacity="0.65" />
                  <stop offset="35%" stopColor="#FFB86C" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#FFB86C" stopOpacity="0" />
                </radialGradient>

                {/* Red taillight bloom & wet-road reflection */}
                <radialGradient id="av-tail-glow">
                  <stop offset="0%" stopColor="#FF3B30" stopOpacity="0.78" />
                  <stop offset="42%" stopColor="#FF3B30" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FF3B30" stopOpacity="0" />
                </radialGradient>

                {/* Oncoming headlight bloom & wet-asphalt reflection */}
                <radialGradient id="av-head-glow">
                  <stop offset="0%" stopColor="#F5FAFF" stopOpacity="0.92" />
                  <stop offset="35%" stopColor="#BFDFFF" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#BFDFFF" stopOpacity="0" />
                </radialGradient>

                {/* Drivable ego-lane perception corridor */}
                <linearGradient
                  id="av-lane-fill"
                  x1="0"
                  y1="84"
                  x2="0"
                  y2="190"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#16C784" stopOpacity="0.02" />
                  <stop offset="55%" stopColor="#16C784" stopOpacity="0.11" />
                  <stop offset="100%" stopColor="#16C784" stopOpacity="0.22" />
                </linearGradient>

                {/* Metallic satin sedan paint */}
                <linearGradient id="av-car-paint" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5C6675" />
                  <stop offset="38%" stopColor="#3B424D" />
                  <stop offset="72%" stopColor="#252A32" />
                  <stop offset="100%" stopColor="#15181D" />
                </linearGradient>

                {/* Tinted rear windshield glass */}
                <linearGradient id="av-car-glass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2D3E52" />
                  <stop offset="45%" stopColor="#141C27" />
                  <stop offset="100%" stopColor="#0C1118" />
                </linearGradient>

                {/* Box truck rear aluminum doors & shaded right flank */}
                <linearGradient id="av-truck-rear" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#646C77" />
                  <stop offset="50%" stopColor="#49505B" />
                  <stop offset="100%" stopColor="#323740" />
                </linearGradient>
                <linearGradient id="av-truck-side" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#393F48" />
                  <stop offset="100%" stopColor="#21252C" />
                </linearGradient>

                {/* Pedestrian jacket shading */}
                <linearGradient id="av-jacket" x1="0" y1="0" x2="1" y2="0.4">
                  <stop offset="0%" stopColor="#4E5B6E" />
                  <stop offset="48%" stopColor="#2A323F" />
                  <stop offset="100%" stopColor="#181D25" />
                </linearGradient>

                {/* Reflective red stop sign */}
                <linearGradient id="av-sign-red" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#DC2626" />
                  <stop offset="55%" stopColor="#B91C1C" />
                  <stop offset="100%" stopColor="#7F1D1D" />
                </linearGradient>

                {/* Vignette */}
                <radialGradient id="av-vignette" cx="50%" cy="50%" r="65%">
                  <stop offset="55%" stopColor="#000" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000" stopOpacity="0.46" />
                </radialGradient>
              </defs>

              {/* ── 1. Sky, Horizon Glow & Layered City Skyline ── */}
              <rect width="420" height="76" fill="url(#av-sky)" />
              <rect width="420" height="190" fill="url(#av-horizon-glow)" />

              <path
                d="M0 74 V56 H24 V49 H42 V58 H58 V46 H78 V62 H108 V54 H134 V64 H168 V59 H188 V66 H220 V58 H248 V50 H272 V59 H296 V48 H326 V60 H358 V53 H392 V61 H420 V74 Z"
                fill="#11151E"
              />
              <path
                d="M0 74 V52 H32 V63 H38 V46 H60 V66 H138 V57 H162 V68 H228 V54 H252 V65 H258 V49 H288 V66 H300 V56 H328 V68 H366 V55 H396 V64 H420 V74 Z"
                fill="#161B24"
              />
              <g fill="#FFE2A8" opacity="0.34">
                {SKYLINE_WINDOWS.map(([wx, wy], idx) => (
                  <rect key={idx} x={wx} y={wy} width="2.5" height="2" rx="0.4" />
                ))}
              </g>

              {/* ── 2. Streetlamps Receding Along Both Sides ── */}
              <g stroke="#2C323C" strokeLinecap="round" fill="none">
                <path d="M26 112 V24 Q26 19 34 19 H52" strokeWidth="1.8" />
                <path d="M126 88 V47 Q126 44 131 44 H141" strokeWidth="1.1" />
                <path d="M398 118 V22 Q398 17 389 17 H368" strokeWidth="1.9" />
                <path d="M294 86 V46 Q294 43 288 43 H278" strokeWidth="1.1" />
              </g>
              <ellipse cx="52" cy="20" rx="22" ry="12" fill="url(#av-lamp-glow)" />
              <ellipse cx="52" cy="19.5" rx="3" ry="1.1" fill="#FFF3D6" />
              <ellipse
                cx="141"
                cy="44.5"
                rx="11"
                ry="6"
                fill="url(#av-lamp-glow)"
                opacity="0.7"
              />
              <ellipse cx="141" cy="44.2" rx="1.6" ry="0.7" fill="#FFF3D6" />
              <ellipse cx="368" cy="18" rx="26" ry="14" fill="url(#av-lamp-glow)" />
              <ellipse cx="368" cy="17.5" rx="3.4" ry="1.2" fill="#FFF3D6" />
              <ellipse
                cx="278"
                cy="43.5"
                rx="11"
                ry="6"
                fill="url(#av-lamp-glow)"
                opacity="0.7"
              />
              <ellipse cx="278" cy="43.2" rx="1.6" ry="0.7" fill="#FFF3D6" />

              {/* ── 3. Grounded Road, Curb, Sidewalk & Full-Width Zebra Crossing ── */}
              <polygon
                points="0,190 0,94 156,74 246,74 420,104 420,190"
                fill="url(#av-road)"
              />

              {/* Right-side raised concrete sidewalk & curb lip */}
              <polygon
                points="334,190 236,74 252,74 420,104 420,190"
                fill="url(#av-sidewalk)"
              />
              <polygon
                points="326,190 234,74 238,74 334,190"
                fill="#2B3038"
              />
              <line
                x1="334"
                y1="190"
                x2="238"
                y2="74"
                stroke="#454C58"
                strokeWidth="0.9"
              />

              {/* Left shoulder guardrail */}
              <polygon
                points="0,126 156,74 162,74 0,142"
                fill="#181C22"
              />
              <line
                x1="0"
                y1="126"
                x2="156"
                y2="74"
                stroke="#363D48"
                strokeWidth="1.2"
              />

              {/* Headlight pool & soft streetlamp reflections on wet asphalt */}
              <polygon
                points="104,190 166,108 248,108 310,190"
                fill="url(#av-headlight)"
              />
              <ellipse
                cx="62"
                cy="126"
                rx="34"
                ry="10"
                fill="url(#av-lamp-glow)"
                opacity="0.16"
              />
              <ellipse
                cx="304"
                cy="144"
                rx="40"
                ry="12"
                fill="url(#av-lamp-glow)"
                opacity="0.2"
              />

              {/* Dark tire-wear tracks in ego lane */}
              <polygon
                points="148,190 185,84 191,84 168,190"
                fill="#07080A"
                opacity="0.28"
              />
              <polygon
                points="244,190 218,84 224,84 264,190"
                fill="#07080A"
                opacity="0.28"
              />

              {/* Double yellow center divider (centered between oncoming lane and ego lane, breaking at crosswalk) */}
              <g stroke="#D4A024" strokeOpacity="0.62" strokeWidth="1.6">
                <line x1="117.3" y1="145" x2="173" y2="74" />
                <line x1="122.1" y1="145" x2="176" y2="74" />
                <line x1="82" y1="190" x2="105.5" y2="160" />
                <line x1="88" y1="190" x2="110.8" y2="160" />
              </g>

              {/* Solid white right curb edge line */}
              <line
                x1="316"
                y1="190"
                x2="232"
                y2="74"
                stroke="#CBD2DC"
                strokeOpacity="0.34"
                strokeWidth="1.4"
              />

              {/* Complete 12-stripe perspective zebra crossing across ALL lanes + stop bar in our lane */}
              <g fill="#E2E8F0" opacity="0.22">
                {ZEBRA_BARS.map((points, idx) => (
                  <polygon key={idx} points={points} />
                ))}
                {/* Solid white stop limit line in our travel lane right of the double yellow */}
                <polygon points="109,165.5 297,165.5 300,169 106,169" opacity="0.82" />
              </g>

              {/* Drivable ego-lane segmentation corridor */}
              <polygon
                points="124,190 184,84 224,84 286,190"
                fill="url(#av-lane-fill)"
              />
              <path
                d="M124 190 L184 84 M286 190 L224 84"
                stroke="#16C784"
                strokeOpacity="0.5"
                strokeWidth="1.1"
                fill="none"
              />

              {/* Right-side dashed shoulder/lane divider */}
              <line
                x1="224"
                y1="84"
                x2="286"
                y2="190"
                stroke="#D8DEE8"
                strokeOpacity="0.48"
                strokeWidth="1.6"
                strokeDasharray="10 12"
              />

              {/* Ego trajectory path curve */}
              <path
                d="M204 190 Q205 158 207 132"
                stroke="var(--accent-2)"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeDasharray="3.5 3.5"
                fill="none"
                className="av-det-0"
              />

              {/* ── 4. Oncoming Box Truck Approaching Straight Down Left Lane (42.0m → 28.8m) ── */}
              <g className="av-truck-move">
                {/* Ground contact shadow + twin oncoming headlight beams on wet asphalt */}
                <ellipse cx="108" cy="116" rx="28" ry="4.5" fill="#050608" opacity="0.86" />
                <polygon
                  points="90,104 72,134 106,136 98,104"
                  fill="url(#av-head-glow)"
                  opacity="0.22"
                />
                <polygon
                  points="118,104 110,136 142,132 126,104"
                  fill="url(#av-head-glow)"
                  opacity="0.22"
                />
                <ellipse cx="93" cy="121" rx="12" ry="4.8" fill="url(#av-head-glow)" opacity="0.4" />
                <ellipse cx="123" cy="121" rx="12" ry="4.8" fill="url(#av-head-glow)" opacity="0.4" />

                {/* Wide front tires */}
                <rect
                  x="88"
                  y="104"
                  width="8.5"
                  height="12"
                  rx="2"
                  fill="#0A0C0F"
                  stroke="#1E2229"
                  strokeWidth="0.6"
                />
                <rect
                  x="119.5"
                  y="104"
                  width="8.5"
                  height="12"
                  rx="2"
                  fill="#0A0C0F"
                  stroke="#1E2229"
                  strokeWidth="0.6"
                />

                {/* Tall cargo box behind cab + recessed angled inner flank */}
                <polygon
                  points="129,59 135,62.5 135,99 129,101"
                  fill="url(#av-truck-side)"
                  stroke="#4C5462"
                  strokeWidth="0.6"
                />
                <rect
                  x="85"
                  y="59"
                  width="44"
                  height="26"
                  rx="2"
                  fill="url(#av-truck-rear)"
                  stroke="#7A8494"
                  strokeWidth="0.7"
                />
                {/* Aerodynamic roof wind fairing above cab */}
                <path
                  d="M88 76 Q108 69 128 76 Z"
                  fill="#545D6B"
                  stroke="#8590A2"
                  strokeOpacity="0.45"
                  strokeWidth="0.6"
                />
                <line
                  x1="86"
                  y1="60.2"
                  x2="128"
                  y2="60.2"
                  stroke="#A8B2C2"
                  strokeOpacity="0.5"
                  strokeWidth="0.8"
                />
                {/* Front roof amber clearance marker LEDs */}
                <rect x="88" y="61.6" width="2.8" height="1.5" rx="0.5" fill="#FFBD2E" />
                <rect x="102" y="61.6" width="2.2" height="1.5" rx="0.5" fill="#FFBD2E" />
                <rect x="105.4" y="61.6" width="2.2" height="1.5" rx="0.5" fill="#FFBD2E" />
                <rect x="108.8" y="61.6" width="2.2" height="1.5" rx="0.5" fill="#FFBD2E" />
                <rect x="123" y="61.6" width="2.8" height="1.5" rx="0.5" fill="#FFBD2E" />

                {/* Side mirror brackets & wing mirrors */}
                <g stroke="#5A6372" strokeWidth="0.7" fill="#1B1F26">
                  <path d="M87 82 H82.5 V92 H87" fill="none" />
                  <rect x="81" y="84" width="2.4" height="6.2" rx="0.8" />
                  <path d="M129 82 H133.5 V92 H129" fill="none" />
                  <rect x="132.6" y="84" width="2.4" height="6.2" rx="0.8" />
                </g>

                {/* Front cab-over body */}
                <path
                  d="M87 107
                     V80
                     Q87 76 91 76
                     H125
                     Q129 76 129 80
                     V107
                     Z"
                  fill="url(#av-car-paint)"
                  stroke="#707A8A"
                  strokeWidth="0.8"
                />

                {/* Wide curved front windshield + reflection + wipers */}
                <path
                  d="M90 78.5 H126 Q127 78.5 127 80 L126.2 91 H89.8 L89 80 Q89 78.5 90 78.5 Z"
                  fill="url(#av-car-glass)"
                  stroke="#4F5E72"
                  strokeWidth="0.6"
                />
                <path
                  d="M92 79.5 L103 79.5 L96 90.2 L90.6 90.2 Z"
                  fill="#9EC5FE"
                  opacity="0.18"
                />
                <line x1="94" y1="90.5" x2="103" y2="87.8" stroke="#1E242D" strokeWidth="0.8" />
                <line x1="111" y1="90.5" x2="120" y2="87.8" stroke="#1E242D" strokeWidth="0.8" />

                {/* Chrome-trimmed front radiator grille */}
                <rect
                  x="97.5"
                  y="94.5"
                  width="21"
                  height="8.5"
                  rx="1.2"
                  fill="#12151A"
                  stroke="#5B6678"
                  strokeWidth="0.7"
                />
                <line x1="99" y1="97" x2="117" y2="97" stroke="#6E7A8E" strokeWidth="0.8" />
                <line x1="99" y1="99.6" x2="117" y2="99.6" stroke="#6E7A8E" strokeWidth="0.8" />
                <rect x="106" y="95.4" width="4" height="2" rx="0.5" fill="#CBD5E1" opacity="0.85" />

                {/* Bright oncoming LED headlights + amber outer turn markers */}
                <ellipse cx="92.5" cy="100" rx="11" ry="6.5" fill="url(#av-head-glow)" />
                <ellipse cx="123.5" cy="100" rx="11" ry="6.5" fill="url(#av-head-glow)" />
                <rect x="89" y="98" width="6.8" height="4" rx="1" fill="#FFFFFF" />
                <rect x="120.2" y="98" width="6.8" height="4" rx="1" fill="#FFFFFF" />
                <rect x="87.5" y="98.5" width="1.7" height="3.2" rx="0.5" fill="#FFBD2E" />
                <rect x="126.8" y="98.5" width="1.7" height="3.2" rx="0.5" fill="#FFBD2E" />

                {/* Heavy front steel bumper + front license plate */}
                <rect
                  x="86"
                  y="104.5"
                  width="44"
                  height="4"
                  rx="1"
                  fill="#171A20"
                  stroke="#464E5C"
                  strokeWidth="0.6"
                />
                <rect x="104" y="105.3" width="8" height="2.4" rx="0.4" fill="#DDE3EC" opacity="0.85" />

                <DetectionOverlay obj={TRUCK_BOX} />
              </g>

              {/* ── 5. Lead Fastback Sedan Pulling Gently Ahead (18.2m → 21.5m) ── */}
              <g className="av-car-move">
                <ellipse cx="207" cy="131" rx="39" ry="6.2" fill="#040507" opacity="0.88" />
                <g className="av-brake-flare">
                  <ellipse cx="182" cy="135" rx="16" ry="6.5" fill="url(#av-tail-glow)" opacity="0.55" />
                  <ellipse cx="232" cy="135" rx="16" ry="6.5" fill="url(#av-tail-glow)" opacity="0.55" />
                </g>

                <rect
                  x="172"
                  y="117"
                  width="11.5"
                  height="14"
                  rx="2.5"
                  fill="#0A0C0F"
                  stroke="#22262E"
                  strokeWidth="0.7"
                />
                <rect
                  x="230.5"
                  y="117"
                  width="11.5"
                  height="14"
                  rx="2.5"
                  fill="#0A0C0F"
                  stroke="#22262E"
                  strokeWidth="0.7"
                />

                <path
                  d="M174 99 L167 98 Q166 96 168 95 L176 96 Z"
                  fill="#3B424D"
                  stroke="#626D7E"
                  strokeWidth="0.5"
                />
                <path
                  d="M240 99 L247 98 Q248 96 246 95 L238 96 Z"
                  fill="#3B424D"
                  stroke="#626D7E"
                  strokeWidth="0.5"
                />

                <path
                  d="M171 124
                     C169 116 170 107 175 102
                     L182 88
                     C185 84 193 83 207 83
                     C221 83 229 84 232 88
                     L239 102
                     C244 107 245 116 243 124
                     Q241 128 234 128
                     H180
                     Q173 128 171 124 Z"
                  fill="url(#av-car-paint)"
                  stroke="#6A7485"
                  strokeWidth="0.8"
                />

                <path
                  d="M185 88
                     C191 85.8 223 85.8 229 88
                     L234 100.5
                     Q207 102.8 180 100.5 Z"
                  fill="url(#av-car-glass)"
                  stroke="#4B596D"
                  strokeWidth="0.6"
                />
                <path
                  d="M188 89.5 L199 88.5 L191 99.5 L183 99.2 Z"
                  fill="#9EC5FE"
                  opacity="0.14"
                />

                <path
                  d="M177 103.5 Q207 106.2 237 103.5"
                  fill="none"
                  stroke="#9AA6B8"
                  strokeOpacity="0.6"
                  strokeWidth="1"
                />
                <path
                  d="M175 114 Q207 116 239 114"
                  fill="none"
                  stroke="#14171D"
                  strokeWidth="0.8"
                />

                <g className="av-brake-flare">
                  <ellipse cx="182" cy="110" rx="14" ry="6" fill="url(#av-tail-glow)" />
                  <ellipse cx="232" cy="110" rx="14" ry="6" fill="url(#av-tail-glow)" />
                </g>
                <path d="M174 108.2 H190 L188 111.4 H175.5 Z" fill="#FF3B30" />
                <path d="M240 108.2 H224 L226 111.4 H238.5 Z" fill="#FF3B30" />
                <line
                  x1="189"
                  y1="109.6"
                  x2="225"
                  y2="109.6"
                  stroke="#FF453A"
                  strokeOpacity="0.72"
                  strokeWidth="1.2"
                />
                <line x1="176" y1="109.6" x2="187" y2="109.6" stroke="#FFD0CC" strokeWidth="0.9" />
                <line x1="227" y1="109.6" x2="238" y2="109.6" stroke="#FFD0CC" strokeWidth="0.9" />

                <rect
                  x="199"
                  y="114.5"
                  width="16"
                  height="6.2"
                  rx="1"
                  fill="#DDE3EC"
                  opacity="0.85"
                />
                <line
                  x1="201.5"
                  y1="117.6"
                  x2="212.5"
                  y2="117.6"
                  stroke="#2D3440"
                  strokeWidth="1.1"
                  strokeDasharray="2 1.2"
                />

                <path
                  d="M184 123.5 H230 L228 128 H186 Z"
                  fill="#0F1115"
                  stroke="#292E37"
                  strokeWidth="0.6"
                />
                <ellipse
                  cx="191"
                  cy="125.8"
                  rx="3"
                  ry="1.5"
                  fill="#1D222B"
                  stroke="#646E7D"
                  strokeWidth="0.6"
                />
                <ellipse
                  cx="223"
                  cy="125.8"
                  rx="3"
                  ry="1.5"
                  fill="#1D222B"
                  stroke="#646E7D"
                  strokeWidth="0.6"
                />

                <DetectionOverlay obj={CAR_BOX} />
              </g>

              {/* ── 6. Pedestrian Walking Left Across Full Zebra Crossing (11.4m → 9.6m) ── */}
              <g className="av-ped-move">
                <ellipse cx="316" cy="150.5" rx="14" ry="3.2" fill="#050608" opacity="0.75" />

                <path
                  d="M312 126 L317 137 L321 148.5 L317 149.5 L312 138 L307 127 Z"
                  fill="#171C24"
                  stroke="#2B3442"
                  strokeWidth="0.5"
                />
                <path
                  d="M306 126 L301 138 L298.5 149.5 L303 150 L306.5 138 L311 127 Z"
                  fill="#232B38"
                  stroke="#49576B"
                  strokeWidth="0.5"
                />
                <ellipse cx="299.5" cy="150" rx="3.4" ry="1.5" fill="#D1D5DB" opacity="0.7" />
                <ellipse cx="319" cy="149.2" rx="3.2" ry="1.4" fill="#9CA3AF" opacity="0.6" />

                <path
                  d="M313 102 Q321 103 321 112 L319 121 Q315 122 312 120 Z"
                  fill="#19202B"
                  stroke="#364254"
                  strokeWidth="0.6"
                />

                <path
                  d="M305 101
                     Q309 98.5 314 101
                     L316 112
                     L314 127
                     L304 127
                     L303 114 Z"
                  fill="url(#av-jacket)"
                  stroke="#5B6B82"
                  strokeWidth="0.6"
                />
                <path
                  d="M305 103 L298 113 L296.5 121 L299.5 121.5 L302 114 L308 106 Z"
                  fill="#313B4B"
                  stroke="#63748C"
                  strokeWidth="0.5"
                />

                <rect x="307.5" y="96.5" width="3.5" height="4" rx="1" fill="#7D6A5E" />
                <circle cx="308.5" cy="93.5" r="4.3" fill="#8C7464" />
                <path
                  d="M304.2 93.2 C304.2 89.2 311 88.2 313 91.2 C313.6 93.4 312.6 95.8 310.6 96.4 C311.2 93.8 308.8 92 304.2 93.2 Z"
                  fill="#181C23"
                />
                <path
                  d="M304.5 102 L298 113 M305 127 L300.5 140"
                  stroke="#DCEBFF"
                  strokeOpacity="0.45"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />

                <DetectionOverlay obj={PERSON_BOX} />
              </g>

              {/* ── 7. Stationary Roadside Stop Sign (22.0m constant) ── */}
              <g>
                <ellipse cx="367" cy="126" rx="5" ry="1.4" fill="#050608" opacity="0.65" />
                <rect x="365.5" y="67" width="3" height="59" fill="#323842" />
                <line
                  x1="366.2"
                  y1="67"
                  x2="366.2"
                  y2="126"
                  stroke="#6E7889"
                  strokeOpacity="0.55"
                  strokeWidth="0.7"
                />
                <polygon
                  points="362,46 372,46 378,52 378,62 372,68 362,68 356,62 356,52"
                  fill="url(#av-sign-red)"
                  stroke="#F5F4EF"
                  strokeWidth="1.2"
                />
                <polygon
                  points="362.8,47.8 371.2,47.8 376.2,52.8 376.2,61.2 371.2,66.2 362.8,66.2 357.8,61.2 357.8,52.8"
                  fill="none"
                  stroke="#FCA5A5"
                  strokeOpacity="0.35"
                  strokeWidth="0.5"
                />
                <text
                  x="367"
                  y="59.2"
                  textAnchor="middle"
                  className="mono"
                  fontSize="5.4"
                  fontWeight="700"
                  letterSpacing="0.4"
                  fill="#F5F4EF"
                >
                  STOP
                </text>

                <DetectionOverlay obj={SIGN_BOX} />
              </g>

              {/* Subtle cinematic edge vignette */}
              <rect width="420" height="190" fill="url(#av-vignette)" />
            </svg>

            {/* Camera HUD overlays */}
            <div className="absolute left-2.5 top-2 flex items-center gap-1.5 mono text-[7px] text-white/85">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5F57] animate-pulse" />
              FRONT CAM • 30 FPS
            </div>

            <div className="absolute right-2.5 top-2 h-3 w-24 mono text-[7px] uppercase">
              <span className="av-st-scan absolute right-0 top-0 whitespace-nowrap text-[#FFBD2E]">
                ● SCANNING
              </span>
              <span className="av-st-lock absolute right-0 top-0 whitespace-nowrap text-[#16C784]">
                ● {OBJECTS.length} LOCKED
              </span>
            </div>

            <div className="absolute bottom-2 left-2.5 mono text-[7px] text-white/75">
              HOLD AT STOP LINE · 0 KM/H
            </div>
            <div className="av-det-2 absolute bottom-2 right-2.5 mono text-[7px] text-[#FF5F57]">
              YIELD: PEDESTRIAN
            </div>
          </div>

          {/* Bottom Telemetry: Live-Updating Detection Stream + Sensor Fusion Metrics */}
          <div className="mt-3 grid grid-cols-5 gap-2">
            <div className="col-span-3 min-w-0 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2">
              <div className="flex justify-between gap-1 mono text-[7px] text-white/70">
                <span>Detected objects</span>
                <span className="hidden sm:inline">conf · dist</span>
              </div>
              <div className="mt-2 space-y-1">
                {OBJECTS.map((obj, i) => (
                  <div
                    key={obj.id}
                    className={`av-det-${i} flex items-center justify-between gap-1.5 mono text-[7.5px] leading-3`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0 truncate text-white/85">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: obj.color }}
                      />
                      <span className="truncate">{obj.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-white/55">
                      {obj.conf}
                    </span>
                    <span
                      className="shrink-0 tabular-nums"
                      style={{
                        color: obj.hazard ? "#FF5F57" : "rgba(255,255,255,0.75)",
                      }}
                    >
                      <LiveDistanceText dists={obj.dists} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-2 min-w-0 rounded-[8px] bg-[#1E1E1A] border border-[#2A2A26] p-2 flex flex-col justify-between">
              <div className="flex justify-between gap-1 mono text-[7px] text-white/70">
                <span>Perception</span>
                <span className="text-[#16C784]">LIVE</span>
              </div>
              <div className="mt-1.5 space-y-1.5">
                <div>
                  <div className="flex justify-between gap-1 mono text-[6.5px] leading-tight">
                    <span className="text-white/60 truncate">Lane lock</span>
                    <span className="text-white/85 shrink-0">99%</span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                    <div
                      className="av-bar-0 h-full w-full origin-left rounded"
                      style={{
                        background: "#16C784",
                        transform: "scaleX(0.99)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between gap-1 mono text-[6.5px] leading-tight">
                    <span className="text-white/60 truncate">Lead gap</span>
                    <LiveDistanceText
                      dists={CAR_BOX.dists}
                      className="text-white/85 shrink-0 tabular-nums"
                    />
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                    <div
                      className="av-bar-1 h-full w-full origin-left rounded"
                      style={{
                        background: "var(--accent-2)",
                        transform: "scaleX(0.84)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between gap-1 mono text-[6.5px] leading-tight">
                    <span className="text-white/60 truncate">Pedestrian</span>
                    <LiveDistanceText
                      dists={PERSON_BOX.dists}
                      className="text-[#FF5F57] shrink-0 tabular-nums"
                    />
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded bg-[#2A2A26]">
                    <div
                      className="av-bar-2 h-full w-full origin-left rounded"
                      style={{
                        background: "#FF5F57",
                        transform: "scaleX(0.91)",
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between mono text-[6.5px] text-white/65">
                <span>BRAKE HOLD</span>
                <span className="av-det-2 text-[#FF5F57]">ACTIVE</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 mono text-[8px] tracking-[0.2em] uppercase text-white/65">
          Simulated Perception — Not Live Sensor Data
        </div>
      </div>
    </div>
  );
}

function AutonomousCarDetails() {
  return (
    <>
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

      <div
        className="mt-5 rounded-[14px] border p-3.5 bg-[var(--bg-2)]"
        style={{ borderColor: "var(--control-line)" }}
      >
        <div className="mono text-[9px] tracking-[0.2em] uppercase text-(--text-2)">
          Core capabilities
        </div>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-(--text-2)">
          {CAPABILITIES.map((item) => (
            <li key={item} className="flex gap-2">
              <ArrowRight
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-(--bd-green)"
                size={13}
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default function AutonomousCarCard({ project: p }: { project: Project }) {
  return (
    <ProjectCard
      project={p}
      preview={<AutonomousCarPreview />}
      extra={<AutonomousCarDetails />}
    />
  );
}
