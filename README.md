# NKfyKit

Premium, black-and-white, browser-based image and document toolkit. NKfyKit runs fully in the browser — no uploads, no accounts, no watermarks.

## What's inside

- **43 tools** across Image, Document, Smart/Utility, and Social/Platform categories
- **Local-first processing** using Canvas, `pdf-lib`, `pdfjs-dist`, `jsPDF`, `docx`, `mammoth`, `exifr`, `qrcode`, `JSZip`, and `heic2any`
- **Consistent tool workspace** with drag-and-drop upload, previews, settings, progress, output preview, download, and reset
- **SEO-friendly SPA** with per-page metadata, sitemap, and robots
- **Monochrome UI** (pure white, black, neutral grays) with responsive layouts

## Key tools

- Image: convert (JPG/PNG/WEBP/AVIF/BMP/GIF), resize, compress, smart target-size compressor, enhance, crop, rotate/flip/filters, background remover, image-to-PDF, PDF-to-image, metadata viewer, EXIF remover, watermark, passport photo maker
- Document: PDF compress/merge/split, PDF-to-DOCX (text extraction), DOCX-to-PDF, TXT-to-PDF
- Smart/Utility: screenshot cleanup, social thumbnail maker, QR code generator, favicon generator, image-to-Base64, color picker, image quality analyzer, image format analyzer

> Notes: Background removal uses an on-device edge-flood heuristic (best for simple/contrasting backgrounds). PDF-to-DOCX extracts selectable text; complex layouts may simplify. DOCX-to-PDF preserves text/paragraph structure but not complex page layout. PDF compression rasterizes pages to reduce size.

## Run locally

```bash
cd nkfykit
npm install
npm run dev
```

## Scripts

- `npm run dev` — start Vite dev server
- `npm run typecheck` — TypeScript check
- `npm run build` — typecheck + production build
- `npm run preview` — preview the production build

## Deploy to Vercel

This repository is the project root, so Vercel needs no extra configuration. `vercel.json` sets the Vite framework, build command, output directory, and an SPA rewrite (all routes fall back to `index.html`).

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Authorize the Vercel GitHub app for the `Nabinkdk7/nkfykit` repository (it is private).
3. Import the repo. Vercel auto-detects Vite and runs:
   - Install: `npm install`
   - Build: `npm run build`
   - Output: `dist`
4. Deploy. Every push to `main` triggers a new production deployment, and pull requests get preview URLs.

Node is pinned to `22.x` via `engines` so the build matches CI. The `CI` GitHub Actions workflow runs `npm ci`, `npm run typecheck`, and `npm run build` on every push to catch errors before Vercel does.

The canonical URL is derived from the domain the app is served on, or from `VITE_SITE_URL` when that environment variable is set. If you attach a custom domain, update the fixed URLs in `index.html`, `public/robots.txt`, and `public/sitemap.xml`, and optionally set `VITE_SITE_URL` to the custom domain in Vercel project settings.

## Project structure

```
nkfykit/
  public/              # favicon, robots, sitemap
  src/
    components/        # shared UI (header, footer, dropzone, workspace, primitives)
    data/              # tool registry (single source of truth)
    hooks/             # page meta, object URL helpers
    lib/               # image/pdf/zip/utils processing
    pages/             # Home, Tools directory, Tool, About, Privacy, 404
    tools/             # one component per tool + registry map
    App.tsx            # router + layout
    main.tsx           # entry
    index.css          # global styles
```

## Privacy

Processing happens in your browser. Files are read into local memory for the current tab session and exported as downloads. No file-upload backend is included.
