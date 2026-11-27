<div align="center">

<img src="./public/og-image.webp" alt="Shajin Ahsan Shuvo — Curious about everything. Certain about nothing." width="100%" />

<br />
<br />

# shajin.me

**Curious about everything. Certain about nothing.**

My portfolio, built like I build everything else: take it apart, understand it, put it back better.

<br />

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

**[Live site →](https://shajin.me)**

</div>

<br />

```text
shajin@me ~ % whoami
shajinahsan

shajin@me ~ % cat about.txt
CSE student at CUET, Chittagong.
Hardware x software. Arduino and ESP32 on the bench, Next.js on the screen.
Currently teaching a drone to stand still.

shajin@me ~ % ls ~/projects
web/  systems/  embedded/  experiments/
```

---

## The tour

| Section       | What's there                               | The interesting part                                                                                             |
| ------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Hero**      | Name, portrait, interactive terminal, glow | The glows are radial gradients with a flat core, not CSS `blur()`. Safari butchers big blurs. The terminal is real. |
| **About**     | Bio, skills, hobbies                       | Includes an interactive IC pinout skills diagram (`SIP` on narrow cards, `DIP` on wide).                         |
| **Education** | Academic timeline and a skill tree         | The tree shows what each thing I learned _unlocked_. Older nodes fold away so it never grows taller.             |
| **Academy**   | Dedicated GoLinux Academy showcase         | Live 42-level Linux wargame across 5 mastery stages running in-browser Alpine 3.21 WebAssembly + GLFS overlays.  |
| **Work**      | Seven project cards                        | Six of them are hand-built simulations of the actual hardware or software.                                       |
| **Now**       | What I'm doing this month                  | A full-width drone simulation: a gust shoves it off its hover point, it overshoots, corrects, and locks back on. |
| **Contact**   | A form that sends real email               | Server Action, validation, honeypot. No form service in the middle.                                              |

The weather card in the Work section shows live Dhaka weather, cached for 10 minutes.

---

## Eight animations, zero animation libraries

Every moving thing on this site is CSS keyframes or SVG's built-in timing (SMIL). No GSAP, no Framer Motion, no canvas, no JavaScript animation loop.

| Where                      | What you're watching                                                                      | How                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **GoLinux card**           | Snapshot restores, `.pack` bundles stream from R2 through SW to v86, TinyCC runs, OPFS syncs | One shared 10s CSS loop with SVG wire draws                                      |
| **GoLinux Academy**        | Player locates `.cipher.b64`, decodes a secret, SHA-256 verifies, and `/root` swaps live  | One shared 12s CSS loop across a split-pane wargame UI                           |
| **Drone card**             | A drone tilts in a gust and levels itself while a gyro trace draws and motor bars shift   | One shared 6s CSS loop, so every part stays in sync                              |
| **Remote Wall Socket**     | ESP32 raises a pin, the relay snaps shut, a bulb lights up                                | CSS keyframes: wires that draw themselves, opacity swaps, a flickering filament  |
| **Line Following Car**     | A car drives a track while a sensor dot and motor bars track the curves                   | SVG `animateMotion`, with the readouts generated from the track's real curvature |
| **Tesla Dashcam**          | A viewfinder with a pulsing detection box and an event timeline                           | Tailwind and SVG                                                                 |
| **Face Attendance Logger** | Faces get scanned, matched against a database, and logged. One person is never recognised | A 14s CSS loop, one keyframe per face                                            |
| **Now**                    | The gust-and-recover simulation, in 3/4 view over a moving perspective grid               | SVG SMIL on a single timeline                                                    |

All of them respect `prefers-reduced-motion`: visitors who ask for less motion get a still frame that still tells the story.

---

## Try the terminal

Look right under the **Hero** and let it type itself out. Then it's yours.

```text
help          list commands
about         who I am
skills        what I work with
projects      things I've built
contact       say hi
open <x>      jump to a section (work, about, skills, education, now, contact)
theme         switch light / dark, from inside the terminal
neofetch      system info
clear         clear the screen
```

`↑` / `↓` for history, `Tab` to complete, `Ctrl+L` to clear. On a phone, tap the shortcut buttons under it.

There are a few commands `help` won't tell you about. Think like a recruiter. Or like someone who just got `permission denied`.

---

## Under the hood

- **Server components by default.** Most of the page renders on the server. Interactive client components handle the theme toggle, mobile navigation, terminal, contact form, section interactions and games.
- **Static, with fresh data.** The page is prerendered, and the weather is fetched inside a `"use cache"` function that revalidates every 10 minutes. If the API fails, the card says so instead of breaking the page.
- **Content lives in `data/`.** Projects, skills, the skill tree and the "Now" section are plain TypeScript objects. Changing what the site says doesn't mean touching a component.
- **Dark mode without the flash.** `next-themes` sets a class before first paint, and Tailwind's `dark:` variant is wired to it.
- **Contact form.** A Server Action validates input, rejects bots with a hidden honeypot field, and sends mail through [Resend](https://resend.com). Your message is kept in the form if sending fails.
- **Social previews.** The Open Graph image is a 1200x630 JPEG (`public/og-image.jpg`), with everything important inside the middle 630x630 square. Facebook crops link previews to 1:1 in some places, and this survives it.
- **Fonts** through `next/font`: Inter, Instrument Serif and JetBrains Mono.

---

## Run it locally

You'll need Node 20.9 or newer (Vercel builds it on 24.x).

```bash
git clone https://github.com/ShajinAhsan/personal-portfolio.git
cd personal-portfolio
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable               | Needed for                   | If it's missing                                    |
| ---------------------- | ---------------------------- | -------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Metadata, sitemap, robots    | Falls back to `https://shajin.me`                  |
| `RESEND_API_KEY`       | The contact form             | The form shows a friendly "not set up yet" message |
| `CONTACT_TO_EMAIL`     | Where messages are delivered | Defaults to my inbox                               |
| `CONTACT_FROM_EMAIL`   | The sender address           | Defaults to Resend's test sender                   |
| `OPENWEATHER_API_KEY`  | The live weather card        | The card shows "Live data unavailable right now"   |
| `UPSTASH_REDIS_REST_URL` | Contact-form rate limiting | Rate limiting is disabled; the form still sends |
| `UPSTASH_REDIS_REST_TOKEN` | Contact-form rate limiting | Rate limiting is disabled; the form still sends |
| `DEV_ORIGIN`           | LAN testing in `next dev`    | Defaults to `192.168.68.102`                       |

The site runs fine with none of these set. It just can't send email or show live weather; rate limiting is disabled until both Upstash values are present. Keep keys in `.env.local` and never commit them. They're only ever read on the server.

### Scripts

```bash
npm run dev        # local dev server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run check      # typecheck + lint + build
```

---

## Map of the repo

```text
app/
  layout.tsx            fonts, metadata, theme provider
  page.tsx              the page, section by section
  actions.ts            contact form Server Action (Resend)
  error.tsx, not-found.tsx, global-error.tsx   status screens
  icon.svg              site icon
  globals.css           design tokens + every keyframe
components/
  Hero, About, Education, Work, Now, Contact, Footer, Header
  ProjectCard.tsx       shared project shell + tags/actions
  *Card.tsx             bespoke project preview scenes
  DroneScene.tsx        the Now section SVG (server-rendered)
  AnimationPauser.tsx   pauses CSS/SMIL animation offscreen
  AboutIntro.tsx        the one small client piece of About
  StatusScreen.tsx      shared 404/500 layout
  TerminalCard.tsx      the interactive terminal
  Learning.tsx          the learning timeline
  Skills.tsx            the skills section
  ThemeToggle, MobileMenu, ContactForm
data/                   profile, projects, skills, learning, now
lib/weather.ts          cached OpenWeather fetch
```

---

## Make it yours

If you're forking this, change the words first:

1. **`data/profile.ts`** has your name, links, emails and nav.
2. **`data/skills.ts`** has the skill groups.
3. **`data/learning.ts`** has the skill tree. Add a node when you learn something new, and set `status` to `"done"`, `"now"` or `"locked"`.
4. **`data/now.ts`** has the "Now" section text.
5. **`data/projects.ts`** has the project cards' text.
6. **`public/portrait.webp`** is the photo. Swap it for yours.

Project cards share a shell in `components/ProjectCard.tsx`; each preview scene is bespoke. A new project means adding data and a preview component.

---

## Deploy

Built for [Vercel](https://vercel.com). Import the repo, add the environment variables above, and set `NEXT_PUBLIC_SITE_URL` to your real domain. Until you verify a domain in Resend, keep the default test sender.

After changing the social preview image, paste the URL into Facebook's Sharing Debugger and scrape again, because it caches aggressively.

---

## Design notes

- **Palette:** a warm off-white (`#FCFCF9`) and a near-black (`#10100F`) with three accents. Lime (`#E6FF55`) is the signature. The two Bangladesh flag colors, green (`#006A4E`) and red (`#F42A41`), show up in small, intentional places.
- **Type:** Inter for UI and headlines, Instrument Serif for the voice, JetBrains Mono for everything that feels like a label or a readout.
- **Tone:** mono labels like `(04) — Work`, terminal windows, and "simulated, not live data" printed on every simulation.

---

## The bug museum

Things that broke while building this, kept here because they were worth learning:

- **Big `blur()` glows look wrong in Safari.** They get clipped to a hard edge. Replaced with radial gradients that have a flat core.
- **A 12-column grid with `gap-8` overflows at 320px.** Eleven gaps of 32px don't fit. Column gaps now only apply where the columns actually exist.
- **The mobile menu needs a bounded panel.** It now has its own viewport-aware height and native scrolling for short or landscape screens.
- **Throwing inside a `"use cache"` function fails the build.** The weather fetch catches its own errors and returns `null`.
- **Pasting `module.exports = {...}` into `next.config.ts` deleted the Tailwind loader.** Hello, `Unknown at rule: @custom-variant`.

---

## Credits

The first draft of the design was a single-file prototype generated with Meta AI. I rebuilt it as a Next.js app, pair-programming with AI along the way, and designed and wrote everything that makes it mine: the simulations, the terminal, the content.

Icons by [Lucide](https://lucide.dev). Fonts from Google Fonts.

## License

Feel free to read the code and learn from it. The name, photo, copy and project write-ups are mine. Please don't ship them as yours.
