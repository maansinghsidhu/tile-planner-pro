# Tile Planner Pro

A tile calculator that lays the tiles out rather than dividing the area up.

Most tile calculators work out the area of the room, divide it by the area
of the tile and add a percentage for waste. That answer is always short, and
it is short in a way that is hard to argue with, because it never says where
the tiles go. This one lays them out: it knows which tiles are cut, which
pieces are thrown away, which ones can be used somewhere else, and how much
grout the joints will take.

## What it does so far

The calculation engine, the renderer and the app are done and tested. The
Cloud Functions, the camera, the AI features and the Android app are not.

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
- **Thirteen tile designs, drawn not downloaded.** Marble, limestone, slate,
  wood grain, subway, glazed brick, mosaic, penny round, hex, terrazzo,
  concrete, chequer and a plain colour. No image files, so there is nothing
  to license and nothing to fetch. A photo of your own tile can be used
  instead.
- **A plan, a room and a sheet of paper.** The floor from above, the room
  from the doorway, and a printable layout sheet with the cut list on it.
- **Six screens.** Calculate, Layout, Materials, What if, Projects and
  Account.
- **A price guide with a source and a date on every price**, and the
  user's own prices where they have set them.

![The calculator](e2e/screenshots/app-01-calculator.png)

## The screens

| | |
|---|---|
| **Calculate** | every surface: its size, its tile, its pattern, the joint, and the spare you want |
| **Layout** | the floor from above, the room from the doorway, and the printable layout sheet |
| **Materials** | what the whole job needs, what it costs, and the price guide to change |
| **What if** | the same room laid every way it can be, in one table |
| **Projects** | the jobs you have saved, on this device and in the cloud |
| **Account** | sign in, and see what the account is for |

![The layout](e2e/screenshots/app-02-layout.png)

### The panel the whole app rests on

Every screen that shows a count also shows where it came from:

| | |
|---|---|
| A plain division of the area says | 551 tiles |
| Laying them out says | 635 tiles |
| Of which the walls cut | 62 tiles |
| What the layout throws away | 16.8% |
| The allowance you asked for | 10% |

The first number is not wrong. It is the answer to a different question, and
it will leave you short. The second one knows which tiles the walls cut and
which of those pieces can be used somewhere else.

### What if

The same room, laid every way it can be: every pattern against every starting
point, in one table of tiles, boxes, cuts, waste and coverage. The row with the
fewest tiles is marked, and it is not always the one that looks best, which is
the point.

## The price guide

Every price is a **range with a source and the date it was read**, so the app
can say when prices expire and the reader can go and check.

| Source | What it prices | Read |
|---|---|---|
| [Easy Takeoffs](https://easytakeoffs.com/calculators/tile) | tile, thinset, grout, the waste by pattern, the trowel coverage | 19 November 2026 |
| [Home Project Calculator](https://homeprojectcalculator.com/tile-cost-calculator/) | the tile cost per square foot by type, and the installed ranges | 22 February 2026 |
| [CurrentCost.org](https://currentcost.org/backer-board-cost-per-square-foot-pricing-type-size) | backer board, waterproofing, fasteners | 17 June 2026 |

Anything with no published source is marked **estimate** and is the user's to
change. There are three: the epoxy grout, the levelling compound and the
trim.

Two things came out of reading those sources that were wrong before:

- **The thinset coverage.** A fifty pound bag with a quarter inch notch
  covers about **85** square feet, not the 33 the app used to say, and a
  smaller notch goes further, not less. The app was going to tell people to
  buy twice the mortar they need.
- **The grout.** The app's joint arithmetic was already right: a hundred
  square feet of twelve inch tile with an eighth inch joint comes to about
  0.031 pounds a square foot, which is the 366 square feet a twenty five
  pound bag covers that the guide quotes.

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

## The renderer

The renderer turns a result into something you can look at.

![The designs](e2e/screenshots/render-0-the-designs.png)

**The designs are drawn, not downloaded.** Marble, limestone, slate, wood
grain, subway, glazed brick, mosaic, penny round, hex, terrazzo, concrete,
chequer and a plain colour, all painted onto a canvas at the size of the tile
they are for. There are no image files, so there is nothing to license and
nothing to fetch, and the whole thing works with no signal.

The noise underneath is **periodic**, which is the part that matters. A tile
that comes from a slab has the same picture on every tile of the batch, and
the floor has to meet itself at the edges. A picture whose left edge does not
match its right edge puts a line down the middle of the floor, and that is
the one thing that gives a tiled floor away.

**The joint is not drawn.** The surface is filled with the grout colour first
and the tiles are laid on top, so the gaps between them are the joint and the
joint is always the right width, because the engine already put it there.

**The room from the doorway** is one camera and one projection. Each surface
is drawn flat and then warped onto the shape the camera sees it as, because a
canvas cannot turn a picture onto a shape that is not a square. The shape is
cut into a grid and each piece is drawn with its own turn, and with eight
pieces across it cannot be told from the real thing.

![The room](e2e/screenshots/render-2-the-room.png)

**The layout sheet** is a piece of paper: the floor plan, the walls unrolled,
the dimensions, and the cut list grouped by the size of the piece. It is drawn
in vectors, so it prints at any size without going soft. This is the artefact
a tiler takes on site.

![The layout sheet](e2e/screenshots/render-3-the-layout-sheet.png)

### Looking at it

A procedural texture can look right in the code and be terrible on the screen,
and no assertion catches that. So the renderer is checked by eye:

```bash
npm run dev
node tools/preview/shoot.mjs
```

It renders every design, every pattern, the room and the layout sheet, and
writes the pictures to `e2e/screenshots`, which is where the end-to-end suite
keeps its own. The full Chromium build is used, because the headless shell has
no PDF viewer and the sheet has to be looked at as well as the canvas work.

## The tests

The claim this app rests on is that it is accurate, so that claim is a test
rather than a promise.

```bash
npm install
npm run typecheck      # tsc, app and node projects
npm run lint           # ESLint
npm test               # 217 unit tests (vitest)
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
  render/        the drawing.
    noise.ts     value noise, and the periodic kind that tiles seamlessly
    geometry.ts  the camera, the map onto a shape, the maths. Pure.
    scene.ts     the drawing described without a canvas. Pure.
    textures.ts  the thirteen designs
    canvas.ts    the plan, the elevations and the room
    pdf.ts       the layout sheet
  components/
    ui.tsx        the kit: cards, fields, buttons, tiles
    TileCanvas.tsx  the canvas the app draws on
    TilePicker.tsx  the tile, the design and the joint
    AreaCard.tsx    one surface's inputs
    DesignSwatch.tsx  a small picture of a design
    PriceBookCard.tsx  the guide, and the user's own prices
  pages/         calculate, layout, materials, what if, projects, account
  state/         the project
  data/          the starting points, and the price guide
  lib/           projects, the price book, the document, the shopping list
  auth/          Firebase Auth
tools/preview/  the render preview, for looking at it
tools/appshot.mjs  the pictures of the app
functions/       the Cloud Functions. Not written yet.
```

The engine knows nothing about React or Firebase, which is why it is the part
with the most tests. The same goes for the renderer: the noise, the camera
and the scene are pure and are tested in node, and only the drawing needs a
canvas. The AI sits behind an interface, so the app does not need to know
whether an answer came from the phone or the cloud.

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

The Cloud Functions, the camera, the AI Studio features and the Android app.

The engine, the renderer and the app are the parts everything else stands on,
and they are finished and tested. The app is live at
`https://app2-3b1ce.web.app`.

## Running it

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # type check and build into dist/
npm run preview        # serve the build on http://127.0.0.1:4173
```

The pictures of the app and of the renderer are taken with Playwright, and
they land in `e2e/screenshots`:

```bash
node tools/preview/shoot.mjs    # the designs, the patterns, the room, the sheet
node tools/appshot.mjs          # the app itself
```

The preview server has to be up for the second one, and the full Chromium
build is used, because the headless shell has no PDF viewer.
