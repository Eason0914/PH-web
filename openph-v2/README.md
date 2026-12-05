# OpenPH v2 (Independent Preview)

Standalone, zero-dependency static preview of **OpenPH** — designed for side-by-side comparison on GitHub Pages without modifying any existing sites or server configurations.

## Structure

- `index.html` — Efficiency-first Campus Utility Launcher (Spotlight search + frequent tools dock + live IB / AP / GPA & Schedule Conflict workbench)
- `study.html` — Curated Study Hub (CN-direct external links + in-page study brief reader + login-gated submission)
- `board.html` — Campus Pain-Point Wish Board (frictionless public voting with anti-spam guard + strict verified-vote counting + login-gated submission)
- `impact.html` — English Admissions-Grade Impact Report (placeholder sample dataset clearly labeled)

## Local Preview

```bash
python3 -m http.server 8770 --directory openph-v2
```

Open `http://localhost:8770`.

## GitHub Pages Side-by-Side Preview

All asset and page links are relative, with zero external CDN or Google Fonts requests. Copy the contents of `openph-v2/` into a subdirectory (e.g., `v2/`) on the `gh-pages` branch to preview side-by-side with the existing preview at `/`.
