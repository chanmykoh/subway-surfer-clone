# Bikini Otter

An original 3D endless runner for phones and desktop. Steer an otter in a swim ring along a seaside funfair pier as it changes from golden hour to dusk to lantern night.

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Change lane | Swipe left or right | ← → or A D |
| Jump | Swipe up | ↑, W or Space |
| Belly-slide (or drop, in mid-air) | Swipe down | ↓ or S |
| Pause | Pause button | P or Esc |
| Sound on or off | Speaker button | M |

The swim ring absorbs one crash. Collect 40 shells to earn a new one.

## Run locally

There is no build step or install. Serve the `public` folder:

```sh
npx serve public
```

Opening `index.html` directly from disk will not work, because its files use paths from the site root.

## Deploy to Vercel

Import this repository at [vercel.com/new](https://vercel.com/new) and select Deploy. `vercel.json` already sets the framework to "Other" and the output directory to `public`. No environment variables are needed.

## Layout

```
public/
  index.html      page and menus
  css/style.css   interface styles
  js/game.js      game, 3D models, sound
  vendor/         three.js r128 (MIT licence)
vercel.json       output folder and headers
```

Useful settings in `public/js/game.js`: `speedAt` (pace), `ZL` (zone length in metres), `RING_COST` (shells per new ring) and `zones` (colours and scenery).
