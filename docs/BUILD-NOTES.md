# Production notes

## Clocks and scene construction

`src/time.ts` maps both editions to a shared 480-unit story clock. Dates are an independent, piecewise calendar track with holds for short events. `1800` is an internal sentinel for the opening. It is presented as “Before colonisation”. That scene makes no claim about the exact year, the full extent of occupation or locations of significant places.

`src/story.ts` holds the 60 dated cards, notes and citations. `src/library.ts` holds the source register. Events are paired with poses and 59 camera journeys. `src/flight.ts` controls the transitions. The camera moves continuously in the films. Captions crossfade, while temporary structures, marches and events have their own arrival and departure intervals. Reduced motion in the atlas offers fixed shots.

The 3D world uses metres, local east and south axes and AHD heights offset by 550 metres. See [the spatial notes](SOURCES.md). Building footprint and roof tiles share a checksum. The coarse and close geometry use the same feature identities. Mesh works, colour, lighting and atmosphere are deterministic across scrubs. `src/models/` contains the detailed landmark and ceremony stages.

## Anzac Parade

After preparing the street and precinct layers, run `.venv/bin/python scripts/anzac.py` to rebuild the four gravel islands, the pedestrian links and the Memorial forecourt. Run the same command with `--check` to compare the generated shapes with the current road tiles. The two ACT kerb arcs at the Memorial form one circle across a tile boundary. `paving.py` preserves that loop on both sides. The tests check the openings, the space inside the kerbs for 28 beds and the April 1965 cue.

The gravel, concrete margins and asphalt share a terrain surface. Check the Currong Street crossing, jump directly to the roundabout, then check it again at an angle in WebGL. In Three r187 the WebGL backend builds reduced texture levels before it resolves multisampling. Street textures regenerate those levels after the resolve to prevent the previous view showing through.

## Music

The production uses the four Australia arrangements by Geoff Knorr from *Sid Meier’s Civilization VI (Original Game Soundtrack)*. The names of the arrangements refer to the music only. The recordings were supplied for the project. The album and WAV masters remain local. The public Worker serves edited MP3s for the two tours. No album or long-form video is packaged with the site.

| Arrangement | Feature cue | Short cue |
| --- | --- | --- |
| Ancient | 00:00 | 00:00 |
| Medieval | 02:42 | 01:40 |
| Industrial | 06:03.500 | 03:14 |
| Atomic | 09:44.500 | 05:44 |

`scripts/score.py` uses native tempo, selected passages, level balancing and overlapping tails. The hospital demolition, bushfires and Apology have quieter passages. The main feature and shorter edit are separate mixes. Web delivery uses 224 kbit/s constant-rate MP3s encoded from the uncompressed masters so that seeking by byte offset stays consistent. FFmpeg muxes the films with their own stereo AAC tracks at 48 kHz.

## Reproducing the films

Use a machine with a capable GPU and a Chromium build with hardware H.264 encoding. The generation environment was macOS, Node 26, Chromium with Metal, FFmpeg, ffprobe and Python with `requirements.txt`. The four original recordings are needed only to make new masters. Set the shell variable `SOUNDTRACK_DIR` to their album directory. The first two commands below are optional if the correct `.local/` files are already present.

```sh
.venv/bin/python scripts/listen.py "$SOUNDTRACK_DIR"
.venv/bin/python scripts/score.py "$SOUNDTRACK_DIR"
pnpm build
pnpm film both
.venv/bin/python scripts/verify_film.py
node --import tsx scripts/inspect_masters.ts long
node --import tsx scripts/inspect_masters.ts tour
pnpm edition
node scripts/review.mjs
```

`pnpm film long` and `pnpm film tour` render individual cuts. The renderer uses fingerprinted 20-second H.264 parts in `data/stage/film/` and verifies their packet counts before assembly. It writes completed MP4s into `output/YouTube/`. Running it replaces files of the same name. The shadow correction used snapshot `b92bc69d767a62`. The Anzac Parade revision uses snapshot `293567daa28c36` and its separate delivery folder is `output/Anzac-Parade-4K/`. To check a new render before replacing a release, set `FILM_OUT` to a staging directory for both the renderer and `scripts/verify_film.py`. Film outputs are 3840 × 2160, 24 fps, progressive H.264, BT.709, 4:2:0 and fast start.

A short local excerpt and clean reconstruction stills can be made without exporting a new film.

```sh
AT=422 LEN=12 EDITION=long pnpm film test
STILLS='[21.5,70.4,133,182.56,262,311.54,463]' PREFIX=reader- STYLE=clean OUT_W=1056 pnpm film proof
```

The proof mode uses seconds in the specified cut and defaults to the short clock. The seven clean plates are in `public/chapters/`. The upload cover is a separate illustration.

## Verification

- The sun camera covers the full terrain height at both edges of the map. This prevents distant ground from comparing darker than an empty shadow texel under reversed depth. `tests/shadows.test.ts` checks the projection at all 30,720 film frames and at free-camera extremes. The film waits for the next shadow update when two poses are requested in the same display frame. The two dates in compare mode use separate cameras.
- With `pnpm dev` running, use `node --import tsx scripts/shadowcheck.mjs` for WebGPU and `GL=1 node --import tsx scripts/shadowcheck.mjs` for WebGL2. Both compare the same views against a deeper reference volume.
- `pnpm test` covers time inversion, event dates, the public evidence map, roof checksums, full tile triangulation and selection, field boundaries, Acton tracks, the pre-lake channel, flags and decorations, the Embassy, the Apology and range responses.
- `.venv/bin/python scripts/chronology.py` scans the actual published layers for premature human-made features. `node --import tsx scripts/flightcheck.ts` samples all 30,720 camera frames against the terrain and nearby simplified scenery.
- `node --import tsx scripts/depth.mjs` compares strict and inclusive depth tests for visible ties while the development server runs. It also repeats the reference render to separate animation differences. It samples a defined set of views. A free camera can reach other angles.
- `scripts/verify_film.py` checks stream parameters, every presentation timestamp, every decoded frame at reduced scale, the movie index, audio correlation by second, loudness and the file hashes. The per-film reports are in `data/stage/*-verification.json`.
- `scripts/inspect_masters.ts` samples all 60 moments from each actual MP4, plus full-resolution review stills. `scripts/edition.ts` checks source text against the cut-specific time windows, probes both caption formats and compares sampled frames to event bounds. `scripts/upload.mjs` builds the local upload guide and checks the small ZIP by reading it back.
- `cd output/YouTube && shasum -a 256 -c SHA256SUMS` checks both films, guide, thumbnail and companion files. `scripts/check_readers.mjs` checks all six copy buttons without altering the clipboard and parses both VTT tracks in a browser.

The local review gallery pairs 120 frames extracted from the two MP4s with event links and the decoded stream reports. The seven chapter timestamps should go in the YouTube description. The separate JSON records exact frame indices, chapter boundaries, all event times and music starts. Official [chapter instructions](https://support.google.com/youtube/answer/9884579?hl=en), [caption upload](https://support.google.com/youtube/answer/2734796?hl=en) and [caption formats](https://support.google.com/youtube/answer/2734698?hl=en) cover those steps.

