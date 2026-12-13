# shajin.me

Personal portfolio of **Shajin Ahsan Shuvo** — CSE student at CUET working across Linux systems, web software, and embedded hardware.

**Live:** [shajin.me](https://shajin.me)

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components) & React 19
- **Styling:** Tailwind CSS v4 & `next-themes`
- **3D & Motion:** Three.js (lazy-loaded WebGL scenes with SVG fallbacks), CSS keyframes, and SMIL
- **Backend:** Next.js Server Actions, Resend (email), Upstash Redis (rate limiting), OpenWeather API

## Highlights

- **3D Engineering Workbench Hero** — Procedural Three.js desk scene with animated displays and dim tungsten lamp, falling back cleanly to SVG when WebGL or motion is reduced.
- **3D Drone PID Lab** — Real-time 6-DOF quadcopter stabilization simulation with live telemetry HUD, wind gusts, and toggleable IMU axes.
- **GoLinux Academy & Work** — Editorial overview of [GoLinux Academy](https://academy.golinux.app) with an animated Tux SVG scene, plus 7 project cards with custom simulations and cached live Dhaka weather.
- **Performance & SEO** — Offscreen animation pausing, static 3D mesh batching, Schema.org JSON-LD `@graph`, `sitemap.xml`, `robots.txt`, web manifest, and `/llms.txt`.

## Run Locally

Requires Node.js `>= 20.9.0`.

```bash
git clone https://github.com/ShajinAhsan/personal-portfolio.git
cd personal-portfolio
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev        # Start local dev server
npm run build      # Create production build
npm run start      # Serve production build
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript check
npm run check      # Run typecheck, lint, and build
```

## Environment Variables

All variables are optional for local development (the site still runs without them; email, rate limiting, and live weather degrade gracefully).

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL for metadata, sitemap, and robots (defaults to `https://shajin.me`) |
| `RESEND_API_KEY` | Enables the contact form via Resend |
| `CONTACT_TO_EMAIL` | Destination email for contact submissions |
| `CONTACT_FROM_EMAIL` | Sender address for Resend |
| `OPENWEATHER_API_KEY` | Live Dhaka weather card (cached for 10 min) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Contact form rate limiting |
| `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` | Optional search engine verification tags |
| `DEV_ORIGIN` | Optional LAN origin for `next dev` |

## License

Feel free to read the code and learn from it. The name, portrait, copy, and project write-ups are personal — please don't ship them as your own.
