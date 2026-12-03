# Growth

Growth is a visual, interactive library for learning algorithms by time complexity, from O(1) to O(n!). Each algorithm includes an animated step-through, Python source with the active line highlighted, complexity analysis, and practice activities.

## Features

- 88 algorithms grouped by time complexity
- Scrubbable visual traces for arrays, graphs, grids, trees, and more
- Complexity formulas, line-by-line cost tables, and measured growth charts
- Python examples and an in-browser runner
- Quizzes, hand-tracing exercises, and interactive learning tools
- English, Spanish, German, French, and Russian interface translations
- Dark mode, reduced-motion support, and accessible text descriptions

## Run locally

You’ll need Node.js and npm.

```sh
npm install
npm run dev
```

Vite prints a local URL in the terminal. To run the test suite:

```sh
npm test
```

## Build

```sh
npm run build
```

The static site is generated in `dist/`. To set the canonical site URL and generate absolute social image URLs and a sitemap, set `SITE_URL` when building:

```sh
SITE_URL=https://example.com/ npm run build
```

The build uses relative asset paths, so the site can also be hosted under a subdirectory.
