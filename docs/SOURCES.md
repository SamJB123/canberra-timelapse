# Geography and research

The [public evidence page](https://canberra-through-time.samjb.workers.dev/evidence) has the bibliography, accuracy summary, coverage map, valley section and attribution. The [timeline](https://canberra-through-time.samjb.workers.dev/transcript) links each of 60 moments to its context and sources. The [download register](https://canberra-through-time.samjb.workers.dev/data-register.json) lists paths, roles, byte counts and SHA-256 hashes for the published data.

## Interpreting the result

The project is an independent visual reconstruction. The opening acknowledges Ngunnawal Country and continuing connections to the ACT and region. It uses public accounts and avoids locating sensitive sites or inventing ceremonies. No community consultation or endorsement is claimed.

| Check | Result | Interpretation |
| --- | --- | --- |
| Elevation | 2,731 gentle-slope marks, 0.536 m root mean square error | Contemporary contours compared to surveyed marks. This does not establish historical heights. |
| Historic survey grid | 78 check points, 0.429 m root mean square error | Measures the fitted survey grid transformation. Aerial alignment is less precise. |
| 1958 photography | 14 withheld road blocks, 5.93 m root mean square error | A local registration check. It does not determine the exact pre-colonial river or vegetation. |
| Commonwealth Avenue Bridge | 11 of 43 marks held out, 0.049 m root mean square error | Applies to this fitted deck profile. Most ordinary bridge heights and piers are inferred. |
| River | 738 four-metre grid pages, 1,170 shared edges | The edge samples agree across historic and modern surface channels. |
| Buildings | 164,679 ordinary polygons in the compiled model | Includes estimated ages, heights, materials and roof forms. Each is a mapped polygon, which can represent part of a building. |
| Footprint comparison | 63,088 eligible ACT polygons, median best intersection over union 0.483 | Before gap filling, 30,459 had a match of at least 0.5 in Overture and 5,348 had no overlap. The sources differ in coverage, vintage and partitioning. |

The road alignment, stadium and institutional precincts, temporary events and reconstructed wings vary in detail. Most production dates for individual houses are neighbourhood estimates. The camera’s calendar can give an exact day even for a broad historical process. Use the card and its notes for evidential precision. Strict dates suppresses most interpolated historic development. Modern paths and trees are excluded from the opening in both modes.

Hydrology follows the reconstructed surface, the training of the river, connected areas accessible from the dam and an approximate water-level curve between historical anchors. The real inundation was not observed every day. Roads, ditches and cuts visible in recent contours can affect earlier views. The model uses a 555.93 m AHD full supply level.

Individual crowd sizes and positions are illustrative. The Apology scene places 7,200 people outside, including 1,425 seated. The 1927 opening decorations are separate from the building in its operational years. The Embassy timeline concerns its presence on the original lawns, with several early displacements and a permanent return from 26 January 1992. A gap in this location does not indicate an end to the movement. See the [National Museum’s account](https://www.nma.gov.au/defining-moments/resources/aboriginal-tent-embassy).

## Coordinate model

- Horizontal sources are converted to GDA2020 / MGA zone 55, EPSG:7855. Local `x = easting − 693000` and `z = 6092000 − northing`. One unit equals one metre. Local `y = AHD height − 550` where the AHD survey is available.
- ACTmapi 2020 two-metre contours provide a six-metre central grid and a 24-metre city grid. The outer horizon uses coarser Copernicus elevations. Lake changes and river pages use a four-metre grid. There is no vertical exaggeration.
- The national triangle, Capital Hill, the central valley and specific crossings have local corrections. `src/approach.ts` gives the conversion for Molonglo bridge approach coordinates. Parliament House coordinates use the rotation in `scripts/architecture.py`. The model entries in the data register note their local axes.

## Data preparation

The published tree is already prepared. Ordinary development needs neither the acquisition scripts nor fresh downloads. For an intentional data rebuild use Python 3.13 in `.venv` with `requirements.txt`, Poppler utilities, FFmpeg and Node. Preserve the original inputs and review any new source vintage before replacing a published layer. The workbench is in `data/raw/` and `data/stage/`. Summaries are in `data/evidence/`.

| Material | Source and working files |
| --- | --- |
| Terrain and control | [ACTmapi](https://www.actmapi.act.gov.au/), [2020 two-metre contours](https://actmapi-open-data.s3.amazonaws.com/DataDownload/GIS/Contours/2020/Contour_2m.gdb.zip), ACT survey control and Stromlo grid marks. The extracted geodatabase is `Contour_2m.gdb`. |
| River and former city | Historic ACT survey sheets, 1950s aerial flights, control points and terrain. The valley trace and stereo checks use 1958 photography. Original photographs are reference material only. |
| Horizon | [Copernicus DEM GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM). The S36 E149, S36 E148, S35 E148 and S35 E149 tiles are `dem.tif`, `demW.tif`, `north148.tif` and `north149.tif`. |
| Buildings | [Overture Maps](https://overturemaps.org/) release `2026-11-18.0`, `building` and `building_part` GeoParquet in `buildings.parquet` and `building_parts.parquet`. Bounds in longitude and latitude are `148.92,-35.495,149.248,-35.118`. ACT building polygons supplement the coverage. |
| Roads, vegetation and water | ACTmapi carriageways, attributed roads, kerbs, lights, bridges, paths, tree crowns, public planting records, hydrography and divisions. The Canberra [BBBike extract](https://download.bbbike.org/osm/bbbike/Canberra/) supplies `Canberra.osm.pbf`. |
| Anzac Parade | The [NCA heritage plan](https://www.nca.gov.au/sites/default/files/2023-07/anzac_parade_hmp_2022.pdf), pp. 12–13 and 55, documents the interrupted median, crushed brick, Hebe beds and forecourt. [ACT aerial imagery](https://tiles.arcgis.com/tiles/E5n4f1VY84i0xSjy/arcgis/rest/services/ACT_Aerial_Imagery_Current/MapServer) © Australian Capital Territory and MetroMap supplied reference measurements for the 14 pairs of beds and pedestrian links. The road edges and forecourt come from the local road and precinct datasets. Present-day outlines approximate the original layout. The linked paths use an estimated 2011 date. |
| Growth | [DLR World Settlement Footprint Evolution](https://download.geoservice.dlr.de/WSF_EVO/files/WSFevolution_v1_148_-36.tif) resampled from `settlement.tif`, district records, dated road and landmark anchors. |

These scripts are research stages with cached intermediate results. Several require prepared control points or a specific source edition. The groups below follow their dependencies. They require individual review.

1. `catalogue.py`, `act.py`, `historic.py`, `sheets.py`, `reference_set.py` and `trees.py` gather records, imagery and checks. See `scripts/act.py` for the selected attributes and bounding boxes.
2. `surface.py`, `epochs.py`, `control.py`, `stereo.py`, `rectify.py` and `residuals.py` create or check terrain, temporal anchors and alignment. `capital.py` models Capital Hill.
3. `lake.py`, `valley_checks.py`, `reach_survey.py`, `reaches.py`, `river_checks.py`, `inland_survey.py` and `inland.py` handle the pre-lake channel, flood thresholds and additional impoundments.
4. `land.py`, `precincts.py`, `street_source.py`, `streets.py`, `bridge_check.py`, `paving.py --refresh`, `streetscape.py` and `anzac.py` generate ground material, precinct and street geometry, with dated markings and furniture.
5. `urban.py`, `roofs.mjs`, `architecture.py` and `groves.py` generate buildings, ridge lines, architectural parts and planting. Keep matched building and roof tiles together. Rebuild affected street and tree tiles after alignment changes.
6. `validation.py` and `chronology.py` check the results. Regenerate reader pages and the download register with `pnpm notes`. Check the camera route and both renderers before release.

## Attribution

The [credits section](https://canberra-through-time.samjb.workers.dev/evidence#credits) and both upload descriptions include attribution. Derived OpenStreetMap and Overture database elements are provided under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap attribution](https://www.openstreetmap.org/copyright). DLR settlement data is adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). ACT source terms, Copernicus credits and other individual references are linked from the register. Audio and artwork have separate rights.

Raw archival scans are excluded from the downloadable database. The independent artwork used for social previews and the suggested YouTube thumbnail is illustrative. It should not be used to infer historic geometry.

