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
    desc: "My very first weather site from 2022. Somehow still alive on Firebase, faithfully telling people it's hot outside. Might finally give it a 2026 glow-up (maybe).",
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
    title: "Autonomous Car",
    subtitle: "Object Detection & Perception",
    desc: "Teaching Python, OpenCV, and YOLO to spot cars, trucks, pedestrians, traffic signs, and lanes in real time — plus estimate distance so the car politely avoids hitting anything.",
    tags: ["Python", "OpenCV", "YOLO", "Object Detection", "Lane Tracking"],
    year: "2026",
    category: "Computer Vision",
    status: "prototype",
    statusLabel: "Prototype",
  },
  {
    n: "03",
    title: "Drone with MPU6050",
    subtitle: "Gyro Stabilization • WIP",
    desc: "An ESP32 + MPU6050 quadcopter prototype currently learning the hardest lesson in physics: how to hover without immediately panicking into the nearest wall.",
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
    desc: "WiFi-controlled wall socket powered by an ESP-01 and a relay. Officially \"home automation curiosity\" — unofficially built so I never have to get out of bed to hit a switch.",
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
    desc: "An Arduino Nano car with 5 IR sensors and a PID loop. Follows a black tape line with dramatic dedication and stops before headbutting obstacles.",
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
    desc: "The official end of proxy attendance. Reads a live camera feed, turns each face into a 128-D embedding, matches it against a database, and logs timestamps straight to an admin dashboard.",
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
    desc: "Yes, a full Alpine Linux 3.21 machine stuffed inside a regular browser tab via v86 WebAssembly and xterm.js. Wakes a ~5.1 MiB snapshot in under a second, demand-pages a 256 MiB ext4 disk through 72 hybrid Service Worker bundles, and saves your files in OPFS with zero backend.",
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
];

export const projectCount = projects.length;

const projectsByNumber = new Map<string, Project>(
  projects.map((entry) => [entry.n, entry]),
);

export function getProject(n: string) {
  const project = projectsByNumber.get(n);

  if (!project) {
    throw new Error(`Unknown project number: ${n}`);
  }

  return project;
}
