# datareaper247.github.io

Ashwin Purohit's personal site. A home page about what I build and how I work, and
an optional archive with the day job in full. Static HTML, CSS and ES modules: no
framework, no build step, no runtime dependencies, no external requests.

## Structure

```
index.html          home page
work/index.html     Engineering decisions, career history and the full toolbox
404.html            the town's answer to a wrong address
css/                design tokens, base, components, one sheet per page, print
js/main.js          entry point for every page
js/motion.js        the one place that decides whether anything moves
js/scenes.js        mounts the painted scenes in js/scenes/
js/labs/            drawings painted in code: circuit, garden, workshop
js/nav.js           phone menu, and the one spy that marks where the reader is
js/spy.js           which section is being read, free of the DOM
js/gallery.js       the screen viewer
js/clock.js         Almere time, and the hero's night
js/exhibit.js       an exhibit's buttons and status line
js/conveyor*.js     the parcel toy: rules, painting and wiring
js/forward.js       sends the home page's old anchors to their new place
assets/             artwork, screenshots and their thumbnails, icons and fonts
tools/              scripts that compose the stills and the share card
tests/              unit tests, page tests and the small server they use
```

## How the drawings work

The exhibit drawings sit in a 31:22 view with a fallback image under a canvas.
Without JavaScript the image stands on its own; print leaves the pictures out.

- **Scenes** animate small parts of a painted picture (water, lamps, rain,
  windmills) in the picture's own pixel coordinates. Phones are sent a smaller
  copy of the hero, which is scaled back up to those coordinates.
- **Labs and the toy** are painted in code on a 310 x 220 sheet, enlarged without
  smoothing. Fixed scenery is painted once; each frame adds what moves.
- **The homepage** shows four highlights for ReBound and five for Texas Instruments.
  The career timeline is open by default. The project summaries open as native
  disclosures, and a link into a project opens its enclosing disclosure. Links
  marked `data-atlas` in the biography open a matching Brahmāṇḍa screen. Their
  image URLs also work when the viewer is unavailable.

## Work archive

Four illustrated shortcuts lead into six sections. Both the canal
index and the phone menu follow the same reading order. Keep the two lists in
sync when changing story IDs or labels. The phone control uses the short label
and the article’s `data-context`. All 24 original story links remain available alongside the new enterprise integrations story.
The parcel model and personal agent experiment sit alongside the work stories.
Earlier Texas Instruments roles and the full skills list use native details.
Printing expands them temporarily. The site has no compilation step.

## Decisions

- **One hand.** The drawings painted in code share `js/labs/pixels.js`: one
  palette sampled from the canal painting, one outline, light from the upper
  left, dithered shadows and one label plate. A new drawing should use these
  rather than its own colours.
- **Pausing keeps the frame.** A drawing is paused where it is. Someone who
  prefers reduced motion gets a composed picture instead, and the buttons still
  work. The choice lasts for the visit, across both pages.
- **The hero keeps Almere time.** From 21:00 to 06:00 the sunset is graded into
  night: a crescent moon takes the sun's place, stars come out, and only the
  lamps and windows stay warm.
- **The toy is honest about failure.** Parcels keep shipping when billing is
  down; their bills wait, and a repeated event bills once. Its rules are in
  `js/conveyor-state.js`, with no DOM, so they can be read and tested.

## Pictures made by script

```sh
node tools/lab-stills.js circuit  # one drawing only
node tools/lab-stills.js      # assets/lab-*.webp and garden.webp, after changing a drawing
node tools/share.js           # assets/share.png (needs Pillow)
```

## Run

Modules need a web server, so opening the file directly is not enough:

```sh
node tests/serve.js   # http://127.0.0.1:4173
```

## Test

Needs Node 22 or later.

```sh
npm install
npx playwright install chromium
npm test
```

`node --test tests/unit/*.test.js` runs the unit tests alone, with nothing
installed. The page tests cover both pages from 320 to 1728 px, their links, the
shared header (the 404 page included), layout shift on phones, the pages without
JavaScript, the old addresses, pausing, the phone menu, the screen viewer, the
current section, the exhibit buttons and the parcel toy.

## Credits

Icons from Lucide and Simple Icons, and the Big Shoulders and Instrument Sans fonts (SIL Open Font License), the latter with ṇ, ḍ, ṃ and ṣ composed for the Sanskrit words.
Their licences are in `assets/`.

## Progressive enhancement

The masthead lists its links until the standalone menu script installs its handlers.
The screen viewer hides its plain links only after setup. Put a small WebP preview
for each gallery original under `assets/screens/thumb/` using the same filename.
The overview and chapter list use those previews. A picture opens the original
matching its link.

The illustrated experiments load within 600 px of the viewport, or on first Tab
to make their controls reachable in keyboard order. Each has its own import and
keeps its static picture if the module fails. The mobile smoke test also runs in
WebKit in CI. To repeat it after installing WebKit with Playwright:

```sh
npx playwright test --browser=webkit tests/resilience.spec.js -g "mobile smoke test"
```
