# Tile Planner Pro

> **Languages:** English | [Español](docs/i18n/README.es.md) | [Português (Brasil)](docs/i18n/README.pt-BR.md) | [Français](docs/i18n/README.fr.md) | [Deutsch](docs/i18n/README.de.md) | [Italiano](docs/i18n/README.it.md) | [日本語](docs/i18n/README.ja.md) | [한국어](docs/i18n/README.ko.md) | [简体中文](docs/i18n/README.zh-CN.md) | [हिन्दी](docs/i18n/README.hi.md) | [Bahasa Indonesia](docs/i18n/README.id.md) | [Türkçe](docs/i18n/README.tr.md) | [العربية](docs/i18n/README.ar.md)

A tile calculator that lays the tiles out rather than dividing the area up.

Most tile calculators work out the area of the room, divide it by the area
of the tile and add a percentage for waste. That answer is always short, and
it is short in a way that is hard to argue with, because it never says where
the tiles go. This one lays them out: it knows which tiles are cut, which
pieces are thrown away, which ones can be used somewhere else, and how much
grout the joints will take.

## What it does so far

The calculation engine, the renderer, the app, the Cloud Functions, the
camera, the AI features, the end-to-end suite and the Android app are done
and tested.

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
- **Eight screens.** Calculate, Layout, Materials, What if, Camera, Studio,
  Advisor, Projects and Account.
- **A price guide with a source and a date on every price**, and the
  user's own prices where they have set them.
- **It runs on a phone.** The Android app is the same build, signed with its
  own key and given its own Firebase key, so it installs from the Play Store
  and works with no signal.

![The calculator](e2e/screenshots/app-01-calculator.png)

## The screens

| | |
|---|---|
| **Calculate** | every surface: its size, its tile, its pattern, the joint, and the spare you want |
| **Layout** | the floor from above, the room from the doorway, and the printable layout sheet |
| **Materials** | what the whole job needs, what it costs, and the price guide to change |
| **What if** | the same room laid every way it can be, in one table |
| **Camera** | the size of a room out of a photograph, counted on the phone or read by the AI |
| **Studio** | the five things a model can do that a calculator cannot |
| **Advisor** | the conversation, against the estimate on the screen |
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

## The camera

![The camera](e2e/screenshots/app-09-camera.png)

A photograph cannot give scale on its own, so everything here asks how long
one thing in the picture is — a UK door, a US door, a bath, a worktop, a credit
card — and the user confirms whatever comes back.

**The phone counts the joints itself**, which is free and works with no signal.
A tiled wall is a set of evenly spaced vertical grout lines, and the lines are
the strongest edges of one direction, so counting them is arithmetic rather
than a question for a model. It reports the count, how far apart the joints
are, and how sure it is, from the evenness of the spacing.

It was checked against a picture with ten joints in it and found ten, about
thirty two pixels apart, which is exactly half the sixty four in the
original, because the picture is scaled down before it is read.

**Or ask the AI**, which reads the whole picture and can find the room's edges
and the openings in it. It costs a model call and it needs the same known
length.

## The AI Studio

Five things a model can do that a calculator cannot. They all run without an
account, and they are all free for now.

![The Studio](e2e/screenshots/app-05-studio.png)

| | |
|---|---|
| **Measure a room** | a photo of the room and one known measurement, and it gives the length, the width, the height and the openings |
| **Identify a tile** | a photo of the tile, and the real size, which is usually a little under the size it was sold as |
| **Three designs** | a photo and a brief, and three complete designs, each naming a tile the app can lay |
| **The render** | your photo of the room, with the floor you chose drawn in it |
| **The advisor** | the conversation and the whole project, and it argues with you about the estimate on screen |

### A photograph cannot give scale

So every photograph asks how long one thing in the picture is. The app offers
the list — a UK door, a US door, a bath, a worktop, a credit card — and the
user picks the thing they can see and know the size of. Without it the model
is guessing, and the app says so rather than pretending.

### The designs pick from the app's own catalogue

The catalogue goes into the prompt, so a proposal says *"twelve by twenty
four, white marble, herringbone, a ⅛ inch warm grey joint"* and the app can
put that straight into the calculator. A proposal the app cannot use is never
shown.

### The render gets two pictures

The room photo **and** the app's own drawing of the floor, so the model is
told what the floor should look like rather than being asked to invent it.
The picture is shown beside the app's drawing, never instead of it, because a
model that redraws a room may redraw it badly.

![The render](e2e/screenshots/render-test.png)

### What the advisor said

Given a bathroom floor of 2400 by 1800 mm, a twelve by twenty four tile and a
herringbone:

> A 12x24 tile in a 2400 x 1800 mm room laid in herringbone is workable, but
> the 23.3% waste shown on your screen is very real. Because each tile is
> nearly 600 mm long, you will only get three or four full tiles across the
> room before hitting a wall, so almost every perimeter tile becomes an
> offcut.
>
> Large format herringbone also makes lippage tricky to manage unless the
> substrate is dead flat. If you want the herringbone look to read properly in
> a room this size, dropping down to a smaller plank or subway tile will give
> you better pattern definition and far less waste. If you keep the 12x24s,
> switching to a 1/3 offset running bond will bring your waste down closer to
> 10%.

It read the 23.3% off the screen, and the 1/3 offset it recommends is the one
the What if screen says takes 33 tiles where the herringbone takes 35.

## The paid tier, and how it is switched on

Everything is free today. When it is not, the switch is **a document, not a
release**:

```
config/tier  ->  { mode: 'all-free' | 'subscribers' | 'staff-only' }
```

| Mode | What it means |
|---|---|
| `all-free` | Everything is free. **This is where it is today.** |
| `subscribers` | The AI, the cloud sync and the extra projects are for subscribers. |
| `staff-only` | For testing: only the staff accounts get the AI. |

The mode is read by the Cloud Functions and it is set from a terminal:

```bash
node functions/scripts/set-mode.mjs subscribers
node functions/scripts/set-mode.mjs show
```

A document that is missing or unreadable means everything is free. **Failing
open matters**: a mistyped configuration must not lock everybody out of an app
that worked a minute ago.

| | free | subscriber |
|---|---|---|
| The calculator, the layout, the drawing, the PDF, the list | ✓ | ✓ |
| The camera counting on the phone | ✓ | ✓ |
| The AI: the studio, the render, the advisor, the measure, the identifier | — | ✓ |
| Projects on the device | **3** | 100 |
| Cloud sync | — | ✓ |

**The server decides.** The entitlement is a field on the user's own document
that only the Admin SDK writes, and the Firestore rules refuse to let the
client write it — on update *and* on create, because a client that creates its
own document could otherwise put the entitlement in it from the start. The app
reads the entitlement to show what is locked; it never decides.

The check runs **before** the budget claim and before the model, so a request
that is not entitled costs nothing and does not use up the day's allowance
either.

Nothing about the physics is behind any of it. Every published tile calculator
in this category is free, and the ones with the best numbers are the ones
people trust, so the formulas stay free and the paid part sells the things
that are genuinely hard to copy.

The store is **Google Play**, through [RevenueCat](https://www.revenuecat.com),
which does the purchase flow and checks the receipt with Google. One payment,
and it is yours for good: there is no subscription and nothing to renew.

The purchase **follows the account**. The Firebase uid is the RevenueCat app
user id, so the purchase is the same one on another phone, and the Studio page
has an "I bought this already" button that finds it.

**The app never grants the entitlement.** The purchase is made in the store,
and then the server is told about it. The server asks Google whether the
purchase was paid for, and only then writes the entitlement through the
Admin SDK. The rules refuse to let the client write the field, on update
*and* on create.

To set the store up:

1. **The product.** In the Play Console, create the in-app product
   `studio_lifetime` and **publish** it. A draft product cannot be bought and
   `queryProductDetails` returns nothing for it.
2. **The key.** Put the app's **public** key from the RevenueCat dashboard in
   `VITE_REVENUECAT_API_KEY` in `.env`. It is a public key: it is in the app
   by design, and it only lets the app ask the store what it costs. The
   secret key stays on the server and `npm run check:release` fails the build
   if it is ever in the app.
3. **The entitlement.** In RevenueCat, attach `studio_lifetime` to an
   entitlement called `studio`.
4. **The service account.** Play Console → Users and permissions → Invite
   users — `firebase-adminsdk-fbsvc@maani-apps.iam.gserviceaccount.com` with
   **View financial data** and **Manage orders and subscriptions**. The
   server needs it to check the purchase.
5. **The product in the Play Console** and in RevenueCat have to be the same
   product id.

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
npm test               # 266 unit tests (vitest)
npm --prefix functions test   # 27 tests in the functions
npm run e2e            # 62 end to end tests (playwright)
```

The end-to-end suite drives the built app, exactly as it is served in
production, at a desktop's size and a phone's size. It covers every screen,
the numbers through the interface, the drawing read back as pixels, the whole
journey from a room to a saved job, the account, and the AI.

Two things it found that no unit test could have:

- **On a phone, four screens were unreachable.** The bottom navigation had
  five of the eight screens on it, so the Studio, the Advisor, the Materials
  and the What if could not be opened on a phone at all. They are reachable
  from inside the screens a phone does show now.
- **The sign-in was not set up.** The new project had never had Auth
  initialised, so the Account screen could not sign anybody in. The providers
  are in `firebase.json` and the deploy turns them on.

The account the suite signs in with is seeded with the Admin SDK, so the test
does not depend on a signed-up account surviving:

```bash
node functions/scripts/e2e-account.mjs ensure <email> <password>
```

The AI tests cost a model call each, so they are left out unless they are
asked for:

```bash
$env:E2E_AI = "1"
$env:E2E_PASSWORD = "the seeded password"
npm run e2e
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

### The end-to-end suite

The unit tests prove the engine. The suite proves the **wiring**, which is
where the mistakes actually are: the context, the pages, the canvas and the
functions talking to each other.

It reads the canvas back as a picture and checks its pixels, because a canvas
is the one thing a DOM assertion cannot see. It types a room of ten tiles by
five and checks the screen says the layout needs fifty, which is the same
answer the engine's own tests give. It saves a job and loads it back.

And it found two things that had been wrong all along:

- **On a phone, four screens were unreachable.** The bottom navigation had
  five of the eight screens on it, so the Studio, the Advisor, the Materials
  and the What if could not be opened on a phone at all. They are reachable
  from inside the screens a phone does show now.
- **The sign-in was not set up.** The project had never had Auth
  initialised, so the Account screen could not sign anybody in. The providers
  are in `firebase.json` now, and the deploy turns them on.

A function that has just been deployed answers the first request with a plain
failure while the instance starts, so the app asks again once rather than
showing the user an error that is not about their job.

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
  pages/         calculate, layout, materials, what if, studio, advisor,
                 projects, account
  state/         the project
  data/          the starting points, the price guide, the designs
  lib/           projects, the price book, the document, the shopping list,
                 the tile counter, the scale arithmetic
  lib/ai/        the AI: the interfaces, the pure parts, the cloud adapters
  auth/          Firebase Auth
android/         the native project, the signing and the release build
store/play/      the Play listing, the screenshots and the publishing steps
tools/preview/  the render preview, for looking at it
tools/appshot.mjs  the pictures of the app
tools/make-android-icons.py  the launcher icon, the adaptive icon, the splash
functions/       the Cloud Functions: the Gemini client, the budget, and the
                 five things a model can do that a calculator cannot.
```

The engine knows nothing about React or Firebase, which is why it is the part
with the most tests. The same goes for the renderer: the noise, the camera
and the scene are pure and are tested in node, and only the drawing needs a
canvas. The AI sits behind an interface, so the app does not need to know
whether an answer came from the phone or the cloud.

The functions have their own tests, which the sibling app does not have:

```bash
npm --prefix functions test       # the reading of the model's answers
```

That is where a bad number becomes a number somebody orders from, so it is
worth testing: a room is not forty metres long, a tile is not two metres
across, and a proposal that names a tile the app cannot lay is never shown.

## Firebase

Project `maani-apps` (number `873321321204`). It is shared with Fence Planner
Pro and Footprint, and this app has its own resources inside it.

| | |
|---|---|
| Hosting site | `tile-planner` — https://tile-planner.web.app |
| Firestore database | `tile` |
| Auth tenant | `tile-planner-r1hsz` |
| Functions codebase | `tile` |
| Web app | `1:873321321204:web:a41be633048c8f2d21c4a1` |
| Web API key | `AIzaSyAdnsM_DTl-pDqzGB0AnvA-mMAvdH2DgmQ` |
| Android app | `1:873321321204:android:ea189c12f113045921c4a1` |

The web API key is restricted to the Firebase APIs this app calls and to the
origins it is served from. The Android key is restricted to the package name
and the signing certificate, because a key that any Android app can use is a
key anybody can lift.

The tenant is what gives this app its own accounts. A user made in Fence
Planner Pro is not a user here, and the rules refuse a token from another
tenant even if it somehow reached this database.

The service account key in `Downloads` is what the Firebase CLI authenticates
with, so there is no browser sign-in to do:

```bash
$env:GOOGLE_APPLICATION_CREDENTIALS = "path\to\maani-apps-firebase-adminsdk-fbsvc.json"
firebase deploy --only firestore:tile
```

The rules go to the named database, so the filter names it:
`--only firestore:tile` rather than `--only firestore:rules`.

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

The image model was checked with a picture in and a picture out: given a room
and a floor to draw, it answers with a PNG, and the floor it draws is the
herringbone marble that was asked for.

The catalogue of what this project can reach is read with:

```bash
node functions/scripts/list-models.mjs
```

## What the AI costs, and what stops it running up a bill

Nobody needs an account to use the AI, so the guards are the only thing
between the internet and the Vertex AI bill. There are two layers, and they
are checked **before** the model is called — Google does not charge for a
request that does not answer with a 200, so every refusal is free.

| | |
|---|---|
| **The daily budget** | 2,000 advisor calls, 400 tile tools, 200 room measures, 200 designs and 100 renders a day, across everyone. The hard ceiling. |
| **The per-address allowance** | 40 advisor calls, 10 tile tools, 10 measures, 10 designs and 6 renders a day from one address. The address is salted and hashed, so the counters are not a list of visitors' addresses. |
| **App Check** | Off until there is an App Check key. Turn it on with `AI_ENFORCE_APP_CHECK=1` and a request without a valid token is refused before the function runs, which costs nothing. |

The counters live in Firestore and are incremented **in a transaction**, so two
calls arriving together cannot both slip past the cap.

The render is the expensive one, which is why it has the smallest allowance.
If it is not being used, the cap comes down.

## What is not built yet

The store the paid tier will be sold through. Everything else is finished and
tested: the engine, the renderer, the app, the Cloud Functions, the camera,
the entitlements switch, the AI Studio, the end-to-end suite and the Android
app. The app is live at `https://tile-planner.web.app` and the Android bundle
is built and ready to upload.

## The Android app

The same app, wrapped in Capacitor and signed with its own key. It is not a
separate codebase: the web build is copied into the native project and the
Android shell runs it.

```
capacitor.config.ts     the app id, the scheme and the edge-to-edge setting
android/                the native project
  app/build.gradle      the signing, which only applies when the keystore
                        properties file is there
  app/google-services.json  the Android half of the Firebase setup
  keystore.properties   the keystore details. Not in git.
  keystore/             the keystore itself. Not in git.
  build-release.cmd     builds the bundle and the APK
tools/make-android-icons.py  draws the launcher icon, the adaptive icon and
                        the splash from the same artwork as the web icon
store/play/             the Play listing, the screenshots and the steps
```

### Building it

```bash
android\build-release.cmd
```

That builds the web app, copies it into the native project and produces both
the Play bundle and a signed APK that can be installed by hand:

```
android\app\build\outputs\bundle\release\app-release.aab
android\app\build\outputs\apk\release\app-release.apk
```

The keystore lives in `android/keystore/` and its details in
`android/keystore.properties`. Both are left out of git. Without that file
the release build still works, it just is not signed, which is the right
answer for somebody who has not made a key yet.

The signing certificate is what the Android API key is restricted to, so the
two have to stay together:

```
SHA-1: 19:DF:6E:02:7A:94:92:4E:DF:FD:A9:27:B1:04:60:EB:E2:BB:77:63
```

### The API key

The web key is restricted to the origins the web app is served from, so an
Android app cannot use it. The Android app has its own key, restricted to the
package name and to the certificate above:

```
AIzaSyBE1cAe-fIgLqV7GCTCxNvg_7BpvJubB3Q
```

A request from any other app, or from this app signed with any other
certificate, is refused by Google before it reaches Firebase.

### Running it on a phone or an emulator

```bash
adb start-server
emulator -avd fpp35
adb install -r android\app\build\outputs\apk\release\app-release.apk
```

The adb server has to be running before the emulator starts, or the device
sits at `offline` and refuses to install anything.

### Two things about the native app that are not obvious

- **Android 15 draws the app edge to edge.** Capacitor is told to keep the
  WebView clear of the status and navigation bars
  (`adjustMarginsForEdgeToEdge`), and the theme is the dark one, so the bars
  match the app instead of showing white behind the clock.
- **There is no service worker in the native app.** The native shell already
  carries the whole app, so it opens with no signal without one. A worker
  left over from an earlier install is taken away on the next launch,
  because a cached worker goes on serving the build it was installed with and
  the app would never look like it had been updated.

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
