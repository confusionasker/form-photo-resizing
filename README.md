# FormPhoto — Exam & Job Form Photo/Signature Resizer

A 100% client-side web application built with **React 18**, **TypeScript**, **Vite**, and **Tailwind CSS** for resizing and compressing photos and signatures to exact pixel dimensions and KB limits for Indian government exams and official forms (IBPS, SSC, UPSC, PAN Card, Passport).

## Key Features

- **100% Browser-Only Processing:** Uses the HTML5 `<canvas>` API locally—zero server uploads.
- **Quick Exam Presets:** One-click presets for IBPS / SSC Photo (`200×230 px`, `20–50 KB`), Exam Signature (`140×60 px`, `10–20 KB`), PAN Card Photo (`213×213 px`, `20–50 KB`), UPSC Photo (`350×350 px`, `20–300 KB`), Passport Photo (`413×531 px`, `50–200 KB`), and Custom Mode.
- **Exact KB Binary Search Compression:** Automatically searches JPEG quality (`0.05`–`1.0`, up to 12 passes) to achieve the highest visual quality strictly `<= targetMaxKb`, with a white `#FFFFFF` background fill for transparent PNGs and a manual Quality Slider override.
- **SEO & AdSense Ready:** Semantic HTML, How-to-Use steps, Exam Photo Size Guide table, FAQ accordion, Privacy/Terms/Contact modals, and commented AdSense placeholder slots.

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Production Build

```bash
npm run typecheck
npm run build
```

Static assets are generated in `dist/`.

## Deploy

### Cloudflare Pages
1. Connect your repository in Cloudflare Pages.
2. **Build command:** `npm run build`
3. **Build output directory:** `dist`
4. **Node version:** `18` or `20+` (optional `NODE_VERSION=20` env var)

### Vercel
1. Import the project in Vercel (Vite framework preset is auto-detected).
2. **Build Command:** `npm run build`
3. **Output Directory:** `dist`
