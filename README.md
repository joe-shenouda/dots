# dots — Generative Geometric & Voronoi Stippling Art Studio

**Windows desktop app:** download the desktop build from the [latest release](https://github.com/joe-shenouda/dots/releases/latest) (dots-Setup-1.2.0.exe installer, plus a portable dots.exe). It wraps the same app in a native Tauri window using WebView2. Builds are unsigned while code-signing certificate secrets are not configured, so Windows SmartScreen may show an "Unknown publisher" warning; verify the SHA-256 against SHA256SUMS-desktop.txt.

Project page: [www.shenouda.nl/dots](https://www.shenouda.nl/dots/).

[![OpenSSF Scorecard](https://raw.githubusercontent.com/joe-shenouda/joe-shenouda/main/assets/badges/scorecard-dots.svg)](https://securityscorecards.dev/viewer/?uri=github.com/joe-shenouda/dots)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/joe-shenouda/dots/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joe-shenouda/dots/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/Live%20demo-online-2ea44f?style=flat-square)](https://www.shenouda.nl/dots/studio/)

Turn any photo (or built-in artwork) into publication-grade **geometric vector & dot art** 100% offline in your browser — powered by weighted Lloyd Voronoi relaxation (`d3-delaunay` vendored locally, zero external CDNs).

**Live demo:** [www.shenouda.nl/dots/studio](https://www.shenouda.nl/dots/studio/)

![dots - Generative Geometric Art Studio with the Stained Glass render mode and Gold Foil palette](screenshot.png)

![dots demo: switching between Voronoi stipple, stained-glass Voronoi, low-poly mesh and flow ribbons, then a Gold Foil Alpine Moon render](demo.gif)

## Features

- **6 Live Geometric Render Modes** *(switch instantly without re-running relaxation)*:
  1. **Voronoi Stipple** — Classic Weighted Voronoi Stippling (Adrian Secord).
  2. **Variable Halftone** — Luminance-modulated pop-art dot sizing.
  3. **Stained-Glass Voronoi** — Colored Voronoi cell mosaics with crisp borders.
  4. **Delaunay Low-Poly Mesh** — Faceted triangle meshes sampled from image centroids.
  5. **Constellation Mesh** — Connected star-graph edges and glowing nodes.
  6. **Flow-Field Ribbons** — Directional ink strokes driven by local darkness.
- **Built-in Offline Gallery + Drag-and-Drop Upload:** 4 procedural sample subjects (*Solar Eclipse*, *Alpine Moon*, *Spiral Wave*, *Sculpted Bust*) render automatically on page load with zero external image requests, or drop any local photo onto the studio.
- **Interactive Sculpting Brush:** Select **Repel** or **Attract** and drag directly across the canvas to organically sculpt point density before exporting.
- **8 Curated Color Palettes + True Photo Color Sampling:** Classic Ink, Blueprint, Sunset, Obsidian, Forest, Cyberpunk Neon, Risograph Duotone, and Gold Foil — plus an option to sample true RGB colors from your photo and export with a transparent background.
- **1x / 2x / 4x Print-Ready PNG & Multi-Mode Vector SVG Export:** Export every render mode as high-resolution PNG or true vector SVG (`<circle>`, `<polygon>`, `<line>`).
- **Shareable Preset URLs & Before/After Comparison Slider:** Copy a `?mode=...&palette=...` link to share exact looks and compare against the original image with a live split slider.

## Run Locally & Test

```bash
git clone https://github.com/joe-shenouda/dots.git
cd dots
python3 -m http.server 8000

# Lint & test
node --check helpers.js && node --check stipple.worker.js
node --test tests/index.test.mjs
```

## License

MIT — see [LICENSE](LICENSE). Built by [Joe Shenouda](https://www.shenouda.nl).
