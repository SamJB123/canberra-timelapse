# Canberra Through Time

[Explore Canberra](https://canberra-through-time.samjb.workers.dev/) · [Illustrated timeline](https://canberra-through-time.samjb.workers.dev/transcript) · [Evidence and limitations](https://canberra-through-time.samjb.workers.dev/evidence)

Explore the Molonglo valley on Ngunnawal Country before colonisation, follow the creation of Lake Burley Griffin and see Canberra grow through 13 December 2026. This interactive 3D atlas uses SolidJS and Three.js to tell the story in seven chapters and 60 events.

Choose the [13:20 feature](https://canberra-through-time.samjb.workers.dev/#t=0&cut=long) or the [8:00 short tour](https://canberra-through-time.samjb.workers.dev/#t=0&cut=tour). Press **Play** to start from the first scene. Pause anywhere to explore the city at that date.

## Using the atlas

- **Play tour** starts the selected edition. The arrow beside it opens the edition and music controls. The player remembers your choice.
- **Explore in 3D** keeps the camera under your control. Drag to orbit, Shift-drag to pan and scroll to zoom. On touchscreens use one finger to orbit, two to move and pinch to zoom. Select a building or search for a place.
- **Compare** shows two dates at the same camera position. Drag the divider, swap dates or change either calendar. Use the link button to save the view. The URL records the camera, historical moment and comparison settings.
- In **Settings**, choose **Strict dates** to hide most features with estimated dates. Earlier terrain still relies on historical interpretation. You can also adjust motion, labels and detail, or show the Griffin diagram.
- Space plays or pauses. Use `[` and `]` for adjacent events, `C` to compare, `G` to rejoin the tour, `/` to search, `M` to mute and `H` to hide the controls. Press `?` for further controls.

## Films and soundtrack

The live tours render in your browser. The repository includes the scene, camera paths, event captions and export scripts. The soundtrack recordings, 4K films and generated companion files stay outside Git. See the [production notes](docs/BUILD-NOTES.md) for the music cues, export workflow and checks for both editions.

## Development

The repository includes the prepared map data in `public/data/` and the evidence summaries in `data/evidence/`. You can run the atlas without downloading the original surveys or preparing audio. Use Node 26, the pnpm version in [package.json](package.json) and a browser with WebGPU or WebGL2.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm dev
```

Vite serves `http://127.0.0.1:5189/`. Use `?gl` to force WebGL2. The development server can play the edited MP3s in `.local/` when available. Test, measurement and film controls are restricted to loopback hosts. Run `pnpm notes` to rebuild the illustrated timeline and source register.

## Builds and hosting

Run `pnpm build` to create a self-contained site in `dist/` without music.

### Optional build with music

The scored build requires FFmpeg and two prepared WAV masters in `.local/`. To test it locally with Cloudflare Workers, install the Playwright browsers and run the following commands.

```sh
pnpm exec playwright install chromium webkit
pnpm run build:site
pnpm run check:worker
pnpm run preview:worker
```

In a second terminal, check the local Worker at port 8788.

```sh
pnpm run check:media
APP_URL=http://127.0.0.1:8788/ pnpm smoke
APP_URL=http://127.0.0.1:8788/ BROWSER_ENGINE=webkit TOUCH=1 Q=?gl pnpm smoke
APP_URL=http://127.0.0.1:8788/ NO_RANGE=1 pnpm smoke
APP_URL=http://127.0.0.1:8788/ node scripts/check_readers.mjs
```

The production app uses Cloudflare Workers with static assets. `worker/index.ts` handles [byte-range requests](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) on `/score/*` so listeners can seek through the music. If a server ignores those requests, `src/session.ts` can make a seekable copy in the browser.

The [deployment script](scripts/deploy.mjs) targets the production Worker configured in [wrangler.jsonc](wrangler.jsonc). It checks the Wrangler account before publishing. The former Pages address redirects to the Worker.

## Research and sources

The [original research plan](CANBERRA-PLAN.md) describes the pilot. The [source notes](docs/SOURCES.md) document the datasets, accuracy checks, estimates and limitations of the finished reconstruction. This independent project has no government or community endorsement.
