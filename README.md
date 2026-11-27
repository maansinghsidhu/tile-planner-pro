# Tile Planner Pro

A tile calculator that lays the tiles out rather than dividing the area up.

Most tile calculators work out the area of the room, divide it by the area
of the tile and add a percentage for waste. That answer is always short, and
it is short in a way that is hard to argue with, because it never says where
the tiles go. This one lays them out: it knows which tiles are cut, which
pieces are thrown away, which ones can be used somewhere else, and how much
grout the joints will take.

## What it does so far

The calculation engine is done and tested. The app around it is not built yet.

- **A room is laid out, not divided.** The engine places every tile, works
  out which ones the walls cut, and counts what is left.
- **Six patterns.** Stack, half offset, third offset, quarter offset,
  herringbone and diagonal. Each one is a real tiling of the plane.
- **The grout is part of the layout.** The joint takes up room, so it is
  counted, not assumed away.
- **The offcuts are planned.** A piece cut off the last tile in a row is
  often big enough to lay the next one, which saves a whole tile.
- **The materials are worked out.** Grout from the joint the layout leaves,
  thinset from the notch and the tile size, underlayment, backer board,
  waterproofing and trim.
- **The waste is a consequence, not a number you type.** The app works out
  what the pattern throws away and adds your allowance on top.
- **The advice runs on the device.** It costs nothing and it works with no
  signal.

## The difference this makes

A bathroom floor of 2.4 by 1.8 metres, in twelve by twenty four porcelain,
laid in a herringbone:

| | |
|---|---|
| What a plain division says | 25 tiles |
| What the layout says | 27 tiles |
| Why | the tiles at the edge of the room are cut, and in a room that size most of them are |

Neither number is wrong. The first one is what a calculator gives you when it
has not thought about where the tiles go, and it will leave you short.

## The units

Everything inside the engine is fixed and never changes:

| | |
|---|---|
| Lengths | millimetres |
| Areas | square metres |
| Volumes | litres |
| Mass | kilograms |

Millimetres because a twelve inch tile is exactly 304.8 mm and a ⅛ inch
grout joint is exactly 3.175 mm, so nothing is lost on the way in. The
imperial side is converted at the edges, never in the middle.

## The patterns

Each pattern is a way of covering the plane with tiles, and the engine asks
each one what it can do for the area and keeps the best answer.

| Pattern | What it is | Waste it normally needs |
|---|---|---|
| Stack | Tile on tile, every joint lined up | 5% |
| Half offset | Running bond. Every row is half a tile along | 8% |
| Third offset | The subway tile pattern | 10% |
| Quarter offset | The old Victorian pattern | 12% |
| Herringbone | The staircase. Needs a 2:1 or 3:1 tile | 18% |
| Diagonal | The room turned onto its corner | 15% |

Two of these are worth knowing about.

**Herringbone** is the hard one. It only works when the tile is a whole
multiple, two to one or three to one, which is how it is sold. The pattern is
a true tiling of the plane: the period is 2a by 2a, and it holds exactly 4k
tiles for an a by b tile in integer ratio k. The grout is part of it, so
every tile is set back by half a joint on each side and what is left between
the tiles is the joint.

**Diagonal** turns the room on its corner and lays a plain grid in the turned
frame. Every tile that touches a wall is a triangle. The window the grid is
generated in has to be worked out in the turned frame, not the room's own,
or a quarter of the room ends up with nothing over it.

## The tests

The claim this app rests on is that it is accurate, so that claim is a test
rather than a promise.

```bash
npm install
npm run typecheck      # tsc, app and node projects
npm run lint           # ESLint
npm test               # 119 unit tests (vitest)
```

The known-answer tests are the ones worked out by hand:

| Case | What it has to be |
|---|---|
| A room that is exactly ten tiles by five, no grout | 50 tiles, no cuts, the room covered exactly |
| The same room with a ⅛ inch joint | 50 tiles, 14 of them cut, the joint covered |
| A herringbone of twelve by twenty four | the room covered, nothing on top of itself |
| The diagonal of the same tile | the room covered, nothing on top of itself |
| A bigger room | never fewer tiles |
| A narrower joint | never more of the room covered with tile |

And then the property sweep: five hundred random rooms, every pattern, with
three rules that have to hold every time. The tiles cover the room and no
more, every piece is inside the room, and no two tiles are in the same place.
The seed is fixed, so a failure can be reproduced.

One property turned out to be false, which is worth writing down. **A wider
grout joint does not always mean more tiles.** The joint takes up room, so a
wide joint can mean one tile fewer across. What does not change is that
there is more joint to fill.

## Where the code is

```
src/
  engine/        the calculation. No React, no Firebase.
    units.ts     millimetres, square metres, litres, kilograms
    types.ts     the project, the areas, the tiles, the results
    tiles.ts     the catalogue of tile sizes that are actually sold
    patterns.ts  the six patterns and the layouts they can produce
    layout.ts    the geometry: clipping, polygons, planning the offcuts
    materials.ts grout, thinset, underlayment, waterproofing, trim
    engine.ts    the calculation itself
    advisor.ts   the advice, which runs on the device
functions/       the Cloud Functions. Not written yet.
```

The engine knows nothing about React or Firebase, which is why it is the part
with the most tests. The AI sits behind an interface, so the app does not
need to know whether an answer came from the phone or the cloud.

## Firebase

Project `app2-3b1ce` (number `605333703962`).

| | |
|---|---|
| Web app | `1:605333703962:web:ff624619ad1166f3b070a3` |
| Web API key | `AIzaSyBIZ8YIK0KCWtrlTNDETyAKq8aqr2_5-UM` |
| Hosting | `https://app2-3b1ce.web.app` |
| Firestore | `nam5` |

The web API key is restricted to the Firebase APIs this app calls and to the
origins it is served from. The service account key in `Downloads` is what the
Firebase CLI authenticates with, so there is no browser sign-in to do:

```bash
$env:GOOGLE_APPLICATION_CREDENTIALS = "path\to\app2-3b1ce-firebase-adminsdk-fbsvc-94920ae71e.json"
firebase deploy --only firestore:rules
```

## The Gemini models

Two things are easy to get wrong and cost an afternoon:

- **Use the global endpoint.** `aiplatform.googleapis.com` with
  `locations/global`. The regional endpoints answer *"this model is not
  available to your project"* for models the project can perfectly well use,
  which reads like a permissions problem and is not one.
- **The model list still shows models that no longer answer.**

So the models are a **list, tried in order**, and one that is retired, over
quota or busy is skipped for the next. Both of these are confirmed working
against this project:

```
GEMINI_MODEL=gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image,gemini-nano-banana-2.1,gemini-3-pro-image
```

The catalogue of what this project can reach is read with:

```bash
node functions/scripts/list-models.mjs
```

## What is not built yet

The renderer, the screens, the Cloud Functions, the camera, the account and
the Android app. The engine is the part everything else stands on, and it is
finished and tested.
