export type AcademyStage = {
  id: string;
  order: string;
  title: string;
  levels: string;
  summary: string;
  href: string;
};

export const academy = {
  title: "GoLinux Academy",
  url: "https://academy.golinux.app",
  startUrl: "https://academy.golinux.app/beginner",
  levels: 42,
  stagesCount: 5,
  tags: [
    "Alpine Linux",
    "WebAssembly",
    "Cloudflare Workers",
    "R2 & D1",
    "Custom GLFS",
    "OAuth",
  ],
} as const;

export const academyStages: readonly AcademyStage[] = [
  {
    id: "beginner",
    order: "01",
    title: "Beginner",
    levels: "Lvl 01–15",
    summary:
      "Navigation, dotfiles, permissions, find, grep, pipes, and stderr redirection.",
    href: "https://academy.golinux.app/beginner",
  },
  {
    id: "abeginner",
    order: "02",
    title: "Advanced Beginner",
    levels: "Lvl 16–29",
    summary:
      "Compound find, recursive grep, symlinks, diffs, nano/vi editing, ciphers, and nested archives.",
    href: "https://academy.golinux.app/abeginner",
  },
  {
    id: "competent",
    order: "03",
    title: "Competent",
    levels: "Lvl 30–34",
    summary:
      "Binary strings, SHA-256 verification, hex dump recovery (xxd), and jq JSON pipelines.",
    href: "https://academy.golinux.app/competent",
  },
  {
    id: "proficient",
    order: "04",
    title: "Proficient",
    levels: "Lvl 35–38",
    summary:
      "Stream surgery with sed, log analytics with awk, and deep Git commit/branch/stash forensics.",
    href: "https://academy.golinux.app/proficient",
  },
  {
    id: "expert",
    order: "05",
    title: "Expert",
    levels: "Lvl 39–42",
    summary:
      "TinyCC & Makefile debugging, Python binary protocol decoding, and a multi-stage capstone.",
    href: "https://academy.golinux.app/expert",
  },
];

export const academyFacts = [
  { k: "Runtime", v: "Alpine 3.21 · v86 WASM" },
  { k: "Level Swaps", v: "In-place GLFS v1 overlays" },
  { k: "Progression", v: "Private R2 + HMAC cookies" },
  { k: "Cloud Sync", v: "Optional OAuth + D1" },
] as const;
