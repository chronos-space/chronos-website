# Sources and licenses

Everything the film uses from outside this repository is CC0 (public domain):
no attribution is required, and it is given here anyway. Nothing downloaded is
committed; `fetch_assets.py` fetches it into `.cache/film/` from `assets.json`.
Retrieved December 5, 2026.

## Poly Haven (https://polyhaven.com, CC0)

- **Skies (HDRIs):** `qwantani_dusk_2_puresky` (chapters 1 to 3) and
  `syferfontein_1d_clear_puresky` (chapters 4 and 5).
- **Surface textures:** floors, asphalt, concrete, plaster, wood and plywood,
  listed under `textures` in `assets.json`.
- **Scanned props:** workshop and industrial objects (shelving, tool chest,
  tool cart, stools, lamps, hand tools, cardboard boxes, crates, barriers,
  a hand truck, potted plants and others), listed under `models`.

## MakeHuman (http://www.makehumancommunity.org, CC0)

- The people are MakeHuman bodies built with the **MPFB** Blender add-on
  (the add-on's code is GPL-3.0 and only runs at render time; nothing of it
  ships). Its base mesh, rigs and targets are CC0.
- Clothes, hair and skins come from the **MakeHuman system assets** pack
  (`makehuman_system_assets_cc0.zip`), CC0.

## From this repository

- The rover in chapters 3 to 5 and in the first Programs exhibit is the lab's
  own model, `rover-blender/chronos_rover.glb`.
- The glove in the third Programs exhibit is the lab's own rigged concept
  model, `glove-blender/chronos_sign_glove.blend`.
- The Chronos wordmark on the factory wall and the rooftop sign is
  `src/assets/chronos-logo.webp`.

## Made here

The airliner, the suitcase and backpack, the airport seating, the shipping
containers and quay cranes, the workbench, laptop and pegboard, the conveyor,
printers, machining centres and robot arms, the town, the expertise network,
the monitor and the lead-screw stage, and all lighting and camera work are
modelled in code in `kit/` and `shots/`. The monitor's screen is drawn here
too (`screens/workspace.html`): an invented application, no real client's. The aircraft, the
departures board and the machines are generic: they copy no real airline,
schedule or product.
