import {
  Binary,
  Cpu,
  Gauge,
  Globe,
  Lock,
  Terminal,
  type LucideIcon,
} from "lucide-react";

// The skill tree in the Education section. Add a node when you learn something new.
// status: "done" = unlocked, "now" = unlocking, "locked" = what's next.
export type Unlock = { label: string; href?: string };

export type LearningNode = {
  date: string;
  title: string;
  shortTitle?: string;
  icon?: LucideIcon;
  source?: string;
  desc: string;
  status: "done" | "now" | "locked";
  color: string;
  unlocks: Unlock[];
};

export const learning: LearningNode[] = [
  {
    date: "2021",
    title: "MERN Stack — Complete Web Development",
    shortTitle: "MERN Stack",
    icon: Globe,
    desc: "Picked up MongoDB, Express, React, and Node, and shipped my first live weather app before I even knew what a memory leak was.",
    status: "done",
    color: "var(--bd-green)",
    unlocks: [{ label: "Weather App", href: "#project-01" }],
  },
  {
    date: "2023",
    title: "Arduino Step by Step: Getting Serious With Arduino",
    shortTitle: "Arduino",
    icon: Cpu,
    desc: "Graduated from blinking one LED to wiring sensors, writing bare-metal C++, and only occasionally letting the magic smoke out.",
    status: "done",
    color: "var(--bd-green)",
    unlocks: [
      { label: "Line Following Car", href: "#project-05" },
      { label: "Remote Wall Socket", href: "#project-04" },
    ],
  },
  {
    date: "Recent",
    title: "CS Fundamentals",
    shortTitle: "CS Core",
    icon: Binary,
    desc: "DSA, OOP, and databases. Proving to both my professors and my compiler that my code actually has a plan.",
    status: "done",
    color: "var(--bd-green)",
    unlocks: [{ label: "DSA" }, { label: "OOP" }, { label: "Databases" }],
  },
  {
    date: "2026",
    title: "Browser Systems & Edge Engineering",
    shortTitle: "Browser & Edge",
    icon: Terminal,
    desc: "Convinced a browser tab to boot real Alpine Linux over WebAssembly, Service Workers, and Cloudflare's edge, mostly just to see if I could.",
    status: "done",
    color: "var(--bd-green)",
    unlocks: [
      { label: "GoLinux", href: "#project-07" },
      { label: "GoLinux Academy", href: "#academy" },
    ],
  },
  {
    date: "Now",
    title: "Drone stabilization",
    shortTitle: "Drone PID",
    icon: Gauge,
    desc: "Teaching an ESP32 + MPU6050 quadcopter to hover calmly instead of flipping straight into the ceiling.",
    status: "now",
    color: "#FFBD2E",
    unlocks: [{ label: "Drone with MPU6050", href: "#now" }],
  },
  {
    date: "Next",
    title: "???",
    shortTitle: "???",
    icon: Lock,
    desc: "Whatever suspiciously ambitious rabbit hole ruins my sleep schedule next.",
    status: "locked",
    color: "var(--text-3)",
    unlocks: [],
  },
];
