# Plan in force and zone pick

Checked 2026-12-12.

## 1. Which plan is law today

**The Bangkok Comprehensive Plan B.E. 2556 (2013). The 4th revision is still a draft.**

| Claim | Evidence | Status |
|---|---|---|
| The 2013 plan took effect 16 May 2013 | Royal Gazette vol. 130 part 41 ก, page headers of `sources/pdf/bkk-comprehensive-plan-2556.pdf` | Confirmed (primary) |
| Its own text says "in force for five years" | Plan ข้อ 1 | Confirmed (primary) |
| The five-year limit was removed in 2015, and plans then in force carry on | City Planning Act (No. 4) B.E. 2558, s. 10 (new s. 26) and s. 14. Read at https://hydrolaw.thaiwater.net (full text of the amending Act) and https://lawplayer.com/th/article/pythainlp_5485f538058f44e1/p1-0017 (s. 14) | Confirmed on secondary hosts, not the gazette |
| The 2019 Act keeps existing plans until a new one covers the same area | City Planning Act B.E. 2562, s. 111. Quoted at https://www.yotathai.com/yotanews/town-planning-act62 | Confirmed on a secondary host |
| A court has applied exactly this to the Bangkok 2013 plan | Supreme Administrative Court ruling reported by Isranews: the 2013 regulation "สามารถมีผลใช้บังคับต่อไปได้" until a new plan replaces it. https://www.isranews.org/article/isranews-news/146438-Supreme-Administrative-Court-Affirms-BMA-order-to-halt-rear-kitchen-extension-news.html | Confirmed (news report of the ruling) |
| The 4th revision: 90-day public display ran 10 Aug to 9 Nov 2026, about 5,000 petitions, now at "stage 11 of an 18-stage approval process", expected "towards the end of 2027" | The Nation, 10 Nov 2026, citing Thansettakij. https://www.nationthailand.com/business/property/40073336 | Confirmed (news). Bangkok's own pages were not reachable from here |

What this means for the tool: every zone number cites the 2013 plan, the screen says which plan it shows, and zone data is a table so the 2027 plan is a data swap.

Not confirmed: the gazette copies of the 2015 and 2019 Acts (one government-hosted PDF failed to load).

## 2. Zone pick: ย.10

High-density residential, "inner city next to the central business district and served by mass transit" (Plan ข้อ 17).

Scored on the three intake criteria (A1), all numbers read in the gazette text:

| Zone | FAR | OSR | Condo allowed | Does FAR bind? | Does the zone's open space rule bind for a condo? |
|---|---|---|---|---|---|
| ย.7 | 5 | 6 % | Over 10,000 m² only on a 30 m road or within 500 m of a station | Yes | No: 6 % × 5 = 30 %, equal to the building-law 30 % |
| ย.8 | 6 | 5 % | Yes, any size | Yes | No: 5 % × 6 = 30 %, equal |
| ย.9 | 7 | 4.5 % | Yes, any size | Yes | Barely: 31.5 % vs 30 % |
| **ย.10** | **8** | **4 %** | **Yes, any size** | **Yes** | **Yes: 32 % vs 30 %. Each rule governs in its own range** |
| พ.5 | 10 | 3 % | Yes, any size | Tied with the national cap of 10 (MR 33 ข้อ 5), so the zone number never shows on its own | No: 3 % × 10 = 30 %, equal |

Why ย.10:

1. **Condos are allowed at any size**, so the building type in the brief runs without a special case (Plan ข้อ 17 para 2 lists no residential use).
2. **Every rule binds somewhere.** FAR 8 sits below the national cap of 10. The zone open space ratio overtakes the 30 % rule above 7.5 × plot area. Height comes from the road: the zone has no height cap, so the 2 : 1 sky plane and the 10 m road threshold decide it, and most ย.10 plots sit on narrow sois.
3. **The second building type changes the rules.** An office over 10,000 m² needs a 12 m road or a station within 500 m, needs 10 % open land instead of 30 %, and needs 1 parking space per 60 m².
4. **It is where condos get built.** In a third-party extract of the 2013 map (see below), ย.10 covers Sukhumvit sois 31 to 49, Phrom Phong, Thong Lo and Ekkamai near the BTS, Ari, Sathorn (Suan Phlu), Nana and Phra Khanong: about 13 km².
5. **All of it is in one gazette clause** we have read (pp. 35 to 37).

Why not พ.5: it is Silicon Bricks' own demo zone (Ratchadamri, hotel over retail), so it would let us compare with their numbers. But its three headline rules tie with national rules, so "each rule visibly changes it" is weakest there. The envelope rules (6 m setback, 2 : 1 plane) are city-wide, so we can still check our engine against their published 72 m street height (2 × (30 + 6)) on a what-if plot.

## 3. Where ย.10 is, and what we do not have

- The official zone map lives on Bangkok servers that only answer from Thai IP addresses (two hosts timed out from here; the lead repo and our researcher found the same).
- To locate the zone I used `public/data/bkk-zoning-current.geojson` from github.com/Kanesuan/KNS.MAP: 498 polygons taken from the Bangkok City Planning ArcGIS service, zone code only, no sub-block ids, no licence on the repo. Point checks: Sukhumvit 31, 39 and 49, Phrom Phong, Thong Lo BTS, Ekkamai soi 5, Ari, Suan Phlu and Nana soi 4 fall in ย.10; Asok, Ratchadamri, Silom and Langsuan in พ.5; Thong Lo soi 10 and Sukhumvit 26 in ย.9.
- Largest ย.10 block: about 285 ha centred near 13.7363 N, 100.5724 E (north of Sukhumvit Road, sois 31 to 49). Proposed demo area.
- **Open decision for the build:** how we get official ย.10 polygons. Options: (a) a one-off snapshot through a Thai VPN, (b) the third-party extract with credit, (c) trace one block from the official district map.

## 4. Site data, measured

- OpenStreetMap roads within 500 m of Thong Lo: 184 roads, 0 with a `width` tag, 15 with `lanes`. Road width must be a user input.
- OpenStreetMap building heights: the count failed on three Overpass servers today (rate limits). Not measured for our site. The lead repo measured 33 % near Ratchadamri; treat as a lead.
- Full source survey: `site-data.md`.
