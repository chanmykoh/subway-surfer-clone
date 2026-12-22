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

## Install it as an app

The site is a progressive web app: it installs to the home screen or desktop and plays offline after the first visit.

- **Android, Chrome and Edge:** tap the download button on the start screen, or use the browser's install option.
- **iPhone and iPad:** tap Share in Safari, then Add to Home Screen.

Installing needs HTTPS, which Vercel provides (`localhost` also works for testing).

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
  js/pwa.js       install button, service worker registration
  sw.js           offline support
  manifest.webmanifest, icons/, screenshots/   app name, icon and install listing
  fonts/          Chango and Outfit (SIL Open Font Licence)
  vendor/         three.js r128 (MIT licence)
design/
  app-icon.svg    editable app icon
vercel.json       output folder and headers
```

If you add, rename or remove a file the game needs, update the `FILES` list in `public/sw.js` too, or offline play will break.

Useful settings in `public/js/game.js`: `speedAt` (pace), `ZL` (zone length in metres), `RING_COST` (shells per new ring) and `zones` (colours and scenery).
