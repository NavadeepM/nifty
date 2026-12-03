# Nifty

**Make room for the good stuff.** Nifty is a responsive, local-first collection of everyday browser utilities. It is built with React, TypeScript and Vite.

## Run locally

```bash
git clone https://github.com/NavadeepM/nifty.git
cd nifty
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Current tool collection

- **Developer:** JSON formatter, JSON/CSV conversion, Base64, URL encoding, UUID generation, JWT decoder, regex tester, HTML escaping, CSS minifier, SQL formatter, number-base converter and SHA-256.
- **Text:** case conversion, word counter, Lorem ipsum, duplicate-line removal, line sorting, text reversal, Markdown cleanup and line comparison.
- **Images:** resize, compress, convert to PNG/JPEG/WebP, grayscale, flip, inspect dimensions and export Base64.
- **PDF:** merge, split selected pages, inspect metadata and rotate pages.
- **Data:** JSON to CSV and CSV to JSON.
- **Design:** HEX/RGB/HSL conversion, CSS gradients and WCAG contrast checking.
- **Security:** local password generation and SHA-256 hashing.
- **Utilities:** timestamp conversion, common unit conversion, percentage and number-base calculators.
- **Files:** file information, ZIP creation and ZIP extraction.
- **Media:** audio/video file information.

## Privacy

Text and supported files are processed in the browser. PDF operations use pdf-lib; ZIP operations use JSZip. Nifty does not upload selected files to an application server. Browser capabilities and file size may limit processing.

## Deployment

Import this repository into Vercel. Use the default Vite settings:
- Build command: `npm run build`
- Output directory: `dist`

No environment variables are required for the current feature set.

## Important

The catalog is intentionally expandable. Each listed feature should be validated with real sample files and edge cases before being considered production-ready. No advertisements, sponsorships, sponsored placements or tracking scripts are included.
