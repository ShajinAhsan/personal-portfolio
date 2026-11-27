export type ProjectStatus = "live" | "wip" | "prototype";

export type Project = {
  n: string;
  title: string;
  subtitle: string;
  desc: string;
  tags: readonly string[];
  year: string;
  category: string;
  status: ProjectStatus;
  statusLabel: string;
  github?: string;
  liveUrl?: string;
  secondaryUrl?: { label: string; href: string };
};

export const projects: Project[] = [
  {
    n: "01",
    title: "Weather App",
    subtitle: "Live Weather Dashboard",
    desc: "My first weather website built in 2022. Live weather data with clean UI. Deployed on Firebase - still running. Looking forward to upgrading it using latest technology in 2026.",
    tags: ["React.js", "Weather API", "Firebase", "Tailwindcss"],
    year: "2022",
    category: "Live Weather",
    status: "live",
    statusLabel: "Live",
    github: "https://github.com/shajinahsan/shajin-weather",
    liveUrl: "https://shajin-weather.web.app",
  },
  {
    n: "02",
    title: "Tesla Dashcam Insight",
    subtitle: "Video Analysis Tool",
    desc: "Parses hours of Tesla dashcam footage to surface interesting events — detects lane changes, near-misses, and extracts clips automatically. Built for researchers and curious owners.",
    tags: ["Python", "OpenCV", "Video Processing"],
    year: "2026",
    category: "Computer Vision",
    status: "prototype",
    statusLabel: "Prototype",
  },
  {
    n: "03",
    title: "Drone with MPU6050",
    subtitle: "Gyro Stabilization • WIP",
    desc: "Upcoming drone project using MPU6050 gyro sensor for stabilization. ESP32 + flight controller logic — work in progress, learning flight dynamics.",
    tags: ["ESP32", "MPU6050", "Gyro"],
    year: "2026",
    category: "In the lab",
    status: "wip",
    statusLabel: "Building",
  },
  {
    n: "04",
    title: "Remote Wall Socket",
    subtitle: "Relay Module • ESP32",
    desc: "Remote controlled wall socket using relay module. Control home appliances from distance using ESP-01 WiFi module. Built for home automation curiosity.",
    tags: ["ESP32", "Relay Module", "Circuits"],
    year: "2024",
    category: "Internet of Things",
    status: "prototype",
    statusLabel: "Prototype",
  },
  {
    n: "05",
    title: "Line Following Car",
    subtitle: "Robotics • Sensors",
    desc: "Autonomous line-following car using IR sensors and Arduino. PID tuned, obstacle aware.",
    tags: ["Arduino Nano", "IR Sensors"],
    year: "2023",
    category: "Autonomous",
    status: "prototype",
    statusLabel: "Prototype",
  },
  {
    n: "06",
    title: "Face Attendance Logger",
    subtitle: "Computer Vision • Real-Time",
    desc: "Replaces manual roll calls. It reads a live camera feed, detects every face in the frame, turns each one into a 128-dimensional embedding, and matches it against a pre-encoded database. Every match lands on an admin dashboard with a timestamp.",
    tags: ["Python", "OpenCV", "Face Embeddings", "SQLite / PostgreSQL"],
    year: "2026",
    category: "Computer Vision",
    status: "prototype",
    statusLabel: "Prototype",
  },
  {
    n: "07",
    title: "GoLinux",
    subtitle: "Browser Linux VM • WebAssembly",
    desc: "An ultra-lightweight Alpine Linux 3.21 machine running 100% inside a browser tab via v86 WebAssembly and xterm.js. Restores a ~9.1 MiB pre-warmed memory snapshot in under a second, demand-pages a 1 GiB ext4 disk through hybrid Service Worker bundles, and persists files locally in OPFS with zero backend.",
    tags: [
      "WebAssembly",
      "v86",
      "Alpine Linux",
      "xterm.js",
      "Service Worker",
      "Cloudflare Workers",
    ],
    year: "2026",
    category: "Systems & WASM",
    status: "live",
    statusLabel: "Live",
    liveUrl: "https://golinux.app",
    secondaryUrl: { label: "Terminal", href: "https://terminal.golinux.app" },
    github: "https://github.com/shajinahsan/golinux",
  },
  {
    n: "08",
    title: "GoLinux Academy",
    subtitle: "Interactive Linux Wargame • 42 Levels",
    desc: "An OverTheWire Bandit-style Linux wargame built on top of GoLinux's Alpine 3.21 WebAssembly VM. Features 42 hands-on challenges across 5 mastery stages — swapping per-level GLFS filesystem overlays in-place without rebooting, backed by server-gated R2 packs, HMAC progress cookies, and optional OAuth + D1 cloud sync.",
    tags: [
      "Alpine Linux",
      "WebAssembly",
      "Cloudflare Workers",
      "R2 & D1",
      "Custom GLFS",
      "OAuth",
    ],
    year: "2026",
    category: "Linux Wargame",
    status: "live",
    statusLabel: "Live",
    liveUrl: "https://academy.golinux.app",
  },
];

export const projectCount = projects.length;

export function getProject(n: string) {
  const project = projects.find((entry) => entry.n === n);

  if (!project) {
    throw new Error(`Unknown project number: ${n}`);
  }

  return project;
}
