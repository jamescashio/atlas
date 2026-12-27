# Cashio Arms Atlas

114 interactive drawings of military aircraft, ships, missiles and vehicles from 20 countries and three joint programs.

**Open it: https://cashio.us/atlas/**

Each sheet has a live 3D model you can turn, scaled drawings, dimensions in imperial and metric units, sound effects and a list of sources. Everything is drawn from public sources. Figures that no one has published are marked as estimates, and the shapes are schematic.

## What is in here

| Path | What it is |
| --- | --- |
| `index.html` | The register: every sheet, search, size ladder and comparisons |
| `a-01/` to `x-04/` | One folder for each sheet |
| `img/`, `loop/`, `sfx/` | Card pictures, short preview clips and sound effects |
| `og/` | Pictures shown when a sheet is shared |
| `hall/` | The 3D front hall: six models from the sheets as plain geometry, and the code that draws them |
| `vendor/` | Three.js 0.185.1, used to draw the models |
| `tools/safety_check.py` | Checks every file for private data and broken links before it is published |
| `sheet.js` | Browser narration, playback timing, model finishes and wing outlines shared by the sheets |

## Spoken captions

Open the sheet menu and switch on **Spoken captions**. The browser remembers the setting. A demo opened from a link may ask for a tap on **Hear narration**. Sound effects have their own switch.

Each guided section waits for both the animation and the last spoken sentence, followed by a short pause. Replays hold at the next caption when needed. Skipping or stopping a tour interrupts the current voice. If the browser has no working voice, the original timed captions continue.

Run `node --test tools/check_narration.cjs` from the repo root to check timing and sheet integration without playing audio. When editing `sheet.js`, update its query string on each sheet to the first 12 characters of its SHA-256 digest. The test checks that every sheet loads the same revision.

## On a phone

Phones get the same page with less work for the browser: sections far from the screen are set aside until you reach them, a picture stands in while the model is built, and parts of the model too small to see are skipped. Larger screens are not affected. To see the full page on a phone, add `?full` to the address.

## Run it on your own machine

The pages expect to live at `/atlas/`. Clone this repo into a folder named `atlas`, then from the folder above it run:

```
python -m http.server 8000
```

Open http://localhost:8000/atlas/

## Credits

Made by Doug Cashio, https://cashio.us

Three.js is copyright its authors and used under the MIT license in `vendor/three@0.185.1/LICENSE`.
