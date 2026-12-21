# dots - Voronoi Stippling Art Generator

Project page: [www.shenouda.nl/dots](https://www.shenouda.nl/dots/).


[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/joe-shenouda/dots/badge)](https://securityscorecards.dev/viewer/?uri=github.com/joe-shenouda/dots)

**Round 2 additions:** SVG vector export, five colour palettes (classic, blueprint, sunset, inverted, forest) and a before/after comparison slider.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[![CI](https://github.com/joe-shenouda/dots/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joe-shenouda/dots/actions/workflows/ci.yml) [![Live demo](https://img.shields.io/badge/Live%20demo-online-2ea44f?style=flat-square)](https://joe-shenouda.github.io/dots/)

Turn any photo into dot art in your browser. **dots** rebuilds a picture from thousands of points: dots are packed more densely where the image is dark and sparser where it is light, so the shape of your photo emerges from the dots alone. The technique is the classic *Weighted Voronoi Stippling* by Adrian Secord.

**Live demo:** https://joe-shenouda.github.io/dots/

![Voronoi Stippling Art Generator with the example photo rendered as dot art](screenshot.png)

![dots demo: the example photo rendering into dot art](demo.gif)

## Features

- **Use your own image** - upload a photo (`image/*`).
- **Built-in example** - a default image is loaded for you so you can try it in one click.
- **Tunable output**:

  | Control | Range | Default | Effect |
  |---|---|---|---|
  | Points density | 10 - 200 | 40 | How many stipple points are placed |
  | Iterations | 10 - 200 | 30 | Relaxation passes that settle the dots |
  | Point size | 0.5 - 5 | 1.5 | Radius of each rendered dot |

- **Style presets** - **Balanced** (40 / 30 / 1.5), **Fine detail** (18 / 60 / 1.1) and **Bold dots** (90 / 24 / 2.4) set the three parameters in one click; the active preset is highlighted and exposed with `aria-pressed`.
- **Large uploads are clamped** - uploaded images are scaled to fit 800x600 before processing so a 12-megapixel photo cannot freeze the tab.
- **Start Processing** - generates the stippled version on a canvas; the progress line is a live region (`aria-live`) for screen readers.
- **Download Image** - exports the result as an image you can keep.
- **Runs offline** - D3 delaunay is vendored in `vendor/` (no CDN requests); the page loads only the example photo from the network.

## Usage

1. Open the live demo (or `index.html` locally).
2. Keep the example image or choose your own.
3. Adjust points density, iterations and point size.
4. Click **Start Processing** and wait for the dots to fill in.
5. Click **Download Image** to save the result.

## How it works

1. The image is drawn to a canvas and converted to grayscale.
2. Seed points are distributed over the image, weighted by darkness so darker areas start with more points.
3. For the selected number of iterations each point moves toward the centroid of its Voronoi cell (weighted Lloyd relaxation).
4. The final point set is rendered as circles of the chosen point size.

## Tech

- `index.html` + `helpers.js` + vendored `vendor/d3-delaunay.v6.min.js`; open `index.html` from disk or host it on any static host.
- Vanilla JavaScript, HTML canvas, a blob Web Worker for the stippling loop and D3 delaunay - no build step and no server.

## Files

| File | Purpose |
|---|---|
| `index.html` | The app: UI, styles and the stippling algorithm |
| `helpers.js` | Size clamping and style presets (unit tested) |
| `vendor/d3-delaunay.v6.min.js` | Vendored D3 delaunay library (v6) |
| `tests/index.test.mjs` | Node test suite |
| `.github/workflows/ci.yml` | Lint + tests on every push |
| `LICENSE` | MIT |
| `README.md` | This file |

## Tests and CI

```bash
npm run lint   # node --check helpers.js
npm test       # node --test tests/*.test.mjs
```

The tests check the 800x600 dimension clamping (no upscaling, zero/invalid input), the three presets and their ranges, that no external d3js.org CDN reference remains, that every control/preset/accessibility attribute exists in `index.html`, and that the inline scripts parse.

## Roadmap

- **More export formats:** high-DPI PNG (2x/4x) and PDF export alongside SVG.
- **Edge-preserving stippling:** optional edge-aware point placement and per-palette transparent backgrounds.
- **Shareable presets:** encode density, iterations, palette and image hash in the URL to reproduce a look.
- **Built-in gallery:** a few bundled sample images with one-click style presets.

## Credits

- Algorithm: *Weighted Voronoi Stippling* by Adrian Secord.
- Implementation and design: Joe Shenouda.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
