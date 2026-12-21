export type AcademyPillar = {
  order: string;
  title: string;
  summary: string;
};

export const academy = {
  title: "GoLinux Academy",
  role: "Founder & Creator",
  domain: "academy.golinux.app",
  url: "https://academy.golinux.app",
  startUrl: "https://academy.golinux.app/beginner",
} as const;

export const academyMetrics = [
  { value: "42", label: "Hands-on Levels" },
  { value: "05", label: "Mastery Stages" },
  { value: "0", label: "Setup Required" },
  { value: "Free", label: "Open Access" },
] as const;

export const academyPillars: readonly AcademyPillar[] = [
  {
    order: "01",
    title: "Real Linux, Zero Setup",
    summary:
      "Every session runs real Alpine Linux 3.21 in WebAssembly — go ahead and run rm -rf in a sandbox, your actual laptop stays completely unharmed.",
  },
  {
    order: "02",
    title: "Practice Over Lectures",
    summary:
      "No 40-minute slide decks. You poke around a real filesystem across 42 puzzles using shell tools, Git, Python, and C to hunt down each level's key.",
  },
  {
    order: "03",
    title: "Instant Swaps & Saved Progress",
    summary:
      "Verified answers unlock and mount the next level into /root in milliseconds without rebooting, with automatic local persistence and optional OAuth cloud sync.",
  },
];
