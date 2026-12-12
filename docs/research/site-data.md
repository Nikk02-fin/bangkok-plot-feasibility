# Site data for a Bangkok plot-in-3D browser tool (static hosting)

Researched 2026-12-12. Scope: Sukhumvit corridor, test points near Asok (13.7370 N, 100.5630 E) and Thong Lo (13.7300 N, 100.5800 E), 300-500 m radius. OSM tag coverage is being measured separately and is not repeated here.

Marks: **[C]** confirmed (read on the cited page), **[I]** inferred (my reasoning from confirmed claims), **[U]** unconfirmed.

## Bottom line

1. Every free vector basemap (OpenFreeMap, Protomaps, MapTiler, Stadia, Mapbox) takes building height from OSM tags. None adds height that OSM lacks. **[C]** per sections 4.1-4.5.
2. Overture, Microsoft and Google footprints add footprints, not heights, in Bangkok. Microsoft heights are not published for Thailand, Google polygons have no height, Google 2.5D heights are 4 m-resolution rasters capped at 100 m. **[C]** per sections 1-3.
3. Google Photorealistic 3D Tiles: Thailand is not listed as covered. **[C]** that the official table shows no 3D for Thailand, **[I]** on how to read the table (section 5).
4. Zoning polygons for the 2013 plan: the BMA has ArcGIS REST services and a public checker app, but I could not reach the servers from here, so exact layer URLs, CORS and terms are **[U]** (section 6b). A Ministry of Public Health layer named `LU_BKK_2566` is existing land use, not zoning.
5. No open legal road right-of-way (เขตทาง) dataset found. OSM has centrelines and names only. **[C/I]** section 7.

## 1. Overture Maps buildings

| Item | Finding |
|---|---|
| Release | Latest read: `2026-11-18.0`, schema v2.0.0, 2,544,125,628 buildings. **[C]** https://docs.overturemaps.org/blog/2026/11/18/release-notes |
| Coverage of Bangkok | Theme is "global coverage". **[C]** https://docs.overturemaps.org/guides/buildings/ . No Thailand-specific count or quality statistic published that I could find. **[U]** |
| Sources (global) | Google Open Buildings 899,260,245; OSM 711,692,283; Microsoft ML 688,384,781; Zenodo East Asia 212,052,648; Esri Community Maps 20,464,520; IGN Spain; City of Vancouver. **[C]** https://docs.overturemaps.org/blog/2026/11/18/release-notes . OSM has highest conflation priority. **[C]** https://docs.overturemaps.org/guides/buildings/ |
| Sources in Thailand | The Zenodo dataset covers China, Japan, North Korea, South Korea, Mongolia only. **[C]** https://zenodo.org/records/8174931 . Google 2.5D country list includes Thailand (see section 2) and Microsoft includes Thailand (section 3). So Bangkok footprints are most likely OSM + Microsoft + Google. **[I]** |
| Height / floors | Schema fields `height` (m) and `num_floors` (above ground), both optional. **[C]** https://docs.overturemaps.org/schema/reference/buildings/building/ . In Japan, Overture `height` is the OSM `height` tag and `num_floors` is `building:levels`. **[C]** https://note.com/moritoru/n/nbbe3a84066d3?hl=en (Japan only). |
| Height share for Bangkok / Thailand | No published figure. **[U]** Reasoning: Google polygons carry no height (https://terra-lab.ai/blog/building-footprint-datasets-compared **[C]**), Microsoft height coverage is US/Europe/Australia (section 3), so Bangkok heights in Overture are most likely OSM-derived and no better than OSM. **[I]** Your own Overture count will settle it. |
| Third-party OSM-only figure (not your measurement) | A June 2026 blog audit of Bangkok OSM buildings: 0.2% with a `height` tag, 2.2% with `building:levels`, 84.6% at a 4 m default. **[C]** https://okoe.fr/en/osm-building-heights.html . Treat as indicative only. |
| Known quality note | ML-derived footprints have lower precision, most pronounced in the Global South. **[C]** https://docs.overturemaps.org/guides/buildings/ |
| License | Theme is ODbL. Attribution line: `© OpenStreetMap contributors, Overture Maps Foundation`. Per-source: Google CC BY 4.0, Esri CC BY 4.0. **[C]** https://docs.overturemaps.org/attribution . Share-alike applies to a derived database, so a static extract committed to a public repo needs the extract offered under ODbL. **[I]** |
| License discrepancy | Overture says Microsoft footprints are "licensed under the Open Database License"; Microsoft's own README says CDLA Permissive 2.0. **[C]** both pages, see section 3. Not resolved. |

### Ways to get a small bbox into a static app

| Method | Detail | Status |
|---|---|---|
| One-off CLI extract to GeoJSON | `overturemaps download --bbox=W,S,E,N -f geojson --type=building -o out.geojson`. Reads cloud GeoParquet, transfers only the bbox. **[C]** https://docs.overturemaps.org/getting-data/ |
| One-off DuckDB extract | `read_parquet('s3://overturemaps-us-west-2/release/2026-11-18.0/theme=buildings/type=building/*', hive_partitioning=1)` filtered on `bbox.xmin/ymin`, `COPY ... TO 'x.geojson' WITH (FORMAT GDAL, DRIVER 'GeoJSON')`. Latest release is discoverable from `https://stac.overturemaps.org/catalog.json`. **[C]** https://docs.overturemaps.org/getting-data/ . A STAC-pruned file list ran 15x faster than globbing all 512 building files (4.1 s vs 62.5 s). **[C]** https://www.technicalgis.com/tutorials/geoparquet-duckdb-overture-maps |
| Official PMTiles on S3 | `s3://overturemaps-extras-us-west-2/tiles/` , HTTP `https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-11-18.0/buildings.pmtiles`. **[C]** https://docs.overturemaps.org/examples/overture-tiles . Docs call them an "X-ray" inspection tileset, "not designed to be a production-ready cartographic basemap". **[C]** same page. Full properties are only included at high zoom; the doc text says zoom 13, the profile code passes 14. **[C]** both, conflict unresolved. https://raw.githubusercontent.com/OvertureMaps/overture-tiles/main/profiles/Buildings.java |
| PMTiles cutout | `pmtiles extract <url> bangkok.pmtiles --bbox=...` produces a small file you can host yourself. **[C]** https://docs.overturemaps.org/examples/overture-tiles |
| Older beta bucket | `https://overturemaps-tiles-us-west-2-beta.s3.amazonaws.com/2026-11-18/buildings.pmtiles` is still what Overture's own Rapid example uses. **[C]** https://docs.overturemaps.org/examples/rapid . Rapid loads it from another origin, so CORS is probably enabled there. **[I]** |
| Browser reads of the S3 parquet via DuckDB-WASM | A DuckDB maintainer shows a single Overture parquet object read with HEAD + GET range requests "both native AND wasm"; a second example hit a CORS error on a bucket listing request. **[C]** https://github.com/duckdb/duckdb-wasm/discussions/2107 . Single-file reads likely work, globbing/listing likely does not. **[I]** CORS headers on the buckets themselves not verified. **[U]** |
| Public tile endpoint (not S3) | None found. **[U]** |

Gotcha: `sources[].update_time` is null for Google and Zenodo buildings (no capture date). **[C]** release notes link above.

## 2. Google Open Buildings 2.5D Temporal

Source for all rows: https://sites.research.google/gr/open-buildings/temporal/ and https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1 unless stated.

| Item | Finding |
|---|---|
| Covers Bangkok | Country list includes `THA Thailand`. **[C]** Bangkok-specific quality not published. **[U]** |
| Form | Rasters, not polygons. Bands: `building_presence`, `building_height`, `building_fractional_count`. **[C]** |
| Resolution | Pixel 0.5 m, effective ~4 m. Built from 10 m Sentinel-2 stacks of up to 32 frames. **[C]** |
| Years | Annual 2016-2023; last inference date 2023-06-30. **[C]** |
| Height meaning | `building_height`: height relative to terrain, range 0-100 m, capped at 100 m. Use only where presence confidence is high. **[C]** |
| Accuracy | Mean absolute error 1.5 m, "only evaluated in North America, Europe and Japan". Ground truth for heights was Global North only, "potential large errors for tall buildings". Output "not guaranteed to be orthorectified, especially for tall buildings"; roofs can be shifted. **[C]** |
| License | CC BY 4.0 or ODbL 1.0, user's choice. **[C]** |
| Outside Earth Engine | Public GCS bucket `open-buildings-temporal-data`, folder `v1`, anonymous access (`AnonymousCredentials`), Cloud Optimized GeoTIFFs, one manifest per S2 level-2 cell and year, CRS varies per manifest. **[C]** https://raw.githubusercontent.com/google-research/google-research/master/building_detection/open_buildings_temporal_download_region_geotiffs.ipynb . Tile pixel size and file size not stated there. **[U]** |
| Browser use | Range-reading COGs with geotiff.js needs CORS on the bucket. **[U]** |
| Fit | Central Bangkok has towers above 100 m (the tallest buildings are 275-315 m; https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Bangkok **[C]**), so the 100 m cap truncates exactly the buildings that matter in 3D context. At ~4 m effective resolution it cannot separate dense neighbouring buildings. Usable at most as a per-footprint zonal-mean fallback, flagged as an estimate. **[I]** |

## 3. Microsoft GlobalMLBuildingFootprints

Source: https://raw.githubusercontent.com/microsoft/GlobalMLBuildingFootprints/main/README.md unless stated.

| Item | Finding |
|---|---|
| Thailand coverage | Thailand appears in the per-country manifest summary of the Oct 2024 analysis (row `Thailand 1.8`, column header not visible in my extract, probably GB compressed). **[C]** row, **[I]** unit. https://tech.marksblogg.com/microsofts-global-ml-building-footprints.html . Dense-urban precision: README says quality "not perfect, particularly in dense urban areas". **[C]** |
| Heights in Thailand | The README's own "Buildings with height coverage" map (viewed, `images/building-height-coverage.png`) shades the US, Europe and Australia; Thailand and the rest of SE Asia are not shaded. **[C]** https://raw.githubusercontent.com/microsoft/GlobalMLBuildingFootprints/main/images/building-height-coverage.png . Global: 225,418,753 of 1,409,848,189 records have a height (16%). **[C]** https://tech.marksblogg.com/ms-buildings-2026.html . Every height-adding update in the README changelog names US/Europe/other non-Thai countries. **[C]** |
| Height field | `height` in metres, now `null` where not measured (was `-1` before 2026-11-12). Mean height inside the polygon from a neural net. **[C]** |
| License | CDLA Permissive 2.0. **[C]** |
| Access | Index `https://bfppub.blob.core.windows.net/%24web/2026-11-12/dataset-links.csv` (could not fetch it myself, **[U]**), one `.csv.gz` (line-delimited GeoJSON) per country and zoom-9 quadkey, no bbox query. **[C]** README + https://terra-lab.ai/blog/building-footprint-datasets-compared . Browser use: pre-extract only. **[I]** |

## 4. Vector basemaps with a building layer

All five are OSM-derived for buildings, so heights are OSM `height` / `building:levels` only. **[C]** per row sources.

| | Key? | Free tier | Building layer and height attribute | Height source |
|---|---|---|---|---|
| **OpenFreeMap** | No. "no API keys", no registration, no limits on views or requests. Style: `https://tiles.openfreemap.org/styles/liberty`. **[C]** https://openfreemap.org/ and https://openfreemap.org/quick_start/ | Free, commercial use allowed, no SLA, "may discontinue it at any time". Terms forbid automated data collection except small offline downloads (3,000 tiles or 50 MB per download, 4 parallel, unique User-Agent). **[C]** https://openfreemap.org/tos/ | OpenMapTiles schema, layer `building`: `render_height`, `render_min_height`, `colour`, `hide_3d`. **[C]** https://openmaptiles.org/schema/ | OSM. `render_height = ceil(COALESCE(height, levels * 3.66, 5))`, so an untagged building gets 5 m and you cannot tell it from a real 5 m. **[C]** https://raw.githubusercontent.com/openmaptiles/openmaptiles/master/layers/building/building.sql |
| **Protomaps** | Hosted API: yes, key required, CORS allow-list per key. **[C]** https://protomaps.com/api . Or self-host a PMTiles file: no key. | API free for non-commercial use, soft cap 1,000,000 tile requests/month, not shut down automatically. **[C]** https://protomaps.com/about . Planet file ~120 GB, zooms 0-15; use `pmtiles extract`, each extra zoom roughly doubles size; hotlinking the daily builds is discouraged. **[C]** https://docs.protomaps.com/basemaps/downloads | Layer `buildings`: `height`, `min_height`, `kind` (`building`, `building_part`, `address`), `layer`. z0-14 merged buildings, z15+ individual OSM buildings; height "may be quantized at low zoom". **[C]** https://docs.protomaps.com/basemaps/layers | OSM (basemap is OSM + Natural Earth). **[C]** same page |
| **MapTiler** | Yes, key. | Free plan: 100k API requests/month, 5k sessions, 1 API key, 5 custom styles. **[C]** https://www.maptiler.com/cloud/pricing/ . Free plan limited to non-commercial use and R&D for commercial products. **[C]** https://www.maptiler.com/cloud/terms | `building`: `render_height`, `render_min_height`, `colour`, `hide_3d`. **[C]** https://docs.maptiler.com/schema/planet | "All OSM Buildings". **[C]** same page |
| **Stadia Maps** | Needs domain auth or API key for non-local web. **[C]** https://docs.stadiamaps.com/vector/ | Free: 200,000 credits/month, non-commercial; 1 credit per vector tile. Starter $20/month for commercial. Development, testing, demonstration allowed on free plan. **[C]** https://tiles.stadiamaps.com/products/maps and https://stadiamaps.com/learn/what-does-a-free-map-api-cost | OpenMapTiles-compatible, so `building` with `render_height`, `render_min_height`, `hide_3d`. Vector tiles z0-14, overzoomed beyond. **[C]** https://docs.stadiamaps.com/tutorials/adding-3d-buildings-to-your-maps-with-maplibre and https://stadiamaps.com/learn/vector-versus-raster-map-tiles | OSM. **[C]** https://tiles.stadiamaps.com/products/maps |
| **Mapbox** | Yes, access token. | GL JS: 50,000 map loads/month free, $5.00 per 1,000 for 50,001-100,000. Vector Tiles API: 200,000 requests free. **[C]** https://www.mapbox.com/pricing | Streets v8 layer `building`: `height` (m, rounded), `min_height`, `extrude` ("true"/"false"; only `extrude=true` parts for 3D). **[C]** https://docs.mapbox.com/data/tilesets/reference/mapbox-streets-v8/ | "Often derived from `building:levels` on OpenStreetMap", 3 m per level when no height is given. **[C]** same page |

Notes:
- The OpenMapTiles-style `render_height` default of 5 m applies to OpenFreeMap by schema and likely to MapTiler and Stadia (same schema). **[I]** Whether the shipped OpenFreeMap Liberty style already extrudes buildings was not checked. **[U]**
- For the app's own envelope logic, request raw tags (Overture `height`, `num_floors`) rather than a basemap's computed value, so "unknown" stays distinguishable from "5 m". **[I]**
- GitHub Pages can host a self-extracted PMTiles basemap: published site max 1 GB, soft 100 GB/month bandwidth. **[C]** https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits . Whether Pages serves HTTP Range requests as PMTiles needs. **[U]**

## 5. Google Photorealistic 3D Tiles (Map Tiles API)

| Item | Finding |
|---|---|
| Covers Bangkok | Not on the official table. In https://developers.google.com/maps/coverage the Thailand row shows a single dot under "Map Tiles 2D / 3D" and a dash (no feature) under "Maps 3D (JavaScript, Android, iOS)", while 3D-covered countries (Albania, Tunisia) show two dots and a dot under "Maps 3D". **[C]** table, **[I]** that a single dot means 2D only (the page does not define the pair). Google markets 3D tiles for "over 49 countries". **[C]** https://mapsplatform.google.com/maps-products/map-tiles . Cheapest verification: one request to the 3D tiles root and see whether Bangkok tiles resolve. **[U]** |
| Key and billing | API key on a Google Cloud project with billing enabled. Billing is per root tile request. **[C]** (billing model) https://mapsplatform.google.com/resources/blog/build-immersive-maps-at-scale-with-photorealistic-3d-2d-and-street-view-tiles-now-in-ga . "No credit card needed" is not offered; I did not find a no-card path. **[U]** |
| Price | SKU "Photorealistic 3D Tiles", Enterprise tier: 1,000 free events/month, then $6.00 per 1,000 up to 100,000, $5.10 to 500,000. Price page is undated. **[C]** https://developers.google.com/maps/billing-and-pricing/pricing |
| Terms for a public demo | Visualisation only; no geodata extraction, no offline use, no image analysis or object detection. Must not "create content based on Google Maps Content" such as 3D models. You may overlay your own 3D objects only if not "extracted, traced, or otherwise derived" from the tiles, and the UI must state which parts come from Google. Google logo and `copyright` attribution required and must not be obscured. Respect `Cache-Control`. **[C]** https://developers.google.com/maps/documentation/tile/policies |
| Fit | An envelope extruded from a drawn plot, placed among Google tiles, is a hybrid visualisation (allowed if labelled). But if Bangkok is not covered the product is moot. **[I]** |

## 6. Bangkok and Thai government open data

### 6(a) Building footprints and heights

| Source | Finding |
|---|---|
| BMA building footprints or heights | No downloadable building height dataset found. A 2024 BMA policy document says the BMA already holds aerial photos and LiDAR in some areas but "these data lack consolidation and linkage"; it plans to gather Digital Twin data. **[C]** https://bma-csc.bangkok.go.th/csc/wp-content/uploads/2024/07/%E0%B8%99%E0%B9%82%E0%B8%A2%E0%B8%9A%E0%B8%B2%E0%B8%A2%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B8%A7%E0%B9%88%E0%B8%B2-215-%E0%B8%82%E0%B9%89%E0%B8%AD.pdf (Thai text, my translation). An academic paper on central Bangkok states there is an open footprint layer but "it still lacks building height data" and used Microsoft footprints plus a UAV surface model over ~10 km2. **[C]** https://ijg.e-geoinfo.com/index.php/journal/article/download/3543/1933 |
| CPUD site download list | The page https://webportal.bangkok.go.th/cpud/page/sub/22628/ lists "ดาวน์โหลด ข้อมูลอาคารใน กทม. และผังเมืองรวม กทม. (Dashboard)". Content and fields behind it not opened. **[U]** |
| `3dcpd.bangkok.go.th` | No search hit for this host. **[U]** |
| GISTDA | Searched for building footprint or height open data; nothing found. **[U]** |
| Thailand OSM buildings (HOT export) | ODbL, GeoPackage, Shapefile, GeoParquet and a PMTiles resource on HDX. **[C]** https://data.humdata.org/dataset/hotosm_tha_buildings . Same OSM tags, so no new heights. **[I]** |

### 6(b) Bangkok Comprehensive Plan B.E. 2556 (2013) land use zones

Status of the plan: the 2556 plan is still the one used for building permits. The 4th revision draft was approved by the provincial town planning committee on 9 April 2026, went into 90-day public notice 10 Aug to 9 Nov 2026, and BMA says the new plan could be enacted in October 2027. **[C]** https://www.thaipost.net/news-update/998958 and https://nestopa.com/th/articles/bangkok-city-planning-update ; notice dates also at https://www.ddproperty.com/%E0%B8%84%E0%B8%B9%E0%B9%88%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%8B%E0%B8%B7%E0%B9%89%E0%B8%AD%E0%B8%82%E0%B8%B2%E0%B8%A2/e0b881e0b88ee0b8abe0b8a1e0b8b2e0b8a2e0b8aae0b8b5e0b89ce0b8b1e0b887e0b980e0b8a1e0b8b7e0b8ade0b887-e0b89be0b8a3e0b8b0e0b982e0b8a2e0b88a-4294 . The draft's zone numbering differs (residential subclasses go from ย.1-ย.10 to ย.1-ย.15). **[C]** https://www.lad.co.th/post/%E0%B8%AA%E0%B9%88%E0%B8%AD%E0%B8%87%E0%B8%9C%E0%B8%B1%E0%B8%87%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87%E0%B8%81%E0%B8%A3%E0%B8%B8%E0%B8%87%E0%B9%80%E0%B8%97%E0%B8%9E%E0%B8%AF-%E0%B8%88%E0%B8%B2%E0%B8%81%E0%B8%9B%E0%B8%B5-2566-%E0%B8%AA%E0%B8%B9%E0%B9%88-%E0%B8%A3%E0%B9%88%E0%B8%B2%E0%B8%87%E0%B8%9C%E0%B8%B1%E0%B8%87%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87%E0%B8%89%E0%B8%9A%E0%B8%B1%E0%B8%9A%E0%B8%9B%E0%B8%A3%E0%B8%B1%E0%B8%9A%E0%B8%9B%E0%B8%A3%E0%B8%B8%E0%B8%87%E0%B8%84%E0%B8%A3%E0%B8%B1%E0%B9%89%E0%B8%87%E0%B8%97%E0%B8%B5%E0%B9%88-4-%E0%B8%A1%E0%B8%B5%E0%B8%AD%E0%B8%B0%E0%B9%84%E0%B8%A3%E0%B9%80%E0%B8%9B%E0%B8%A5%E0%B8%B5%E0%B9%88%E0%B8%A2%E0%B8%99%E0%B8%9A%E0%B9%89%E0%B8%B2%E0%B8%87-1 . The tool must label which plan it uses and pick the enacted layer, not the draft layer.

**Services that exist (confirmed to be listed), contents unconfirmed**

| Service | Evidence |
|---|---|
| `https://cpudgiapp.bangkok.go.th/arcgis/rest/services` (BMA ArcGIS Server, "open" access mode) | Listed in the Dateno registry with REST info/services/sitemap endpoints. **[C]** https://dateno.io/registry/catalog/temp00005426 . Host resolves in BMA's address block. **[C]** https://whois.ipip.net/cidr/203.155.220.0/24 . I could not open it (ECONNRESET and timeouts from three different fetchers), so folder and layer names, `supportedQueryFormats`, and CORS are all **[U]**. It may be geo-restricted or just slow. |
| `https://bmagis.bangkok.go.th/arcgis/rest/services` (second BMA ArcGIS Server, hosted layers) | Same registry. **[C]** https://dateno.io/registry/catalog/temp00005425 . A hosted `FeatureServer` layer on this host is indexed with `f=pjson`. **[C]** https://bmagis.bangkok.go.th/arcgis/rest/services/Hosted/KhlongSan_Webmap_WFL1/FeatureServer/2?f=pjson . Zoning layers on it: **[U]** |
| `https://cityplangis.bangkok.go.th/bma_cpudd/cmpweb` (BMA "ตรวจสอบผังเมืองรวมและข้อบัญญัติ กทม." web checker) | Snapshot dated 5 Jun 2025 lists layers: `ผังการใช้ประโยชน์ที่ดิน (Landuse Plan)` by class (low, medium, high density residential, warehouse, conservation, government), `ผังโครงข่ายการคมนาคมและขนส่ง` with legend "ขนาดเขตทาง 12/16/20/.../60 เมตร", parcels `แปลงที่ดิน`, roads `ถนน`, 1:1000 Dept of Lands sheets, a 500 m rail-station buffer, and the bylaw zones. **[C]** https://cityplangis.bangkok.go.th/bma_cpudd/cmpweb . This app is the user-facing proof that a queryable zone layer exists. The REST URL it calls is **[U]**. |
| `https://cpudgiportal.bangkok.go.th/portal` (BMA ArcGIS Enterprise portal) | Hosts a web viewer of the draft plan with layers `แผนผังกำหนดการใช้ประโยชน์ที่ดิน`, `แผนผังคมนาคมและขนส่ง`, `ผังสาธารณูปโภค`. **[C]** https://cpudgiportal.bangkok.go.th/portal/apps/webappviewer/index.html?id=3ce8216cd37140409bcc99385a02bd21 (draft, 15-day notice version). Item JSON fetch timed out. **[U]** |
| Check ผังเมือง กทม. mobile app | Same plan data in an Android app by the BMA City Planning Dept; updated 9 Sep 2025. **[C]** https://play.google.com/store/apps/details?id=th.go.bangkok.cityplangis&hl=th . No API documented there. **[U]** |
| `data.bangkok.go.th` (BMA open data, Thai-GDC/CKAN) | Portal exists; in the one listing I read most datasets show "License not specified". **[C]** https://data.bangkok.go.th/th/dataset?q=%E0%B9%80%E0%B8%82%E0%B8%95 . I did not find a zoning dataset there. **[U]** |
| DPT (กรมโยธาธิการและผังเมือง) on `gdcatalog.go.th` | Lists "ขอบเขตผังเมือง" (plan boundaries in GIS, 8 Aug 2025) and "รายชื่อผังเมืองที่ประกาศบังคับใช้" with license "Open Data Common". **[C]** https://gdcatalog.go.th/en/organization/cf76ce56-0639-421b-9d88-28779d55a2b6 and https://gdcatalog.go.th/th/dataset/gdpublish-dpt-01-01 . These are plan area extents, not land-use zone polygons. **[I]** DPT's "National Comprehensive Plan Database" covers all 76 provinces plus Bangkok but no API or download URL was found. **[C]** claim, **[U]** access. https://www.facebook.com/DPT.PR.GO.TH/posts/%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%9A%E0%B8%90%E0%B8%B2%E0%B8%99%E0%B8%82%E0%B9%89%E0%B8%AD%E0%B8%A1%E0%B8%B9%E0%B8%A5%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B8%9C%E0%B8%B1%E0%B8%87%E0%B9%80%E0%B8%A1%E0%B8%B7%E0%B8%AD%E0%B8%87%E0%B9%81%E0%B8%AB%E0%B9%88%E0%B8%87%E0%B8%8A%E0%B8%B2%E0%B8%95%E0%B8%B4-national-comprehensive-plan-database-%E0%B9%80%E0%B8%9B%E0%B9%87%E0%B8%99%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%9A%E0%B8%90%E0%B8%B2/3069887076390665 |
| Legal text and zone tables | Ministerial Regulation enforcing the 2013 plan (Royal Gazette 16 May 2556): zone definitions and FAR/OSR tables. **[C]** https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf . Project road annex lists project roads in 7 classes starting with class ก at 12.00 m ROW, 19 roads. **[C]** https://download.asa.or.th/03media/04law/cpa/mr56-bma-projectroads.pdf |
| Third-party wrapper | BumiAtlas offers Bangkok zoning (land use, FAR, BCR, OSR, max height, min lot) over an MCP server with Google sign-in, no browser REST endpoint, no stated date or plan version. **[C]** https://bumiatlas.com/mcp-docs/thailand . Not usable from a static app. It does suggest BMA zone polygons with FAR attributes can be obtained. **[I]** |
| Misleading layer to avoid | `https://pherportal.moph.go.th/arcgis/rest/services/MOPH_DATA/LU_BKK_2566/FeatureServer/15` is a polygon layer for Bangkok (extent 100.33-100.94 E, 13.49-13.95 N), WGS84, query formats JSON/geoJSON/PBF, max 2000 records per call, but its fields are existing land use codes (`LU_CODE` like `A001` "Integrated farm", `LU_DES_EN`, Thai descriptions), not zoning classes, FAR or OSR. **[C]** https://pherportal.moph.go.th/arcgis/rest/services/MOPH_DATA/LU_BKK_2566/FeatureServer/15?f=pjson . License and CORS **[U]**. Do not use it for "which zone". |
| Terms of use | No license statement found for BMA ArcGIS layers. Anecdotally BMA staff in a Thai QGIS group say the data is BMA open data, but a requester says they had to send a letter to the BMA GI office and pay. **[C]** that the thread says this, **[U]** which is true. https://www.facebook.com/groups/qgisthailand/posts/25128005026798533 |

**Suggested way to settle 6(b) (needs a machine that can reach BMA)**: open `https://cpudgiapp.bangkok.go.th/arcgis/rest/services?f=pjson`, find the layer the CMP checker uses, then check `supportedQueryFormats` (GeoJSON, PBF), `maxRecordCount`, and test a `fetch()` from a page on another origin for CORS. If CORS is closed or unreliable, query once with `returnGeometry=true` for the Sukhumvit area and freeze it as static GeoJSON, after asking the BMA GI office (สำนักงานภูมิสารสนเทศ, สำนักการวางผังและพัฒนาเมือง) for permission. **[I]**

## 7. Roads

| Question | Finding |
|---|---|
| Is OSM the practical source for centrelines and names? | Yes, for free and browser-ready. All five basemaps above draw roads from OSM or an OSM derivative; Overture transportation is OSM (769,107,174 features globally) plus TomTom (11,421,775). **[C]** https://docs.overturemaps.org/blog/2026/11/18/release-notes . Overture roads need the same extract step as buildings. **[I]** |
| Road width in OSM | Thai community tags `width`, `lanes`, `narrow` on narrow roads, with `source:width=estimated` common; this is estimated carriageway width, not legal เขตทาง. **[C]** https://community.openstreetmap.org/t/when-should-the-lanes-tag-be-applied/107864 and https://wiki.openstreetmap.org/wiki/Thailand/Conventions . So OSM width cannot stand in for legal ROW. **[I]** |
| Open source of legal ROW | None confirmed. Leads: (1) BMA "BangkokRoad" viewer shows ROW width, lane count, start and end points for roads under BMA Public Works, district offices and other agencies; PropertyRead describes viewing and name search only, no download or API. **[C]** https://www.propertyread.com/2024/08/bangkokroad.html . (2) The plan's project-road layer and annex give ROW for planned widenings (12 m up to 60 m classes; 136 roads in the 2013 plan). **[C]** https://download.asa.or.th/03media/04law/cpa/mr56-bma-projectroads.pdf and https://bma-csc.bangkok.go.th/csc/wp-content/uploads/2024/07/%E0%B8%99%E0%B9%82%E0%B8%A2%E0%B8%9A%E0%B8%B2%E0%B8%A2%E0%B8%9C%E0%B8%B9%E0%B9%89%E0%B8%A7%E0%B9%88%E0%B8%B2-215-%E0%B8%82%E0%B9%89%E0%B8%AD.pdf (table: 136 roads in the 2556 plan). (3) BMA Public Works reported an ongoing survey of public road ROW in 2021 for the high-density residential zones, so authoritative ROW is not complete. **[C]** https://www.facebook.com/yotabma/posts/%E0%B8%AA%E0%B8%B3%E0%B8%99%E0%B8%B1%E0%B8%81%E0%B8%81%E0%B8%B2%E0%B8%A3%E0%B9%82%E0%B8%A2%E0%B8%98%E0%B8%B2-%E0%B8%81%E0%B8%97%E0%B8%A1-%E0%B8%88%E0%B8%B1%E0%B8%94%E0%B8%9B%E0%B8%A3%E0%B8%B0%E0%B8%8A%E0%B8%B8%E0%B8%A1%E0%B9%81%E0%B8%99%E0%B8%A7%E0%B8%94%E0%B8%B4%E0%B9%88%E0%B8%87%E0%B8%A3%E0%B8%B0%E0%B8%AB%E0%B8%A7%E0%B9%88%E0%B8%B2%E0%B8%87%E0%B8%AA%E0%B8%B3%E0%B8%99%E0%B8%B1%E0%B8%81%E0%B8%81%E0%B8%B1%E0%B8%9A%E0%B8%AB%E0%B8%B1%E0%B8%A7%E0%B8%AB%E0%B8%99%E0%B9%89%E0%B8%B2%E0%B8%9D%E0%B9%88%E0%B8%B2%E0%B8%A2%E0%B9%82%E0%B8%A2%E0%B8%98%E0%B8%B2%E0%B9%80%E0%B8%82%E0%B8%95-%E0%B8%84%E0%B8%A3%E0%B8%B1%E0%B9%89%E0%B8%87%E0%B8%97%E0%B8%B5%E0%B9%88-1256/4583980001693345 |
| Why ROW matters for the envelope | Ministerial Regulation No. 33 (B.E. 2535, as amended by No. 50 B.E. 2540): a high-rise or extra-large building up to 30,000 m2 total floor area needs a 12 m plot frontage on a public road with ROW of at least 10 m, continuous to another road of at least 10 m; above 30,000 m2 it needs at least 18 m. **[C]** (from the PDF text excerpt, full text not read) https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf . A static tool can only show this as a user input or warning, not compute it from open data. **[I]** |

## Ranked recommendation

1. Footprints and heights: pre-extract Overture `2026-11-18.0` buildings for central Bangkok with DuckDB or `pmtiles extract`, ship as a static file in the repo with the ODbL attribution, show `height` only where present and label every other building as estimated.
2. Basemap and roads: OpenFreeMap (no key) for development, or a self-hosted Protomaps extract on GitHub Pages for stability; both are OSM-derived, so keep the app's own height logic instead of `render_height`.
3. Zoning: get the BMA 2013-plan land-use layer from a machine that can reach `cpudgiapp.bangkok.go.th`, confirm terms with the BMA GI office, freeze it as static GeoJSON; skip Google 3D Tiles, Google 2.5D and Microsoft heights.

## Open questions

- Exact BMA layer URL for the enacted 2556 land-use zone polygons, its field names (zone code, FAR, OSR), CORS, and terms. I could not reach `cpudgiapp.bangkok.go.th` or `cpudgiportal.bangkok.go.th` from my tools.
- Whether the BMA data carries a license, and whether a letter or fee is needed (only anecdotal evidence).
- Whether `3dcpd.bangkok.go.th` exists and what it serves (no hits).
- What the CPUD "building data and comprehensive plan dashboard" download actually contains.
- Overture height and `num_floors` share for Thailand/Bangkok (no published number; needs your own count).
- Whether Overture carries any Microsoft height in Thailand (README map says none; not checked row by row).
- CORS and Range behaviour of `overturemaps-extras-us-west-2` and the Google GCS bucket from a browser; GitHub Pages Range support for PMTiles.
- Whether the Overture PMTiles carry `height`/`num_floors` from zoom 13 or 14, and their max zoom (docs and code disagree).
- Google 3D Tiles for Bangkok: confirm with a real root-tile request; the coverage table reading is inferred.
- Microsoft vs Overture license wording for Microsoft-derived footprints (ODbL vs CDLA Permissive 2.0).
- Whether the OpenFreeMap Liberty style already renders 3D buildings.
- Legal ROW (เขตทาง) for Sukhumvit side sois: no open source found; the BangkokRoad viewer may be the only public view and has no documented download.
