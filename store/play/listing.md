# Google Play listing

Everything the Play Console needs, ready to paste in. The screenshots in this
folder are 1080x1920, which is the 9:16 phone format Play asks for.

## App details

| Field | Value |
| --- | --- |
| App name | Tile Planner Pro |
| Package name | `app.tileplanner.pro` |
| Default language | English (United Kingdom) |
| Category | Tools or House & Home (Tools suits it best) |
| Content rating | Everyone |
| Ads | None |
| In-app purchases | One: `studio_lifetime`, a one-time purchase. No subscription. |
| Target audience | 13+ |
| Contact email | `support@maani-apps.firebaseapp.com` |
| Privacy policy URL | `https://tile-planner.web.app/privacy.html` |

## Short description

80 characters is the limit.

```
Exact tile counts, a drawn plan and a materials list for every room.
```

## Full description

```
Tile Planner Pro works out how many tiles a room really needs, by laying the
tiles out one by one instead of dividing the area by the size of a tile.

Why that matters
A bathroom floor of 2.4 by 1.8 metres is 4.32 square metres, and a 300 by 300
tile covers 0.09 square metres, so the quick answer is 48 tiles. Lay them out
and it is 63. The difference is the cuts at the edges, the grout joint, and
the pattern. A quick division cannot see any of that. Tile Planner Pro lays
the floor out first, so the number is the number you will actually order.

What it does
• Six patterns: stack bond, offset by half, third and quarter, herringbone
  and diagonal. It shows where the pattern starts, and says whether centring
  it wastes less tile than starting at the corner.
• A drawn plan of the room, tile by tile, with the cut tiles marked so you
  can see where the waste is. There is also an elevation of the wall behind
  the bath, and a view of the room in three dimensions.
• The materials list: how many boxes, how much thinset and grout, which
  trowel to use, and the underlayment and waterproofing the job needs.
• A price guide with dated sources, so the estimate says where each price
  came from.
• Measure a room from a photograph. The app counts the grout joints in the
  picture and asks how long one thing you can see is, then works out the rest.
• The Studio. Describe the room you want and it brings back three complete
  designs, each one a tile from the catalogue that the app can lay out for
  you. It can also read the room from your own photograph, and draw the
  floor you have chosen into it.
• The Advisor. Ask about your estimate and it answers with reasons: whether a
  big tile is a mistake in a small room, whether the spare you added is
  enough, what to do about that awkward corner.
• A layout sheet as a PDF, to give to whoever is laying the floor.

It works without a signal. The counting, the drawing and the materials list
are all done on the phone. An account is only needed to sync your projects
and your price book between devices.

Every number the app gives shows where it came from, so you can see the
difference between a quick division and a laid-out floor.

The calculator, the layout, the drawing, the printable sheet and the counting
the phone does itself are free, and they stay free. The Studio, the render
and the Advisor are one payment, and it is yours for good: there is no
subscription and nothing to renew.
```

## Release notes

```
First release.
• Exact tile counts from a laid-out floor, in six patterns.
• Drawn plans, elevations and a three-dimensional view of the room.
• Materials list with boxes, thinset, grout, trowel and underlayment.
• Measure a room from a photograph.
• The Studio: three designs from a description, and a picture of your room.
• The Advisor: ask about your estimate and get reasons.
• Works without a signal.
```

## Before you can publish

1. **Privacy policy.** Play wants a URL that anyone can read. The policy is in
   `store/play/privacy.html` and mirrored at `public/privacy.html`, so deploying
   Firebase Hosting serves it at `https://tile-planner.web.app/privacy.html`.
2. **Data safety form.** Play asks what the app collects and what it shares.
   For this app: the account email address and the name you type are stored
   in Firebase, and the projects and price book you save are stored there too
   if you are signed in. The purchase is made through Google Play and is
   handled by RevenueCat, which sees the purchase and the Firebase uid that
   made it, and nothing else. Nothing is shared with anybody else for
   advertising and nothing is sold. Mark data as encrypted in transit (it is)
   and as deletable (the user can delete their projects in the app, and can
   delete their account and synced cloud data directly from the **Account**
   screen via **Delete account**).
3. **Content rating questionnaire.** Nobody under 13 is targeted, there is no
   user interaction that needs a rating, and there are no ads.
4. **App access.** All of it works without a sign in, so the credentials
   screen can be skipped. If you would rather provide a reviewer account,
   provision one with `functions/scripts/e2e-account.mjs` and paste its
   credentials only in Play Console App Access (never commit passwords to git).

## The reviewer account

Create or rotate the Play Console reviewer / E2E test account using the Admin SDK helper (do not commit the password to the repository):

```
node functions/scripts/e2e-account.mjs ensure reviewer@example.com <password>
node functions/scripts/e2e-account.mjs delete reviewer@example.com
```

## Uploading

The release bundle is built by `android/build-release.cmd` and lands at
`android/app/build/outputs/bundle/release/app-release.aab`.

1. Play Console, your app, **Release**, **Testing**, **Create new release**.
2. Upload the `.aab`.
3. Play checks the certificate against the upload key you used. The upload
   certificate is the one in `android/keystore/tile-planner-release.keystore`.
   Its SHA-1 is printed below and must also be on the Android API key.
4. Fill in the release notes above.
5. Save, then send the release to testing.

### The signing certificate

```
SHA-1:   19:DF:6E:02:7A:94:92:4E:DF:FD:A9:27:B1:04:60:EB:E2:BB:77:63
SHA-256: F9:0C:B9:58:95:91:CB:3E:6E:07:4E:E4:BE:97:0A:72:40:2A:0E:A0:69:2B:B2:3A:7E:87:AC:24:27:96:47:AE
```

Keep the keystore and its password somewhere safe. If you lose them you
cannot ship an update to an app published under this key, and you would have
to publish under a new package name.

## Checking the release before you publish it

```
npm run check:release
```

It looks at the bundle and the manifest and tells you what Play will look
at: the permissions, the exported components and the version numbers.
