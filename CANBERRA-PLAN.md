# Canberra through time
**Original research proposal · 13 December 2026**

This document records the proposed pilot, research questions and quality targets. For the finished tours, see the [project overview](README.md). The [source notes](docs/SOURCES.md) describe the data used and the accuracy measured in the reconstruction.

## The experience

Start above the shoulder of Mount Ainslie looking southwest. Hold the ridgeline fixed. Let people recognise the valley by the hills before they recognise it by the buildings. Follow the Molonglo across the floodplain, watch roads cross it, and see the bridges standing over land before the lake fills. Keep the same camera bookmark for an instant comparison with today.

Two modes share one reconstruction. **Watch** plays an approximately eight-minute directed tour. **Explore** takes over the instant the visitor drags, pauses or selects a place. Scrub backwards, lock the camera, compare two dates with a draggable divider, click a building to see its history, and rejoin the tour at the current date. Let a link preserve date, viewpoint, comparison date and selected feature. Give the timeline a keyboard interface and a text counterpart with the same events and sources.

The opening describes an era without assigning a precise year. The playback clock gives each chapter enough time and visibly marks changes in time scale. A visitor landing in 1935 should see which survey supports that view and which changes can only be dated to an interval between observations.

## Evidence to acquire, in priority order

| Evidence | Use and checks |
|---|---|
| [ACT LiDAR](https://www.planning.act.gov.au/professionals/survey-spatial/spatial-information/lidar-data) via [ELVIS](https://elevation.fsdf.org.au/) | ACT documents territory-wide 2015 and 2020 captures. Start with 2020 ground-classified LAS at 12 pulses/m² in MGA2020 zone 55 and AHD. Check for newer coverage. Credit ACT and Aerometrex per the published CC BY 4.0 terms. Inspect returns and classification before extracting roofs. |
| [ACT roads](https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services/ACTGOV_ROAD_CENTRELINES/FeatureServer) and [buildings](https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services/ACTGOV_BUILDING_FOOTPRINTS/FeatureServer) | Compare with independently acquired Overture and recent imagery. Filter non-road transport. Centrelines need measured widths, medians, ramps and deck elevations. The ACT explicitly lists incomplete building coverage. Audit gaps by neighbourhood. |
| [ACTmapi imagery](https://www.actmapi.act.gov.au/access-imagery-and-elevation) and [1951–98 flight footprints](https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services/ACTGOV_Historic_Aerial_Photo_Footprints/FeatureServer) | Intersect coverage with the study area. Prioritise the last clear pre-works flight, construction flights and first full-lake flight. Record exposure dates, overlap, image scale and permitted uses per capture. Viewing access alone does not establish publication rights. |
| [Geoscience Australia historical photography](https://www.ga.gov.au/scientific-topics/national-location-information/historical-aerial-photography) | Search the national 1928–96 holdings for earlier ACT coverage and stereo pairs. Confirm frame availability, camera calibration and scan costs before promising elevation recovery. |
| [National Library early Canberra collection](https://www.library.gov.au/research/guides-and-resources/guides-selected-collections/griffin-and-early-canberra-collection) and [ACT survey records](https://www.planning.act.gov.au/professionals/survey-spatial/boundary-surveying/cadastral-plans-and-data) | Locate the 1909 Scrivener contour survey, parish plans, field books and later control. Compare surveyed features against proposed layouts. Verify units, height origin and sheet distortion before digitising. |
| [ACT Heritage Library photographs](https://www.library.act.gov.au/find/history/search/photographs) and [ACT Archives research guide](https://www.archives.act.gov.au/__data/assets/pdf_file/0008/562544/Canberra_Research_Guide.pdf) | Match dated street and aerial views to façades, demolitions and stages of construction. Seek as-built drawings from institutions for landmark dimensions. Retain a separate set of photographs for validation. |
| [ACT plant communities](https://services1.arcgis.com/E5n4f1VY84i0xSjy/ArcGIS/rest/services/ACTGOV_Plant_Community_Type_PCT_Public/FeatureServer) and [ACT Indigenous protocol](https://www.act.gov.au/community/aboriginal-and-torres-strait-islander-peoples/indigenous-protocols-in-the-act) | Test coverage of the developed valley. Use ecological inference at community scale only. Invite paid collaboration with Ngunnawal custodians and other people and families with traditional connections, including on language, place names, permissions, attribution and continuing presence. |

At the proposal stage, these catalogue entries identified potential sources. The next steps were to check survey alignment, accuracy, coverage for each year and permission to publish.

## First playable sequence · 60–90 seconds

**Canberra before the lake.** Start with a fixed aerial view of the Parliamentary Triangle and the surrounding hills. Extend the scene along the Molonglo to include both bridge approaches and Scrivener Dam. Use close views to show features hidden from the main camera.

1. Hold the last verified pre-works scene. Trace the old river and crossings on demand. Let viewers match Old Parliament House and the hills to a dated photograph.
2. From 1960 show documented earthworks, altered roads and construction. Match Kings Avenue Bridge to its March 1962 opening and Commonwealth Avenue Bridge to November 1963. Distinguish a deck visible during construction from a road open to traffic.
3. Show impoundment beginning in 1963. Reconstruct changing water extent against the **excavated** basin, connected to the impounded river. Suppress isolated low pockets. Use observed stages where available and label interpolation elsewhere. The 17 October 1964 commemoration is a separate event. [NCA lake chronology and bridge dimensions](https://www.nca.gov.au/attraction/lake-burley-griffin)
4. End on the same view today. Drag the divider back across the shoreline to see what was submerged. Select each bridge for dimensions, dates, evidence and uncertainty.

**Acceptance test:** switch directly from today to the pre-works year, then play forward and rewind. The same date must always produce the same scene. No modern shore, landscaping, road cuts, bridges or Parliament House may leak backwards. Check the five and seven bridge spans, endpoints, deck clearance, road connections and the old channel against independent evidence. Publish a small residual map and list unresolved differences before enlarging the area.

## Tour outline after the pilot

| Approximate screen time | Scene and research task |
|---|---|
| 0:00–0:55 | Country before colonisation and continuing connections. Reconstruct broad landforms, water and vegetation with uncertainty visible. Develop the interpretation with community partners. Keep restricted knowledge and sensitive coordinates out of the public build. |
| 0:55–1:40 | Pastoral occupation and dispossession from the 1820s. Follow the river between Acton, Duntroon and Yarralumla. Add properties, clearings, tracks and St John's only as supported by [records](https://www.archives.act.gov.au/__data/assets/pdf_file/0008/562544/Canberra_Research_Guide.pdf). |
| 1:40–2:35 | Capital site selection, 1909 survey, 1912 competition and [1913 naming](https://www.nca.gov.au/education/canberras-history/siting-and-naming-canberra). Float the Griffins' proposal as a switchable drawing. Fade it to reveal what was actually built. |
| 2:35–3:25 | Early suburbs, worker accommodation, Civic, the [1927 opening of Provisional Parliament House](https://www.moadoph.gov.au/explore/old-parliament-house/history) and the growing capital. Seek period views of the War Memorial and the changing land axis. |
| 3:25–4:40 | Replay the lake sequence. Hold the axis steady so the two crossings and new shoreline can be read together. |
| 4:40–6:15 | Pull back to reveal [valley growth and the Y-Plan](https://www.nca.gov.au/education/canberras-history/building-canberra-1958-1988). Return to the lawns for the [Tent Embassy in 1972](https://www.nma.gov.au/defining-moments/resources/aboriginal-tent-embassy), tracking its changing locations. Show excavation of Capital Hill and the [1988 opening of Parliament House](https://peo.gov.au/understand-our-parliament/parliament-house/australias-parliament-house). |
| 6:15–8:00 | Gungahlin, [2003 fires and recovery around Stromlo and Duffy](https://www.parliament.act.gov.au/__data/assets/pdf_file/0020/662240/Exhibit-1-PH-17-10-14-Journal-article.pdf#page=6), [2019 light rail](https://www.transport.act.gov.au/news/news-and-events-items/july-2026/celebrating-100-years-of-public-transport), infill and the latest verified city. Return to the first camera. |

Each row is a research brief. Verify individual structures and event dates separately. Keep Indigenous history across chapters. Give each event a location, date precision, short caption, source, camera cue and optional longer account. Preserve a plain text transcript and reduced-motion tour.

## Reconstruction and verification

**1. Build the evidence register first.** Record source identifier, stable link, capture and publication dates, geographic bounds, native coordinates and height datum, scale, checksum, rights for analysis, derivatives and display, attribution, and review status. Keep raw inputs immutable and separate by licence. Resolve ODbL and other distribution requirements before mixing or shipping databases. Exclude unapproved material from distributable files. Keep a manifest of precisely which data supports each release.

**2. Restore the land.** Work in MGA2020 zone 55 (EPSG:7855), heights in metres AHD. Transform older datums explicitly. Fit scans to stable survey control, retain independent check points and plot residuals by district. Build a modern bare-earth surface, then dated replacement patches for altered ground. Reconstruct the old valley with contours, spot heights, banks and stream breaklines. Test stereo reconstruction where possible. Separate original terrain, excavations, roads, embankments, bridge decks and water surfaces. Repeat for Capital Hill, quarries, other lakes and major cuttings. Keep vertical scale 1:1. Where evidence runs out, widen the view and show the limit.

**3. Give each place a history.** Assign a stable ID with versioned geometry, attributes, relationships and evidence per field. Track earliest/latest possible start and end, observed presence, construction, opening, alteration, demolition and replacement separately. An absent feature in a poor scan is unknown. A clear absence in 1954 and presence in 1958 bounds a change to that interval. Show a dated dissolve or uncertainty band and offer a strict mode that displays only supported states. Never use a dataset edit timestamp as a construction date. Keep designs on a separate layer. For today, show the latest observation date per layer and patch recent changes only with evidence.

**4. Build streets and architecture.** Store intersections, carriageways, grade separations and paths as a dated graph. Generate surfaces from measured edges where available. Validate connectivity and signed elevation clearance. For buildings, reconcile footprints and parts, estimate eaves and ridge heights from roof returns above local ground, remove tree contamination, and check against photographs. Model ordinary roofs by verified type. Commission or author measured glTF models for focal landmarks, with period-specific wings, rooflines, façades and materials. Use subdued simple volumes where only massing is known. Limit close approaches to the verified detail. Treat canopy growth, fire and replanting as dated layers. Seed individual representative trees consistently and label them as illustrative.

**5. Deliver a browser app.** Pin a standalone SolidJS, TypeScript, Vite and Three.js workspace. Use Solid for controls, evidence panels and routing. Drive the scene with one deterministic time function shared by tour, seeking, comparisons and later video export. Preprocess with GDAL/PROJ, PDAL, Python and GeoParquet. Use a regular metric terrain pyramid with shared edges and local tile origins for GPU precision. Keep features whole with stable ownership across seams. Stream compressed geometry, date indexes, change sets and landmark models from static storage. Decode in workers, cache by content hash, prefetch the next chapter and cancel stale requests. Begin with WebGPU and test a WebGL2 path without compute-only features. Use screen-space detail thresholds, instancing, bounded caches and lower mobile budgets. No live GIS dependency during playback.

**6. Define quality gates.** Pilot targets below are proposals for measurement. They do not describe achieved accuracy.

| Test | Initial gate |
|---|---|
| Modern alignment | Sample at least 30 distributed independent checkpoints. Aim for ≤2 m horizontal RMSE and ≤0.5 m bare-ground vertical RMSE on stable open surfaces. Report sample size, 95th percentile and worst errors separately. Use independent higher-quality control or mark unverified. |
| Historical alignment | Publish error by sheet and era. Aim for ≤5 m horizontal RMSE on suitable postwar aerials. If unsupported, limit zoom, generalise or omit. Report early survey uncertainty at its actual scale. |
| Buildings | Audit at least 100 stratified buildings per pilot area for omissions, false positives, height and roof type. Aim for ≤2 m median absolute height error where an independent reference exists. Review every featured landmark against dimensions and two withheld views. |
| Time and topology | Test both sides of every known event, interval ambiguity, reverse seeking, graph breaks, duplicated seams, floating buildings, flooded roads and dry bridge approaches. Save reproducible screenshot comparisons. |
| Usability | Choose reference devices and a network profile. Target a navigable first view within 5 seconds at 25 Mbps and ≥30 fps during the tour on the reference laptop. Measure cold starts and rapid seeking. Test keyboard, reduced motion, touch and fallback rendering. |
| Publication | Every event and model class has a source or explicit interpretation label. Complete permissions, community review for contributed material, credits and a correction route. |

## Build order and stopping points

1. **Feasibility pack.** Acquire a sample terrain tile, historical survey and two aerials bracketing the lake. Produce a control-point report, rights register, coverage map, and one cross-section through the old valley. Start community engagement alongside this work. If the valley floor is poorly constrained, mark a range and seek engineering sections before close-ups.
2. **Modern benchmark.** Build the Triangle, surrounding horizon and one measured bridge. Compare to withheld photographs. Test the streaming, camera and inspection tools. Record processing time, storage per square kilometre and hours per landmark.
3. **Lake pilot.** Meet the sequence tests above. Have reviewers compare the same views at several dates. Estimate the remaining work using measured effort per map sheet, district, era and landmark, with archive and consultation lead times separate.
4. **Full historical spine.** Deliver a continuous central Canberra tour from Country to the present, with broader regional context. Add date comparison, citations and versioned landmarks. Review early periods before public release.
5. **Metropolitan expansion.** Add Woden–Weston Creek, Belconnen, Tuggeranong, Gungahlin and Molonglo Valley in dated batches. Include connecting parkways and intervening hills. Audit outer suburbs independently of the centre. Keep a visible coverage map.
6. **Release and preservation.** Verify recent changes against the latest available capture, publish a dated edition, archive manifests and regression views, and export a film from the same timeline if desired. Update by adding observations and preserving earlier editions.

## Decision sheet

Recommendations are bold. Each choice is independent unless indicated. Selecting all recommendations is a complete brief for the pilot.

| # | Question | A | B | C |
|---|---|---|---|---|
| 1 | What should we prove first? | **Lake transformation** | Full chronology at low detail | One meticulous modern district |
| 2 | Where should detailed coverage end? | Central Canberra | **All urban Canberra with regional terrain** | ACT plus Queanbeyan and surrounds in detail |
| 3 | How far should the camera descend? | Aerial only | **Rooftops, plus selected street views** | Continuous street level, much more modelling |
| 4 | What should it look like? | Museum model in muted tones | **Natural light, real materials, restrained colour** | Photorealism where imagery rights permit |
| 5 | What should happen between uncertain dates? | Strict dated snapshots | **Marked transitions with a strict toggle** | Show earliest and latest plausible versions side by side |
| 6 | How should the opening be developed? | **Co-design from the outset, terrain study in parallel** | Begin with published landscape evidence and seek review before adding stories | Commission a separate community-led opening |
| 7 | How should we handle ordinary buildings? | Only individually verified structures | **Verified outlines and heights where possible, clearly marked estimates elsewhere** | Broad massing outside landmark precincts |
| 8 | How should the tour move? | One fixed panorama | **Recurring fixed views with short flights** | Continuous travelling camera |
| 9 | How much storytelling? | Minimal date and place labels | **Eight-minute captioned tour with optional deep dives** | Longer narrated documentary |
| 10 | Which devices lead? | **Desktop first, scalable mobile and WebGL2 fallback** | Equal mobile priority from day one | High-end WebGPU only |
| 11 | Which sources should we budget for? | Free digital holdings only | **Open first, quote specific scans and models before spending** | Explore commercial city models immediately |
| 12 | What should ship? | Interactive site only | **Interactive site, then matching 4K film** | Downloadable offline exhibition as well |
| 13 | How should the application be packaged? | **A standalone project** | Reuse existing packages as dependencies | Extract a shared library after the pilot |
