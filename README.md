# dots - Voronoi Stippling Art Generator

Turn any photo into dot art in your browser. **dots** rebuilds a picture from thousands of points: dots are packed more densely where the image is dark and sparser where it is light, so the shape of your photo emerges from the dots alone. The technique is the classic *Weighted Voronoi Stippling* by Adrian Secord.

**Live demo:** https://joe-shenouda.github.io/dots/

## Features

- **Use your own image** - upload a photo (`image/*`).
- **Built-in example** - a default image is loaded for you so you can try it in one click.
- **Tunable output**:

  | Control | Range | Default | Effect |
  |---|---|---|---|
  | Points density | 10 - 200 | 40 | How many stipple points are placed |
  | Iterations | 10 - 200 | 30 | Relaxation passes that settle the dots |
  | Point size | 0.5 - 5 | 1.5 | Radius of each rendered dot |

- **Start Processing** - generates the stippled version on a canvas.
- **Download Image** - exports the result as an image you can keep.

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

- Single self-contained `index.html`; open it from disk or host it on any static host.
- Vanilla JavaScript, HTML canvas and the D3 library (D3 Observable Framework) - no build step and no server.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app: UI, styles and the stippling algorithm |
| `LICENSE` | MIT |
| `README.md` | This file |

## Credits

- Algorithm: *Weighted Voronoi Stippling* by Adrian Secord.
- Implementation and design: Joe Shenouda.

## License

MIT - see [LICENSE](LICENSE).

Created by [Joe Shenouda](https://www.shenouda.nl) - [shenouda.nl](https://www.shenouda.nl)
