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

## Run it on your own machine

The pages expect to live at `/atlas/`. Clone this repo into a folder named `atlas`, then from the folder above it run:

```
python -m http.server 8000
```

Open http://localhost:8000/atlas/

## Credits

Made by Doug Cashio, https://cashio.us

Three.js is copyright its authors and used under the MIT license in `vendor/three@0.185.1/LICENSE`.
