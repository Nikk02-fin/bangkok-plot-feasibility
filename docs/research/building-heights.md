# Open building-height datasets for central Bangkok, compared with OpenStreetMap

Researched 2026-12-12. Area: bounding box 100.556, 13.722 to 100.585, 13.750 (zone block ย.10-4, Asok to Thong Lo, plus 300 m). The box is about 3.14 km x 3.10 km, so about 9.7 km2 **[I]** (0.029 deg of longitude x 108.2 km per degree at 13.7 N, 0.028 deg of latitude x 110.6 km). That matches the 3.1 x 3.1 km area of the OSM baseline.

Marks: **[C]** confirmed (read on the cited page), **[I]** inferred (my reasoning from confirmed claims), **[U]** unconfirmed.

Not repeated here: the OSM, Overture, Microsoft and Google source survey in `docs/research/site-data.md`. Where I rely on it, I say so.

## Bottom line

1. **No source gives a measured share for our block.** I had no shell in this run, so I could not count Overture features or open a shapefile. Every share below is published for a larger area, true by construction, or inferred. The one number I did measure is Wikidata (section 9).
2. **Best for this tool: 3D-GloBFP.** Per-building height on every footprint in its tile, CC BY 4.0, one 142.8 MB zipped shapefile contains our whole box. Runner-up: GlobalBuildingAtlas (GBA.LoD1), likely the finer product (3 m height raster, 2019 imagery) but licensed CC BY-NC 4.0, so it is a blocker for any tool that is not plainly non-commercial. **[C]** facts, **[I]** ranking.
3. **These products lift "has a height value" from about 10 % to about 100 %, but the values are model estimates, not tags.** Published errors: GBA RMSE 5.9 m for Asia; 3D-GloBFP RMSE 1.9 to 14.6 m depending on subregion; neither paper reports a Bangkok validation. Both say tall buildings are the weak spot. Tagged heights stay at 10 %; the other 90 % must be labelled "modelled, plus or minus several metres". **[C]** errors, **[I]** conclusion.
4. **Overture and Microsoft add nothing in Bangkok.** Microsoft heights are not published for Thailand, and Overture's height field is mostly OSM's or Microsoft's. So Overture is no better than OSM's 10 % here. **[C]** Microsoft, **[I]** Overture.
5. **Rasters at 90 to 100 m (GHSL, WSF 3D) cannot give per-building heights.** Google 2.5D (4 m effective, 100 m cap) can only be turned into a per-footprint estimate by averaging pixels, and it truncates Bangkok towers. **[C]**

## Baseline

OpenStreetMap, measured 2026-12-12 on a 3.1 x 3.1 km area around the block: 7,903 buildings, 245 with `height`, 772 with `building:levels`, 778 with either (about 10 %). **[C]** `docs/research/zone-pick.md` section 4. That is 3.1 % with `height` and 9.8 % with levels.

A third-party June 2026 audit of Bangkok OSM buildings (area not stated, sample size not stated, audit date not stated) found 0.2 % with a `height` tag, 2.2 % with `building:levels` and 84.6 % sitting at a 4 m default. **[C]** https://okoe.fr/en/osm-building-heights.html . Central Bangkok is therefore tagged better than the city average. **[I]**

## Ranking

Rank is by how far each source lifts the share of buildings with a height value above 10 %. "Kind" says whether the figure is measured, published or inferred.

| Rank | Source | Share of buildings with a height in our box | Kind | Height per building? | Licence | Usable in a public web tool with attribution? |
|---|---|---|---|---|---|---|
| 1 | 3D-GloBFP | about 100 % of its own footprints (all 1.7 B of 1.7 B carry a height) | published global, inferred for Bangkok | Yes, modelled | CC BY 4.0 | Yes **[I]**, check the footprint source (section 1) |
| 2 | GlobalBuildingAtlas (GBA.LoD1) | 97.7 % of 2.75 B buildings globally | published global, not Bangkok | Yes, modelled | CC BY-NC 4.0 (heights); ODbL (OSM and Microsoft polygons) | Only if non-commercial **[I]** |
| 3 | Google Open Buildings 2.5D Temporal | no per-building figure; every 4 m pixel has a value | inferred | No, raster | CC BY 4.0 or ODbL 1.0 | Yes, but needs pixel-to-footprint averaging and caps at 100 m |
| 4 | GISTDA 3D (GeoTwin) LOD1 Thailand | unknown | unconfirmed | Probably (LOD1), not stated | "License not specified" | Not without asking GISTDA |
| 5 | GHSL GHS-BUILT-H R2023A | 100 m cells, about 970 cells in our box | published resolution | No, raster | EC reuse, source acknowledged | Yes, but only as a neighbourhood check |
| 6 | WSF 3D | 90 m cells | published resolution | No, raster | CC BY 4.0 (catalogue record) | Same as GHSL |
| 7 | Wikidata | 2 items with floors, 0 with height in the box | measured 2026-12-12 | Floors on 2 towers | CC0 | Yes, only as a spot check |
| 8 | Overture Maps buildings | about 10 % or less | inferred | Where OSM has a tag | ODbL | Yes, but no gain over OSM |
| 9 | Microsoft GlobalMLBuildingFootprints | 0 % | inferred from the changelog | Not in Thailand | CDLA Permissive 2.0 | Yes, but no heights |
| 10 | EUBUCCO | not covered | confirmed | Europe only | n/a | n/a |

## 1. 3D-GloBFP (Sun Yat-sen University, Che et al.)

1. **What it provides.** Per-building height in metres as a shapefile attribute, one height per footprint, reference year 2020. Method: XGBoost regression on Sentinel-1 radar (10 m), Sentinel-2 optical (10 m), SRTM and ALOS terrain (30 m) plus population and night-lights, with 33 subregion models. **[C]** https://essd.copernicus.org/articles/16/5357/2024/essd-16-5357-2024.html .
   - Stated accuracy: R2 0.66 to 0.96 and RMSE 1.9 to 14.6 m across the 33 subregions. **[C]** https://zenodo.org/records/15487006 . The Southeast Asia value is not stated in the text I could read, and Bangkok and Thailand are not mentioned. **[C]** absence in the page text I read, **[U]** whether the figure sits in a table I did not reach.
   - Stated weaknesses: "our estimated heights tend to underestimate building heights, especially for high-rise buildings" (US comparison), and high-rises of 20 m or more have larger uncertainty. **[C]** same ESSD page. The GBA authors report the opposite sign in two cities (3D-GloBFP overestimates in Medellin and Bordeaux). **[C]** https://arxiv.org/html/2506.04106v1
2. **Coverage for our box.**
   - Published, global: 1.7 B buildings, all 1.7 B with a height. **[C]** Table 1 in https://arxiv.org/html/2506.04106v1 . The product ships its own footprints, so "share with a height" is about 100 % by construction, but it is a share of its footprints, not of OSM's. A join to OSM or Overture outlines would be needed. **[I]**
   - Gaps: "tiled spatial gaps within some countries" because of limited Microsoft footprint coverage at the time. **[C]** ESSD page above. Microsoft footprints do cover Thailand (site-data.md section 3), so Bangkok is probably filled. **[I]**
   - A tile for our box exists: `2089_100.0_12.5_101.25_13.75_TH.zip`. **[C]** https://api.figshare.com/v2/articles/28904453 . I did not open it, so the number of Bangkok buildings in it is **[U]**.
   - Which footprint source feeds the Thai tiles is **[U]**. Zenodo v4 says footprints come from Microsoft, OpenStreetMap, the Google-Microsoft set combined by VIDA, and EUBUCCO. **[C]** https://zenodo.org/records/15487006
3. **Licence.** CC BY 4.0 on the Zenodo record, version v4. **[C]** https://zenodo.org/records/15487006 . License text: https://creativecommons.org/licenses/by/4.0/ . The Figshare article metadata shows no licence (name and URL null). **[C]** https://api.figshare.com/v2/articles/28904453 . Cite the Zenodo record. Attribution-only licence allows a public web tool. **[I]** Risk: if the Thai tile was built on OSM outlines, ODbL share-alike may apply to the tile despite the CC BY label. **[I]**
4. **Access.** Zipped shapefiles per grid cell, hosted on Figshare in 10 articles (grid IDs 0 to 2554), listed from `data_links.txt` on the Zenodo record. **[C]** https://zenodo.org/records/15487006/files/data_links.txt . The article holding grid IDs 2000 to 2299 totals 23,561,231,569 bytes and 300 files. **[C]** https://api.figshare.com/v2/articles/28904453
   - Our cell: `2089_100.0_12.5_101.25_13.75_TH.zip`, 142,793,206 bytes (142.8 MB). Cell spans 100.0 to 101.25 E and 12.5 to 13.75 N, which contains the whole box (13.722 to 13.750 N). **[C]** file name and size, **[I]** containment arithmetic.
   - The cell to the north, `2087_100.0_13.75_101.25_15.0_TH.zip`, is 211,111,525 bytes (211.1 MB) and is needed only if the 300 m margin crosses 13.75 N. **[C]** size, **[I]** need. Both together: 353.9 MB zipped.
   - No account or key was needed to read the file listing. Download itself not tested. **[U]**
5. **Date.** Height reference year 2020; footprints from imagery of 2014 to 2021; Zenodo v4 last modified 22 May 2025; the Figshare article for our cell was published 2025-11-01. **[C]** https://zenodo.org/records/15487006 and https://api.figshare.com/v2/articles/28904453 , footprint years from Table 1 of https://arxiv.org/html/2506.04106v1

## 2. GlobalBuildingAtlas (GBA), Technical University of Munich

1. **What it provides.** Three parts: `GBA.Height` (3 m x 3 m height raster from PlanetScope imagery), `GBA.Polygon` (2.75 B building polygons fused from OSM, Microsoft, Google Open Buildings, CLSM and the authors' own), and `GBA.LoD1` (polygon plus one height each, 2.68 B buildings). **[C]** https://essd.copernicus.org/articles/17/6647/2025/essd-17-6647-2025.html and https://huggingface.co/datasets/zhu-xlab/GBA.LoD1
   - Stated accuracy (GBA.LoD1 height RMSE): global 5.5 m, Oceania 1.5 m, Europe 4.1 m, North America 5.3 m, **Asia 5.9 m**, South America 8.9 m. **[C]** ESSD page above.
   - Stated weaknesses: "tends to underestimate building heights in some South American and Asian cities"; training used LiDAR from developed countries; validation was 28 cities on five continents; the paper text I read does not mention Thailand or Bangkok. **[C]** same page, and https://arxiv.org/html/2506.04106v1
2. **Coverage for our box.** Published, global: 97.7 % of buildings have a height estimate ("height completeness of more than 97 %"). **[C]** https://essd.copernicus.org/articles/17/6647/2025/essd-17-6647-2025.html . No Bangkok or Thailand figure is published. **[U]** The README warns "some areas may be absent or may not have height attributes" and points to a web viewer. **[C]** https://github.com/zhu-xlab/GlobalBuildingAtlas . This is not a measurement of our block.
   - Third-party hint, not a GBA figure: a Thai research repo splits Microsoft footprints by province and lists 1,101,690 footprints for Bangkok Metropolis (548.3 MB GeoPackage). It credits GBA for heights, but its README does not list the fields, so whether the file carries a height is **[U]**. **[C]** https://raw.githubusercontent.com/phisan-chula/Thai_Bldg_Model/main/README.md
3. **Licence.** Split: `GBA.Height` and `GBA.LoD1`/`GBA.Polygon` extras are CC BY-NC 4.0; `GBA.ODbLPolygon` (OSM and Microsoft outlines, no heights) is ODbL 1.0; code is MIT with Commons Clause. **[C]** https://github.com/zhu-xlab/GlobalBuildingAtlas and https://huggingface.co/datasets/zhu-xlab/GBA.ODbLPolygon . Terms of use: "NonCommercial: You may not use the material for commercial purposes", credit and licence link required, ODbL share-alike on adapted databases. **[C]** https://tubvsig-so2sat-vm1.srv.mwn.de/terms_of_use.html . CC BY-NC 4.0 text: https://creativecommons.org/licenses/by-nc/4.0/
   - Public web tool: allowed only if the tool is non-commercial. Whether a free demo built by a company counts is a legal call I did not make. **[I]** The README says it gives no legal advice. **[C]**
4. **Access.** Tiles of 5 deg x 5 deg; polygons and LoD1 as GeoJSON, heights as GeoTIFF. **[C]** https://source.coop/tge-labs/globalbuildingatlas-lod1 (citation abstract). By the file-name rule, our tile is lon 100 to 105 E, lat 10 to 15 N. **[I]**
   - `GBA.ODbLPolygon`: 922 GeoJSON files, about 430 GB total, so about 466 MB per tile on average (our tile is probably larger; dense Bangkok). **[C]** total from https://mapryx.geoforger.com/tools/building-footprint-downloader (search result text, page not opened), **[I]** average.
   - Source Cooperative Parquet mirror: 210 GB compressed (1.1 TB original), 922 files, "H3 and other spatial indices included"; the page states no licence, so do not read the mirror as permissive. **[C]** https://source.coop/tge-labs/globalbuildingatlas-lod1 . Range-reading only our box from it is plausible but untested. **[U]**
   - Heights on mediaTUM (https://mediatum.ub.tum.de/1782307): my fetchers got an anti-bot page, so file sizes and terms there are **[U]**. The authors ask users not to pull data from their WFS viewer. **[C]** GitHub README above.
   - Account or key: not stated. **[U]**
5. **Date.** PlanetScope imagery from 2019, with 2018 where 2019 was cloudy. **[C]** https://essd.copernicus.org/articles/17/6647/2025/essd-17-6647-2025.html . Source footprints: Google Open Buildings (2023), OSM (2025), Microsoft (2024). **[C]** https://source.coop/tge-labs/globalbuildingatlas-lod1 . Paper in ESSD volume 17, issue 12 (1 Dec 2025). **[C]**

## 3. Google Open Buildings 2.5D Temporal

Re-read https://sites.research.google/gr/open-buildings/temporal/ today; details in `site-data.md` section 2 are not repeated except where they change the ranking.

1. **What it provides.** Rasters, not polygons: building presence, fractional count and `building_height` (m above ground), 0.5 m pixels with about 4 m effective resolution. **[C]** Height error: mean absolute error 1.5 m, "only evaluated in North America, Europe and Japan"; "potential large errors for tall buildings"; heights capped at 100 m. **[C]**
2. **Coverage for our box.** Thailand (THA) is on the country list. **[C]** A raster has a value in every pixel it flags as building, so a per-footprint height needs averaging pixels under each outline; the share of footprints that get a value is not published for Bangkok. **[U]** Bangkok has 211 completed skyscrapers over 150 m as of November 2026, so the 100 m cap matters. **[C]** https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Bangkok . GBA's own comparison table describes the product as 4 m, "Global South", yearly 2016 to 2023. **[C]** https://arxiv.org/html/2506.04106v1
3. **Licence.** "CC BY-4.0", or ODbL 1.0, user's choice. **[C]** https://sites.research.google/gr/open-buildings/temporal/ . Attribution-only, so a public web tool is fine. **[I]**
4. **Access.** Earth Engine ImageCollection, or the public bucket `open-buildings-temporal-data/v1`. **[C]** same page. Tile size, per-tile file size and CORS: **[U]** (also open in site-data.md).
5. **Date.** Annual 2016 to 2023. **[C]**

## 4. GISTDA GeoTwin 3D (Thai government)

1. **What it provides.** A Thailand-wide "LOD1 building model" as 3D Tiles (`tileset.json`), plus a "Thailand building footprint" features API and a Khon Kaen LOD2 set. Height field, method and accuracy are not stated on the pages. **[C]** https://opendata.gistda.or.th/en/dataset/gistda-3d-tiles and https://opendata.gistda.or.th/dataset/2d991c99-8504-4e55-8351-aaf1159c7a58/resource/f0b0d3d8-c870-4c33-978c-c1551433aed1 . That LOD1 carries heights is implied by the term, not shown. **[I]**
2. **Coverage for our box.** "ทั้งประเทศไทย" (all of Thailand) for LOD1. **[C]** Share of buildings with a height in Bangkok: **[U]**.
3. **Licence.** Every resource says "License not specified". **[C]** same pages. Without a stated licence, do not freeze a copy into a public repo. **[I]**
4. **Access.** API key required, free registration at api-gateway.gistda.or.th; service page https://3d.gistda.or.th/services (I could not read its body). **[C]** key requirement, **[U]** terms, rate limits and CORS. Contact on the dataset page: info@gistda.or.th. **[C]**
5. **Date.** Created in the portal 1 September 2569 BE (2026 CE), updated 8 September 2569 BE; no data date given. **[C]**

## 5. GHSL GHS-BUILT-H R2023A (European Commission JRC)

1. **What it provides.** A raster of average net building height (ANBH) and gross building height (AGBH) per 100 m cell, from ALOS and SRTM 30 m elevation plus a Sentinel-2 composite. **[C]** https://developers.google.com/earth-engine/datasets/catalog/JRC_GHSL_P2023A_GHS_BUILT_H . Error: MAE 1.97 m and RMSE 3.55 m for ANBH at 100 m, tested against Copernicus Urban Atlas Building Height 2012 in 38 European functional urban areas. **[C]** https://publications.jrc.ec.europa.eu/repository/bitstream/JRC133256/JRC133256_01.pdf . Europe-only test, so not a Bangkok figure.
2. **Coverage for our box.** Global raster; our box is about 31 x 31 = 970 cells **[I]**. It says nothing about single buildings: "not a measurement of individual buildings". **[C]** Earth Engine page above.
3. **Licence.** "Reuse is authorised, provided the source is acknowledged." **[C]** same Earth Engine page. Use fine with attribution. **[I]**
4. **Access.** GeoTIFF tiles of 100 x 100 km in World Mollweide (ESRI:54009), Float32. **[C]** JRC PDF above. Size for one tile **[U]**. No key stated.
5. **Date.** 2018. **[C]**

## 6. WSF 3D (DLR)

1. **What it provides.** 90 m grid of average building height, volume, area and fraction, from Sentinel-1/2 plus TanDEM-X, with Emporis skyscraper heights folded in. Validated on 3D building models from 19 regions (about 86,000 km2). **[C]** https://geoservice.dlr.de/web/maps/eoc:wsf3d
2. **Coverage for our box.** Global raster, not per building. **[C]**
3. **Licence.** CC BY 4.0 per a German geodata catalogue record that appeared in search results; my fetch of that record failed, so **[U]** until read. The sibling WSF 3D material-stock product is shown as CC BY 4.0 at https://geoservice.dlr.de/data-assets/h80jhtr41x48.html **[C]** (search result text).
4. **Access.** LZW GeoTIFF tiles of 1 x 1 degree, 2.8 arcsec. **[C]** https://geoservice.dlr.de/web/maps/eoc:wsf3d
5. **Date.** 2011 or 2012 to 2019 depending on the source (GBA lists 2011 to 2019; DLR lists 2012 to 2019). **[C]** https://arxiv.org/html/2506.04106v1 and https://geoservice.dlr.de/data-assets/h80jhtr41x48.html (the latter is the material-stock page).

## 7. Overture Maps buildings

Footprint and licence detail is in `site-data.md` section 1. New evidence for the height question:

1. **What it provides.** Per-building `height` and `num_floors`, both optional. Heights merge between matched footprints when IoU is above 0.5. **[C]** https://docs.overturemaps.org/guides/buildings
2. **Coverage for our box.** Global, release `2026-11-18.0` (site-data.md): 204,366,920 of 2,533,842,612 buildings carry a height (8.1 %). By geometry source: OSM 117,776,403 of 706,818,187 (16.7 %), Microsoft 80,719,707 of 689,237,083 (11.7 %), Google 96,506 of 898,130,959 (0.01 %), East Asia set 0. **[C]** counts from https://wherobots.com/discover/building-footprint (article dated 4 Oct 2026, release not named), percentages are my arithmetic. In Salem, Oregon, 78.2 % have a height and almost all of it is Microsoft's estimate attached to OSM outlines. **[C]** same page.
   - Thailand: Microsoft's height changelog names no Thai addition (section 8), so no Microsoft heights flow into Bangkok outlines. **[C]** changelog, **[I]** conclusion. Heights left are OSM's. So the Overture share in our box is at most about OSM's 10 %, and lower if Overture adds untagged footprints. **[I]** Not measured. **[U]**
3. **Licence.** ODbL; attribution "© OpenStreetMap contributors, Overture Maps Foundation". **[C]** site-data.md section 1 (https://docs.overturemaps.org/attribution).
4. **Access.** CLI or DuckDB bbox extract from cloud GeoParquet; no account. **[C]** site-data.md section 1. A small keyed API exists (https://www.overturemapsapi.com/docs/api-endpoints/buildings) but its demo key works only near New York, London, Paris and Bondi Beach, so it cannot test Bangkok without signing up. **[C]**
5. **Date.** Release 2026-11-18.0. **[C]** site-data.md.

## 8. Microsoft GlobalMLBuildingFootprints

1. **What it provides.** Footprints, plus a mean height per polygon where measured. **[C]** https://raw.githubusercontent.com/microsoft/GlobalMLBuildingFootprints/main/README.md
2. **Coverage for our box.** The changelog names these countries for height additions: Germany, Switzerland, France, United States, Norway, Italy, Belgium, Netherlands, Turkey, Greece, Sudan, Ethiopia, Saudi Arabia, Argentina, Iran, United Kingdom, South Africa, Brazil, India, Nepal, Egypt, Algeria, Mexico, Kenya, Peru, Nigeria, Burkina Faso. Thailand is not among them. **[C]** same README. GBA lists Microsoft height coverage as North America, Europe and Oceania, 0.28 B of 1.4 B buildings with a height. **[C]** https://arxiv.org/html/2506.04106v1 . Share in our box: 0 % **[I]**.
3. **Licence.** CDLA Permissive 2.0 (Overture says ODbL; unresolved, see site-data.md). **[C]**
4. **Access.** Per-country, per-quadkey `.csv.gz`, no bbox query. **[C]** site-data.md section 3.
5. **Date.** Latest release 2026-11-12. **[C]**

## 9. Wikidata, measured

I ran a SPARQL box query on 2026-12-12 for any item with coordinates inside the box and either a height (P2048) or a floor count (P1101). Result: 2 items, both floors only, no heights: GMM Grammy Place, 43 floors; Terminal 21, 32 floors. **[C]** https://query.wikidata.org/sparql (query run through a fetch tool; the endpoint was reachable, the result was 2 rows). Licence CC0 for structured data. **[C]** https://www.wikidata.org/wiki/Wikidata:Licensing . Wikidata is too sparse to add coverage, but those two towers are free reference points for checking modelled heights. **[I]**

## 10. Other sources checked

| Source | Finding |
|---|---|
| EUBUCCO | Covers 30 countries (EU-27, UK, Norway, Switzerland). Not Thailand. **[C]** https://eubucco.com/ |
| TEMPO (Microsoft research, Nov 2025) | Global height and density at 100 m, Q4 2023 snapshot, trained on Google 2.5D labels; no licence stated in the paper. Adds nothing over Google 2.5D. **[C]** https://arxiv.org/html/2511.12104v1 |
| GBH 2020 | 150 m raster, 2019 to 2021 inputs. Listed only in GBA's comparison table. **[C]** https://arxiv.org/html/2506.04106v1 |
| BMA building data | The BMA city-planning page lists "building data in Bangkok and the comprehensive plan (Dashboard)", but my fetcher got HTTP 403, so contents, fields and licence are **[U]**. https://webportal.bangkok.go.th/cpud/page/sub/27872 . A 2017 study says BMA keeps GIS layers but "the details of building attributes ... are not maintained". **[C]** https://www.sciencedirect.com/science/article/pii/S2212420917302194 |
| HOT Thailand buildings (HDX) | OSM export, ODbL, so the same tags and the same 10 %. **[C]** https://data.humdata.org/dataset/hotosm_tha_buildings |

## What this means for the build (findings only)

- The honest options are two: show OSM tags only (10 %) and label the rest unknown, or add one modelled layer and label it as an estimate with a stated error band.
- If a modelled layer is added, 3D-GloBFP is the one whose licence fits a public tool without further questions. **[I]**
- Before trusting either modelled layer, compare it with the two Wikidata towers (Terminal 21, 32 floors; GMM Grammy Place, 43 floors) and with any OSM-tagged high-rise in the box. Both papers warn about tall buildings. **[I]**
- Do not use any value from a source whose licence field reads "not specified" (GISTDA) in a committed file.

## Open questions

- Measured share of buildings with a height in our box for Overture, 3D-GloBFP and GBA: needs a bbox extract and a count (no shell in this run).
- Which footprint source the Thai 3D-GloBFP tiles use (Microsoft, OSM or the VIDA set), because that decides whether ODbL share-alike reaches the tile.
- 3D-GloBFP error for the Southeast Asia subregion: not in the text I read.
- GBA.Height file size and exact download terms on mediaTUM (bot protection blocked me), and whether the Source Cooperative Parquet mirror supports range reads of one box.
- Whether GBA's CC BY-NC term would be accepted for the intended use: a legal decision, not settled here.
- Whether GISTDA's Thailand-wide LOD1 carries heights, how they were made, and its terms; needs a free API key and a reply from GISTDA.
- BMA "building data dashboard": content, fields, licence (HTTP 403 from my tools).
- WSF 3D licence on the building-height record itself (fetch failed; CC BY 4.0 seen only in a search result).
- Google 2.5D: tile size, file size and CORS on the GCS bucket (carried over from site-data.md).
- Microsoft vs Overture licence wording for Microsoft-derived outlines (carried over from site-data.md).
