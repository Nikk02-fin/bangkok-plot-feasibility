# Follow-up research: road widening, FAR bonus, parking in FAR, developer numbers

Checked 2026-12-12. Research only: no code, no other file edited, nothing committed.

**How this was done.** The primary texts in `sources/pdf/` were re-read (plan, MR 33, MR 55, Bangkok ordinance, announcement ป.281/2535), plus the transport annex of the plan, which is only in the full 287-page gazette copy (`mr56-bma-full.pdf`, not in the repo). A separate copy of the annex appears to be at https://download.asa.or.th/03media/04law/cpa/mr56-bma-projectroads.pdf: its opening text matched in a search result, but it was not downloaded or compared.. Web: 17 searches, 8 pages read. No subagents were used, so this work added no line to `trace/buildtrace.jsonl`.

**Confidence**, as in `rules.md`. High = read in the primary text, one reading. Medium = read in the primary text but the reading is ours, or the source is an official statement reported by the press. Low = secondary source only.

**"Derived"** marks arithmetic of ours built on sourced rules. It is not a source.

## Answers in one screen

| # | Question | Answer | Confidence |
|---|---|---|---|
| 1 | Does planned widening shrink a ย.10 plot, how is the edge measured, old or new line? | The title area does not shrink. The buildable area does: the strip inside the planned right-of-way is closed to building, and for the two planned roads in ย.10-4 (both type ข, 16 m) the building line and distances count from the **new** line. The plan text does not say how the new line is set out. The planning office describes it as half the planned width each side of the road centre | High on the new line. Medium on the measuring. Unverified on plot area for FAR |
| 2 | What FAR bonus can a condo earn? | Three of the five measures are open to a condo: rainwater retention, a certified energy-saving building, below-market housing. Each alone can reach +20 %, and the total is capped at +20 %, so FAR 8 becomes 9.6 at most. In practice developers use retention | High on the text. Medium on practice |
| 3 | Does parking floor area count toward FAR? | Yes, when the parking is inside a building. No text separates "FAR floor area" from "total building area" for parking. The only parking exemption in the plan is for extra public parking under ข้อ 54. Outdoor surface parking is not building area at all | Medium to High. No ruling that says it in so many words was found |
| 4 | What does a developer look at first? | Land cost per sellable m². It is built from four numbers: plot area × FAR, how much of that the envelope lets you build, sellable ÷ gross, and land price. Sellable ÷ gross runs 50 to 60 % for high-rise and 60 to 70 % for low-rise | Medium (theses and press, not audited project data) |

---

## 1. Planned road widening in the 2013 plan

### 1.1 What the texts say

| Rule | Value | Source + clause | Confidence |
|---|---|---|---|
| Planned road types | ก 12 m, ข 16 m, ค 20 m, ง 30 m, จ 40 m, ฉ 50 m, ช 60 m | Plan ข้อ 44 (gazette p. 75) | High |
| How many | 136 roads: ก 19, ข 83, ค 3, ง 21, จ 7, ฉ 1, ช 2 | Transport annex, section headings. Total confirmed by Bangkok's planning office (Thai PBS Policy Watch, 2026) | High |
| Land inside a planned right-of-way | Transport and public benefit only: "ให้ใช้ประโยชน์เพื่อการคมนาคมขนส่งและสาธารณประโยชน์เท่านั้น". Applies to every type, ก to ช | Plan ข้อ 45 (p. 75) | High |
| Building line on types ก and ข that widen an existing road | The planned right-of-way line is treated as the road boundary: "ให้ถือแนวเขตทางของถนนโครงการตามถนนสาย ก และถนนสาย ข ที่เป็นถนนเดิมขยาย เป็นแนวเขตทางของถนนสาธารณะ สำหรับใช้ในการกำหนดแนวอาคารและระยะต่าง ๆ ตามกฎหมายว่าด้วยการควบคุมอาคาร" | Plan ข้อ 36 last paragraph (p. 73) | High |
| Land use tests on those same roads | A plot on a widened ก or ข road counts as "on a public road" of that class for the plan's own use conditions | Plan ข้อ 36 last paragraph, first sentence | High |
| Fire lane of a high-rise or extra-large building | Where a local ordinance or related law sets a road-widening line, the 6 m fire lane is counted from that line | MR 33 ข้อ 3 para 3 | High |
| Plot area for FAR | "พื้นที่ของแปลงที่ดินที่นำมาใช้ขออนุญาตก่อสร้างอาคาร" by title document, one or several adjoining. No clause deducts a planned-road strip | MR 33 ข้อ 1. The plan uses the same phrase in ข้อ 4 with no definition of its own | High on the text. See 1.5 |
| How the new line is set out | **Not stated.** The annex gives each road's name, end points and approximate lengths, nothing on which side the width is taken from. The words "centre line" appear nowhere in the plan or its annexes | Full-text search of the gazette | High (absence) |

### 1.2 The three questions

**Does it shrink a plot in ย.10?**

1. The land stays in the owner's title. The planning office has said twice that ก and ข roads are not aimed at expropriation: the 16 m line exists "เพื่อให้เกิดการถอยร่นของอาคารจากแนวถนน ... โดยไม่มีเป้าหมายเพื่อเวนคืนที่ดินและสิ่งปลูกสร้าง" (planning office director, 31 Jan 2024, speaking about the draft plan), and of road ข 41 itself: new buildings "ต้องมีระยะถอยร่นของอาคาร (set back) เพื่อให้เกิดเป็นแนวถนนได้ในอนาคต" (2024). Confidence: Medium.
2. The buildable area shrinks twice: the strip is closed to building (ข้อ 45), and the setback then starts at the new line (ข้อ 36). Confidence: High.
3. Floor area allowance: on the text, unchanged, because the strip is still part of the plot in the permit application. No ruling was found either way. Confidence: unverified, see 1.5.

**How is the new edge measured?**

The gazette does not say. The only official description found is the planning office director on the draft plan's 16 m roads: new buildings "จะต้องมีระยะถอยร่นจากกึ่งกลางถนน 8 เมตร", that is, half the planned width from the centre of the existing road. Working rule: new line = existing centre line + half the planned width, each side. Strip depth on a plot = (planned width − existing width) ÷ 2. Confidence: Medium. The statement is about the draft plan, not the 2013 plan, and a real project would have the line confirmed by Bangkok.

**Does the setback count from the old or the new line?**

New line, for types ก and ข that widen an existing road. That covers every planned road in the demo block. For types ค to ช and for new-build roads the plan has no matching sentence: ข้อ 45 still keeps buildings out of the strip, but whether the setback is added beyond the new line is not stated. Not needed for ย.10-4.

Derived building lines, measured from the centre of the existing road:

| Case | Ordinary building (BMA ข้อ 50) | High-rise or extra-large (MR 33 ข้อ 4) |
|---|---|---|
| No planned road, existing W under 10 m | 6 m | Not allowed |
| No planned road, existing W = 10 m | 5 + 1 = 6 m | 5 + 6 = 11 m |
| Planned road ก (12 m) | 6 + 1.2 = 7.2 m | 6 + 6 = 12 m |
| Planned road ข (16 m) | 8 + 1.6 = 9.6 m | 8 + 6 = 14 m |

High-rise on a planned road is still subject to 1.4 below.

### 1.3 Planned roads in the demo block ย.10-4

| Road | Existing street | Planned width | Where | Source |
|---|---|---|---|---|
| ข 38 | Soi Sukhumvit 39 (Phrom Phong), about 2,000 m from Khlong Saen Saep to Sukhumvit Road | 16 m | Runs north to south through the block | Transport annex p. 12 |
| ข 41 | Soi Sukhumvit 49/11 (590 m), Soi 49 (260 m), Soi 49/4 (600 m) to Soi 55 | 16 m | The block's east edge | Transport annex p. 12; block boundary in `zone-pick.md` §3 |

No type ก road and no road of type ค or wider is listed inside the block. Sukhumvit sois 31, 33, 35 and 41 to 47 do not appear in the annex.

Status in the 4th revision draft: the draft renumbered ข 41 as ข 25 and extended it. The draft approved on 9 April 2026 cancels five planned roads in Watthana district, ข 25 among them (Prachachat). So the Soi 49 widening is in force today and, on that April draft, lapses when the new plan takes effect (expected October 2027). The draft has since been through its 90-day display and can still change. Soi 39 is not on the reported list of cancellations: its status in the draft is unknown.

### 1.4 What the planned width does not give you

The planned width cannot be used to pass the road-width test for a high-rise. Planning office director, 17 Jan 2024, on a planned 12 m road: a large residential building "จะไม่สามารถดำเนินการได้ เนื่องจากถนนโครงการยังไม่ถูกก่อสร้าง จึงไม่สามารถใช้สิทธิเขตทางขนาด 12 เมตร เพื่อขออนุญาตก่อสร้างอาคารได้". And on 31 Jan 2024: permits are judged on "เขตทางที่ปรากฏอยู่จริง มิใช่เขตทางที่กำหนดตามผังเมืองรวม". So W for MR 33 ข้อ 2 (10 m, 18 m) is the existing right-of-way. Confidence: Medium (official statements about the draft plan, reported by the press).

### 1.5 Illustration and what is unsure

Derived, on the worked-example plot (40 × 60 m, 2,400 m², condo, high-rise), fronting a type ข road. **Existing width of 10 m is an assumption**: we have no right-of-way data for Soi 39 or Soi 49 (U4).

| | No planned road, W = 10 m | Planned road ข, existing 10 m |
|---|---|---|
| Strip inside the planned line | 0 | 3 m deep, 120 m² (5 % of the plot) |
| Building line from the title boundary | 6 m | 3 + 6 = 9 m |
| Footprint inside 6 m setbacks | 28 × 48 = 1,344 m² | 28 × 45 = 1,260 m² (down 6 %) |
| FAR allowance, strip counted | 19,200 m² | 19,200 m² |
| FAR allowance, if the strip were deducted | n/a | 8 × 2,280 = 18,240 m² (down 5 %) |
| Sky plane at the building line | 2 × (6 + 10) = 32 m | 2 × (6 + 16) = 44 m if measured to the far planned line; 2 × (9 + 10) = 38 m if measured to the far existing line |

Unsure, not guessed:

1. **Plot area for FAR and open space.** The text supports counting the strip. No Bangkok or ministry ruling was found in two targeted searches. The tool should show both rows above.
2. **Sky plane.** ข้อ 36 says the planned line is the road boundary for "ระยะต่าง ๆ" under building law. Whether Bangkok measures BMA ข้อ 49 to the far planned line or the far existing line is not stated anywhere we read.
3. **Tension between the 2013 text and the 2024 statements.** ข้อ 36 makes the planned line count for building line and distances. The director's "judged on the existing right-of-way" is about the draft plan and about eligibility by road width. We read them as covering different things. That reading is ours.
4. **Symmetric widening.** Half each side of the centre line is the planning office's description, not a gazetted rule. A road widened to one side only would move the line by the full difference.

---

## 2. FAR bonus (Plan ข้อ 50 to 57, gazette pp. 76 to 79)

### 2.1 The five measures

| Measure | Clause | Who can use it | What it gives | Open to a condo in ย.10-4? |
|---|---|---|---|---|
| Below-market housing, or housing for the site's original residents | ข้อ 52 | Residential use | Up to +20 %. Bonus floor area ≤ 4 × the floor area of that housing. Below-market means at least 20 % under the project's average price per m². Low income means at least 20 % under Bangkok's average household income. Housing for original residents must be within 5 km of their old community | Yes |
| Public open space or park on the plot | ข้อ 53 | **Public buildings only** (อาคารสาธารณะ), in ย.8 to ย.10 and พ.2 to พ.5 | Up to +20 %. Bonus ≤ 5 × the space given. The space may not be the open space building law already requires | No, on the text |
| Extra public parking | ข้อ 54 | Public buildings within 500 m of eight named stations (Thailand Cultural Centre, On Nut, Lat Krabang, Hua Mak, Bang Bamru, Taling Chan, Udom Suk, Bearing) | Up to +20 %. Bonus ≤ 30 m² per extra space. The extra parking is exempt from FAR and OSR | No: wrong building type and none of the eight stations serves the block |
| Rainwater retention on the plot | ข้อ 55 | Any building | 1 m³ per 50 m² of plot gives up to +5 %. More gives "ตามสัดส่วน", capped at +20 % | Yes |
| Certified energy-saving building | ข้อ 56 | Any building. Certified by the Thai Green Building Institute or another body the Town Planning Board accepts | Level 1: +5 %. Level 2: +10 %. Level 3: +15 %. Level 4: +20 % | Yes |
| **Cap on the total** | ข้อ 57 | | All measures together: **not more than +20 %** | |

All rows: High confidence on the text. Why a condo is not a public building: BMA ข้อ 5 (109) and MR 55 ข้อ 1 define it as a building for public gatherings (theatre, hotel, hospital, school, market, department store, car park building and so on), and define อาคารอยู่อาศัยรวม separately. Confidence: Medium, since the list ends "เป็นต้น" and a condo over a retail podium could argue for the podium.

### 2.2 What it is worth

| Item | Value | Basis |
|---|---|---|
| Top FAR in ย.10 | 8 × 1.2 = 9.6 | ข้อ 17, ข้อ 57 |
| National cap | 10, never reached | MR 33 ข้อ 5 |
| Retention needed for +5 % | 1 m³ per 50 m² of plot | ข้อ 55 |
| Retention needed for +20 % | 4 m³ per 50 m² of plot, reading "ตามสัดส่วน" as a straight line | Derived. A Thammasat thesis prices exactly this: 640 m³ on a 5 rai (8,000 m²) plot for +20 % |
| Cost of retention | About 8,000 baht per m³ | Same thesis, from a contractor's quote. One source: Low |
| Energy levels | Level 1 Certified, 2 Silver, 3 Gold, 4 Platinum, under the institute's TREES scheme. Design-stage certificate: TREES-PRE NC | Bangkok planning office guide (2013) as quoted in a Thammasat thesis; the institute's TREES-PRE NC manual. Medium |
| What retention can be | A pond, a tank, or "พื้นที่ส่วนหนึ่งส่วนใดของอาคารหรือพื้นที่อื่นใด" used to hold rainwater | Plan ข้อ 4 (definition of พื้นที่รับน้ำ). High |

Derived, on the 2,400 m² worked-example plot:

| | Base | +5 % | +20 % |
|---|---|---|---|
| Floor area allowance | 19,200 m² | 20,160 m² | 23,040 m² |
| Retention volume | 0 | 48 m³ | 192 m³ |
| Retention cost at 8,000 baht per m³ | 0 | 0.38 million baht | 1.54 million baht |
| Open space under OSR (4 % of floor area) | 768 m² (32 % of plot) | 806 m² (33.6 %) | 922 m² (38.4 %) |

Knock-on effects, derived:

1. The bonus floor area raises the OSR open space with it. Only ข้อ 54 parking is exempt from OSR.
2. It raises parking: +3,840 m² is +32 spaces under the 1 per 120 m² rule.
3. It can cross the 30,000 m² line (road of 18 m needed, MR 33 ข้อ 2): at FAR 9.6 that happens from a plot of 3,125 m², against 3,750 m² at FAR 8.

### 2.3 What developers actually use

- A 2017 Thammasat thesis reports that only two measures had been applied for: retention (25 projects) and public open space (2 projects). All were in ย.5 to ย.10 and พ.1 to พ.5. Confidence: Low to Medium (one thesis; the count dates from 2014 to 2017 and its origin is not clear from the passage read).
- A journal paper on condo bonuses (publication year not confirmed) reaches the same view: retention is the most useful measure because the tank goes underground and costs no usable space or privacy. Confidence: Low (abstract only).

### 2.4 Unsure

1. "ตามสัดส่วน" in ข้อ 55: straight-line is the natural reading and the thesis uses it. Not confirmed in an official text.
2. Whether a retention tank's own floor area counts as building area. ป.281/2535 annex ง item 1.5 counts underground water tanks as building area. If that applies, a tank under the building eats a little of the bonus it earns.
3. How Bangkok treats a condo with a retail podium under ข้อ 53. The thesis found 2 projects using public open space and does not say what they were.
4. The level-to-TREES mapping is read from a secondary source quoting Bangkok's guide. The guide itself was not found.

---

## 3. Does parking floor area count toward FAR?

**Yes for parking inside a building. Confidence: Medium to High.** Five primary texts point the same way and none points the other. What is missing is one sentence that says it in terms for the 2013 plan.

| # | Evidence | Source + clause | Weight |
|---|---|---|---|
| 1 | FAR is "อัตราส่วนพื้นที่อาคารรวมทุกชั้นของอาคารทุกหลังต่อพื้นที่ดินที่ใช้เป็นที่ตั้งอาคาร". All floors, all buildings, no list of exclusions | Plan ข้อ 4 | Primary |
| 2 | The plan exempts one kind of parking only: "พื้นที่จอดรถยนต์ที่เพิ่มขึ้นให้ได้รับการยกเว้นไม่ต้องนำมาพิจารณาอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินและอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวม". An exemption for extra public parking only makes sense if ordinary parking counts | Plan ข้อ 54 para 2 | Primary, by inference |
| 3 | Floor area is the floor of each storey that people can enter or use, including balconies. Excluded: roof deck and stairs outside the roof. Parking is not excluded | MR 33 ข้อ 1 (the definition behind the national FAR 10 cap in ข้อ 5); BMA ข้อ 5 (62) | Primary |
| 4 | Total building area is "พื้นที่ทุกชั้นของอาคาร ตั้งแต่ชั้นใต้ดินถึงพื้นที่ชั้นดาดฟ้า ที่บุคคลอาจเข้าไปใช้สอยได้". Its breakdown starts with "พื้นที่ส่วนที่ใช้เฉพาะจอดรถยนต์ และทางวิ่งภายในอาคาร", and the breakdown "จะต้องเท่ากับ" the total. Basements are named | Bangkok announcement ป.281/2535 annex ง items 2.1, 2.2.1, 2.2.9 | Primary (permit guidance, 1992) |
| 5 | A mechanical car park has floor area too: "ให้คิดพื้นที่ใช้จอดรถได้ 1 คัน โดยคิดทุกคันรวมกัน และรวมถึงพื้นที่อื่น ๆ ที่บุคคลอาจใช้สอยได้" | BMA ข้อ 105 | Primary |
| 6 | The draft plan offers reduced parking near 11 central stations as an incentive, and the condo association's reaction was "หั่นที่จอดรถ-เพิ่มพื้นที่ขาย": less parking, more sellable area | Prachachat via the Real Estate Information Center | Secondary, consistent |
| 7 | Feasibility practice puts sellable area at 50 to 60 % of gross for high-rise, and one study splits gross area into sellable, common and in-building parking | Section 4 | Secondary, consistent |

What does not count as building area:

| Item | Treatment | Source |
|---|---|---|
| Outdoor parking lot and driveways | Listed apart from building area. Counts as open space | ป.281/2535 annex ง item 2.3; BMA ข้อ 5 (36) |
| Roof deck of a high-rise or extra-large building | Not in FAR floor area | MR 33 ข้อ 1. A ministry letter (มท 0710/598) is reported to say the roof deck is still building area for the permit: read in a secondary summary only, Low |
| Lift and duct shafts | Counted once, at the lowest floor | ป.281/2535 annex ง item 1.1 |

So "FAR area" and "total building area" differ by the roof deck, not by parking.

A real lever, derived from row 5: a mechanical car park is counted stall by stall plus the space people can use, so ramps and aisles drop out. A stall is 2.4 × 5.0 = 12 m² (BMA ข้อ 86). A 2023 study of automatic parking in Watthana condos gives under 17 m² per space for such systems. Against the 30 m² per space assumed so far, 160 spaces would fall from about 4,800 m² to about 1,900 to 2,700 m². Confidence: Medium on the clause, Low on the per-space figures.

Not found, so still open:

1. A Bangkok or ministry ruling stating that in-building parking counts toward the plan's FAR.
2. Any text exempting basement parking. Evidence row 4 names basements, so the working answer is that it counts.

---

## 4. The developer side

### 4.1 What gets looked at first

A Thammasat feasibility thesis for a high-rise condo runs a "front door analysis" in this order. The ranges come from that thesis and the others listed.

| Step | Number | Range found | Source | Confidence |
|---|---|---|---|---|
| 1 | Buildable floor area = plot × FAR, and whether the road allows a high-rise | Law (plan, high-rise permission, FAR, OSR) carries 20 % of the plot score, the largest weight in the part of the table we could read. Land price per sq wah carries 10 % | Thammasat 2023 (high-rise feasibility), plot scoring table | Medium |
| 2 | "Land efficiency": share of the FAR allowance the envelope lets you build | 92 % to 100 % | Same thesis, tables 4.2 and 5.9 | Low (one project) |
| 3 | Sellable ÷ gross floor area | See 4.2 | | |
| 4 | Land cost per sellable m² = land price ÷ (FAR × step 2 × step 3) | 10,300 to 11,000 baht in the thesis case (land 224,000 baht per sq wah, outer Bangkok) | Same thesis | Low (one project) |
| 5 | Total cost per sellable m², plus margin, against the market price | Construction 21,000 to 23,500 baht per m² gross for mid-market. Gross margin target 30 %, net about 15 % | Same thesis; Thammasat 2023 (plot selection) | Medium |

Benchmarks around those steps:

| Benchmark | Range | Source | Confidence |
|---|---|---|---|
| Gross margin, listed developers | 30 to 35 %, net 14 to 16 % (30 or so companies, first quarter 2013). 32 % in an undated securities-firm post | Prachachat via home.co.th; Liberator Securities | Medium for the first (dated), Low for the second |
| Land as a share of project value | Not more than 30 % as a rule of thumb. About 20 % typical, with construction about 45 % | Thammasat 2025 thesis; Liberator Securities | Low to Medium |
| Construction cost, central Bangkok luxury | 25,000 to 40,000 baht per m² mid-range, 60,000 and up for luxury high-rise | Dot Property guide | Low (portal guide, no method) |

### 4.2 Sellable ÷ gross floor area

| Building | Range | Source | Confidence |
|---|---|---|---|
| High-rise | 50 to 55 % | Feasibility explainer (post by a land broker, snippet only) | Low |
| High-rise, Asok, 642 units, 100 % parking | 53 % | Thammasat 2016 thesis | Medium (one project) |
| High-rise, mid-market, outer Bangkok | 58.85 to 60 % | Thammasat 2023 (high-rise feasibility) | Medium (one project) |
| High-rise, bonus floor area | 50 % (12,800 m² of bonus gives 6,400 m² to sell) | Thammasat 2023 (FAR bonus) | Low (assumption in a model) |
| Mid-rise | 54 to 57 % | Same explainer as row 1 | Low |
| Low-rise, sample of Bangkok projects | 65.8 to 69.0 % average by layout type. Single projects 63.5 %, 71.5 %, 73.5 % | Chulalongkorn thesis | Medium |
| Low-rise, sample of Bangkok projects | Sellable 65.8 to 66.8 %, common area 23.2 to 25.1 %, in-building parking 8.6 to 10.8 % of gross. FAR 2.70 to 3.13 | National civil engineering conference paper | Medium |

Working ranges: **high-rise 50 to 60 %, low-rise 60 to 70 %.** The gap is mostly parking: a high-rise stacks it inside the building, where it counts (section 3). A low-rise puts much of it on the ground, where it does not.

### 4.3 Unit sizes around Sukhumvit, Thong Lo and Ekkamai

Listing data read on 2026-12-12 from two brokers' project pages. Not a research-house series. Confidence: Low to Medium.

| Group | Size range (m²) | Units, storeys | Examples |
|---|---|---|---|
| High-rise, mainstream to upper | Smallest unit 24.75 to 36. Largest 45 to 91 | 493 to 933 units, 29 to 44 storeys | XT Ekkamai 24.75 to 90.7; Niche Pride 28.5 to 58; Reference Ekkamai 34.55 to 68.26; Culture Thonglor 35.96 to 45.31 |
| High-rise, luxury | Smallest unit 33.6 to 57. Largest 136 to 464 | 56 to 311 units, 30 to 45 storeys | Aestiq Thonglor 33.62 to 156.11; Hyde Heritage 40.03 to 135.96; The Strand 50.73 to 155.92; The Residences 38: 57 to 464 |
| Low-rise (7 or 8 storeys) | Smallest unit 27.8 to 45. Largest 59 to 152 | 47 to 156 units | Runesu Thonglor 5: 27.78 to 59.04; Chalermnit Art de Maison 36.5 to 98.2; Via 34: 45 to 152 |
| Ultra-luxury | 104 to 757 | 18 to 52 units | Nivati Thonglor 104.17 to 178.69; Scope Thonglor 407.5 to 756.5 |

By unit type, same listings plus two market explainers: studio 20 to 30 m², one-bedroom 26.5 to 57 m², two-bedroom 52 to 125 m², three-bedroom 146 m² and up (one data point).

Unit mix, for scale: in 2012 Knight Frank counted one-bedroom units at nearly 60 % of upper-market launches, two-bedroom 32 %, three-bedroom 4 % (Bangkok Post). Old, and the only mix figure found.

Worth noting for the tool: the market builds two products here, a 7 or 8 storey block under 23 m and a 30 to 45 storey tower. Those are the two cases the road-width rule creates.

### 4.4 Prices, to put the ranges to work

| Item | Range | Source | Confidence |
|---|---|---|---|
| Land, Sukhumvit at Ekkamai | 1.8 to 2.0 million baht per sq wah | Colliers asking prices (via the Real Estate Information Center); AREA survey 2026 (Matichon) | Medium |
| Land, Sukhumvit at Thong Lo | 2.6 million baht per sq wah asking, rising about 10 % a year | Colliers, same reports | Medium |
| Land, Sukhumvit at Asok | 2.55 to 3.0 million baht per sq wah | Colliers; AREA 2026 gives 2.9 | Medium |
| New condo prices, Thong Lo | 220,000 to 350,000 baht per m² and up. Median asking 194,915, middle half 144,444 to 281,818 | Broker guide citing Knight Frank and Cushman & Wakefield (Q1 2026) and PropertySights (Oct 2026) | Low to Medium |
| New condo prices, Ekkamai | 150,000 to 250,000 baht per m². Median asking about 173,000 | Same | Low to Medium |
| New condo prices, Phrom Phong | 180,000 to 300,000 baht per m² | Same | Low to Medium |

1 sq wah = 4 m².

Derived, for a ย.10 plot: sellable m² per m² of land = FAR × land efficiency × sellable share, from 8 × 0.92 × 0.50 = 3.7 up to 9.6 × 1.00 × 0.60 = 5.8. At land prices of 450,000 to 725,000 baht per m² (1.8 to 2.9 million per sq wah) that is a land cost of about 78,000 to 197,000 baht per sellable m². Against the 30 % rule of thumb, only the best case fits under a 300,000 baht per m² sale price. This is why efficiency, the bonus and parking counting are the three levers a client will press first. Caveat: the land prices are headline figures for the best plots, and we found no price data for plots inside the sois.

### 4.5 Unsure

1. Efficiency figures come from theses and one conference paper, not audited project accounts. No listed developer's own sellable ÷ gross figure was found.
2. No research-house average unit size for these districts was found. The size table is two brokers' listings.
3. The environmental impact trigger (80 units or 4,000 m², U6 in `rules.md`) is a number developers check early. Still not verified by us.
4. Market timing: Knight Frank reports no new launches in the central business district in the first quarter of 2026 and about 350,000 unsold units across the region. The price ranges are asking prices in a slow market.

---

## 5. What this would change in `rules.md` (not edited)

1. **U9 (planned widening):** can move from "not modelled" to a rule for the demo block. Plots on Soi 39 or on Soi 49/11, 49, 49/4 lose the strip and take setbacks from the new line. Needs the existing road width as an input, which we already ask for.
2. **FAR bonus row:** "five measures" is right, but only three are open to a condo. Retention is the one to model: 1 m³ per 50 m² of plot per 5 %.
3. **U1 (parking in FAR):** the evidence now supports "counts" as the legal reading. The toggle could be relabelled as a what-if, not a second legal reading. Candidate's call.
4. **New lever:** mechanical parking counted per stall (BMA ข้อ 105).
5. **Sellable area:** a 50 to 60 % (high-rise) and 60 to 70 % (low-rise) share gives the tool a sourced way to turn gross floor area into the number a developer reads first.

---

## 6. Sources

Primary, in `sources/pdf/` unless noted:

- Plan: ข้อ 4, 17, 36, 44, 45, 50 to 57. Transport annex pp. 1 and 12: read in `mr56-bma-full.pdf` (not in the repo); also at https://download.asa.or.th/03media/04law/cpa/mr56-bma-projectroads.pdf
- MR 33: ข้อ 1, 2, 3, 4, 5
- Bangkok ordinance 2544: ข้อ 5 (36), (62), (109), ข้อ 49, 50, 86, 105
- MR 55: ข้อ 1
- Bangkok announcement ป.281/2535: annex ง items 1.1, 1.5, 2.1 to 2.3

Bangkok planning office statements, as reported:

- Road ข 38 in the draft plan, 31 Jan 2024: https://www.ryt9.com/s/prg/3489511
- Road ก 11 in the draft plan, 17 Jan 2024: https://www.ryt9.com/s/prg/3486054
- Road ข 41 and Sukhumvit, 2024: https://www.naewna.com/local/846271
- Draft approved 9 Apr 2026, roads cut from 148 to 96, Watthana list: https://today.line.me/th/v3/article/PGelXl5 and https://www.thaipost.net/news-update/998958
- 136 roads in the 2013 plan: https://policywatch.thaipbs.or.th/article/agriculture-62

FAR bonus:

- Thammasat thesis 2017 (bonus applications, Bangkok guide quoted): http://ethesisarchive.library.tu.ac.th/thesis/2017/TU_2017_5916031080_7557_6116.pdf
- Thammasat thesis 2023 (bonus around Rama 9, retention cost): http://ethesisarchive.library.tu.ac.th/thesis/2023/TU_2023_6316033155_15158_29211.pdf
- Thai Green Building Institute, TREES-PRE NC manual: https://tgbi.or.th/wp-content/uploads/2024/12/141001_TREES-PRE-NC.pdf
- "Floor area ratio bonus for condominium development project in Bangkok" (abstract): https://so09.tci-thaijo.org/index.php/PMR/article/view/7652

Parking:

- Automatic parking in Watthana condos (2023): https://so05.tci-thaijo.org/index.php/sarasatr/article/download/267000/180387
- Draft plan, parking cuts near stations: https://www.reic.or.th/News/RealEstate/440064
- Summary of ministry letter มท 0710/598 (secondary): https://www.propertyread.com/2023/07/guidelines-for-calculating-area-of.html

Developer side:

- Thammasat 2023, high-rise feasibility: http://ethesisarchive.library.tu.ac.th/thesis/2023/TU_2023_6502034397_18006_28184.pdf
- Thammasat 2023, plot selection: http://ethesisarchive.library.tu.ac.th/thesis/2023/TU_2023_6416123013_19420_29218.pdf
- Thammasat 2016, Asok project: http://ethesisarchive.library.tu.ac.th/thesis/2016/TU_2016_5802034883_5149_6297.pdf
- Thammasat 2025, land share rule of thumb: http://ethesisarchive.library.tu.ac.th/thesis/2025/TU_2025_6702034023_22114_32658.pdf
- Chulalongkorn thesis, low-rise layouts: https://digital.car.chula.ac.th/cgi/viewcontent.cgi?article=3695&context=chulaetd
- Conference paper, low-rise area ratios: https://conference.thaince.org/index.php/ncce28/article/download/2003/1312/33241
- Developer margins 2013: https://www.home.co.th/hometips/topic-23046
- Land prices: https://www.matichon.co.th/economy/news_5965789 , https://www.reic.or.th/News/RealEstate/470849 , https://www.thaipropertyinvestor.net/content/8251/realestate-land-price-bangkok-2568-2569
- Condo prices and unit sizes: https://www.sellingbangkok.com/blogs/real-estate-guides/bangkok-condo-prices-2026-guide-by-area , https://kellerhenson.com/shopping-mall/at-ekkamai , https://kellerhenson.com/hospital/sukhumvit-hospital
- Knight Frank, Bangkok condominium market Q1 2026: https://content.knightfrank.com/research/2265/documents/en/bangkok-condominium-market-q1-2026-12909.pdf
- Unit mix 2012: https://www.bangkokpost.com/thailand/special-reports/340937/things-are-looking-bright-for-up-market-bangkok-condominiums
- Low-confidence items read as search snippets only: land broker's feasibility post (efficiency by height), Liberator Securities post (margin and cost shares), Dot Property land guide (construction cost).

Not reached: the Bangkok planning office's own 2013 guide to the plan, the text of ministry letter มท 0710/598, and one Bangkok Facebook post on planned road widths (fetch failed).

---

## 7. Building heights and the example plots' road widths (added 2026-12-13)

Research only, about 20 minutes from 13:38 IST. No code, no other file edited, nothing committed, no subagents. Web: 10 searches, 3 pages read, 3 Internet Archive copies read, 6 fetches that failed (listed in 7.3).

### 7.1 Answers in one screen

| # | Question | Answer | Confidence |
|---|---|---|---|
| 1 | Which Bangkok dataset has building heights or storeys? | The planning department's building survey: layer 0 "การใช้ประโยชน์อาคาร" of the map service `CPUD_MapService/Landuse_Building`. It carries storey counts, not heights | Medium. The service was read in a 2022 archive copy. The field names are a lead, not read by us |
| 2 | Reachable from outside Thailand? | No. Every Bangkok map host reset or refused the connection on 13 Dec, from two networks | High for today |
| 3 | Licence? | None stated. The service shows a copyright line naming the department and no terms of reuse | Medium |
| 4 | Usable by us? | Only as a one-off snapshot taken on a Thai network and committed as a static file with credit. That is the route you ruled out for zone polygons on 12 Dec | Your call |
| 5 | Right-of-way widths of the roads the 3 example plots face? | Unknown for all of them. No legal width was found. Lane counts were found for 3 of the 4 roads, and a lane width for 1 | See 7.6 |

### 7.2 The dataset

| Item | Value |
|---|---|
| Owner | สำนักการวางผังและพัฒนาเมือง กรุงเทพมหานคร (Bangkok City Planning and Urban Development Department). This is the "BMA City Planning" credit |
| Service | https://cityplangis.bangkok.go.th/arcgis/rest/services/CPUD_MapService/Landuse_Building/MapServer |
| Layer with the buildings | `.../Landuse_Building/MapServer/0`, named "การใช้ประโยชน์อาคาร" (building use). Layer 1 is "การใช้ประโยชน์ที่ดินปัจจุบันโดยรวม" (current land use) |
| Format | Esri ArcGIS Server map service, read over REST. A query returns JSON or GeoJSON, 1,000 records per request. Coordinates are EPSG:32647 (UTM zone 47N). The service page also offers WMS |
| What it is, in the service's own words | "แผนที่การใช้ประโยชน์ที่ดิน และอาคารในปัจจุบัน จัดทำโดยโครงการจัดเก็บข้อมูลอาคารในพื้นที่ กรุงเทพมหานคร เพื่อการปรับปรุงแผนที่การใช้ประโยชน์ที่ดิน มาตราส่วน 1:4000 ในระบบสารสนเทศภูมิศาสตร์ พ.ศ. 2551 และปรับปรุงล่าสุดเมื่อ พ.ศ. 2562". In short: the city's building survey for the 1:4,000 land use map, made in 2008, last updated in 2019 |
| Copyright text on the service | "สำนักการวางผังและพัฒนาเมือง กรุงเทพมหานคร" |

Everything in the table was read by us in the Internet Archive copy of 3 Aug 2022: http://web.archive.org/web/20220803074334/https://cityplangis.bangkok.go.th/arcgis/rest/services/CPUD_MapService/Landuse_Building/MapServer

**Lead, not verified by us.** The archive holds no copy of layer 0's field list, so these come only from the other public attempt's docs:

1. Fields: `BL_NSTOREY` (storeys), `BL_TYPE` (use), `BL_HEIGHT` (always 0 in his sample). So height is storeys times an assumed floor height.
2. Fill rate: 757 of 812 buildings (93 %) within 600 m of his test site had a valid storey count. Values 9998, 0 and null mean missing.
3. Privacy: the layer also carries owner, tax ID, resident count and address fields. A pull must name the fields it wants and take nothing else.

**The query that would fetch our block** (not run, needs a Thai network; the field names are from the lead):

```
https://cityplangis.bangkok.go.th/arcgis/rest/services/CPUD_MapService/Landuse_Building/MapServer/0/query?where=1%3D1&geometry=<xmin,ymin,xmax,ymax>&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=OBJECTID,BL_NSTOREY,BL_TYPE&resultOffset=0&f=geojson
```

Our site file has 4,838 buildings, so about 5 pages of 1,000.

**Name trap.** `LanduseMonitor/Landuse_Building` on the same server is a different service: points for building permits and house-number registrations, not footprints (archive copy of 5 Aug 2022).

### 7.3 Reachability, tested 13 Dec 13:40 to 13:47 IST

| Host | From this machine (India) | From a hosted page reader outside Thailand |
|---|---|---|
| `cityplangis.bangkok.go.th` (203.155.220.60), the buildings service | TLS connection reset after 10 s | Timed out |
| `cpudgiapp.bangkok.go.th` (203.155.220.243) | Reset after 10 s | Timed out |
| `bmagis.bangkok.go.th` (203.155.220.62) | Reset after 10 s | Timed out |
| `cpudgiportal.bangkok.go.th`, the BangkokRoad app | Reset after 10 s | Failed |
| `data.bangkok.go.th`, the open data catalogue | Reset | Not tried |
| `webportal.bangkok.go.th`, the department's site | HTTP 403 | Failed |

1. The other attempt's docs record the same failure from an Indian IP and say the service answered over a Thai VPN.
2. The Internet Archive read the service in Aug 2022, so the block is newer than that or does not apply to every network. It is not uniform across city hosts either: `traffic.bangkok.go.th` reset from this machine, yet the hosted reader could read a PDF on it.
3. The department's page "ข้อมูลอาคารใน กทม.และผังเมืองรวม กทม. (Dashboard)" (https://webportal.bangkok.go.th/cpud/page/sub/27872) is still unopened: 403 from here, and no archive copy exists.

### 7.4 Licence

1. The service states no licence and no terms of reuse. It carries the copyright line in 7.2 (High, archive copy).
2. The department's site footer says its data, maps and content are provided for the user's convenience and cannot stand in for official documents (archive copy of the BangkokRoad page, 20 Jan 2024; the sentence was cut short in our read) (Medium).
3. A commenter in a QGIS Thailand Facebook thread, who writes as city staff, says the plan data is open under Bangkok's open data policy. That is a comment, not a licence (Low): https://www.facebook.com/groups/qgisthailand/posts/25128005026798533
4. `site-data.md` already notes that most datasets on the city's open data catalogue show "License not specified".

So: government data, published openly inside Thailand, credited by convention, with no written grant of reuse.

### 7.5 Is it usable for us?

1. **Not at runtime.** The server is closed to visitors outside Thailand, so the app could never call it. Static snapshot only.
2. **A snapshot needs a Thai network once.** You ruled out a VPN for the zone polygons on 12 Dec ("no vpn, no unlicensed extract"). This is the same route, so by that rule the answer is "not usable", and the 9 m guess stays on 4,410 of our 4,838 buildings (91 %; 232 use OSM levels, 196 use an OSM height).
3. **If you allow it for this one layer:** about 5 requests with the three named fields, committed as static GeoJSON with a sha256, credited as "Building storeys: Bangkok City Planning and Urban Development Department, building survey 2008, updated 2019".
4. **Limits even then.** Storeys times 3.2 m is still an estimate, so it needs its own label, separate from the 9 m guess. The data stops at 2019, so an OSM height or level tag should win where OSM has one.
5. **We do not use the other attempt's committed snapshot.** It is his extract of his test area and comes with no licence.

Sources of height that need no Thai network (Google Open Buildings 2.5D, Microsoft, Overture) were set aside in `site-data.md` on 12 Dec and were not re-opened here.

**Credit.** The service name and the field names came from `prayushkale/general-machines-assignment`: `README.md` line 16, `docs/research/tech/TECH_RESEARCH.md` section 3.6 and `docs/ASSUMPTIONS.md` (PK-50). Only his README and docs were read; `src` was not opened. This is likely the app you saw. A credit row in `decisions.md` is owed. It was not added because this task was limited to this file.

### 7.6 Road widths for the 3 example plots

Which road each plot faces was worked out from our own site file (`public/data/site.geojson`): the nearest road to the frontage edge and its bearing. OpenStreetMap has no name on the two side lanes, so those names are inferred.

| Plot | Road at the frontage | Estimate in the app now | What a source says | What the map geometry implies (derived, not a source) | Right-of-way width |
|---|---|---|---|---|---|
| Car park off Thong Lo | An unnamed lane 5.6 m east of the plot edge (OSM way 453713992). Inferred to be Soi Pai Di Ma Di, the 250 m link from Soi Thong Lo 9 to Soi Thong Lo 13 | 8 m | Asphalt, 2 lanes of 2.60 m each, no footpath, mostly shoulder. So about 5.2 m of carriageway | Twice 5.6 m is 11.2 m, but the outline is a mapped car park, not a title boundary | **Unknown.** Somewhere from about 6 m to about 11 m. The 8 m has no source |
| L-shaped car park near Khlong Saen Saep | An unnamed lane at the north end of Soi Sukhumvit 31 (Soi Sawatdi). A ditch mapped as "Soi Sawatdi Ditch" lies 6.3 m west of the plot edge, and the lane's centreline is 9.9 m west, beyond the ditch | 6 m | Soi Sukhumvit 31 is described as 6 m wide today. This is the main soi, not necessarily the lane at the plot | None usable | **Unknown** |
| Sukhumvit 53 corner, front | Sukhumvit Road, 2 carriageways 10.5 m and 22.8 m from the plot edge | 30 m | 6 lanes, asphalt. No right-of-way figure found in 2 searches | 33 m if the road is symmetric about its centre | **Unknown.** 30 m is consistent with both, and unsourced |
| Sukhumvit 53 corner, side | Soi Sukhumvit 53, centreline 4.4 m east of the plot edge | Not in the app | Asphalt, 2 lanes, usable footpath 2.7 m wide | 8.8 m if symmetric | **Unknown.** About 9 m, which is under the 10 m high-rise test |

Sources for the "source says" column:

1. Lanes, lane widths and footpaths: Bangkok Traffic and Transport Department, walking and cycling master plan 2024 to 2032, Phrom Phong station area: road condition table (from p. 40) and route notes (pp. 47 to 48 and 56 to 57), page numbers read from the footers in the extracted text (Medium: a city survey of what is on the ground, not of the legal width): https://traffic.bangkok.go.th/project/Bike/003.pdf
2. Soi Sukhumvit 31 at 6 m: a Thai PBS post about the draft plan ("ขยายถนนสุขุมวิท 31 จาก 6 เมตร เป็น 12 เมตร"), read as a search snippet only (Low).

**How the legal width is actually fixed.** For a high-rise or extra-large building permit the city uses a letter from the district office that certifies the right-of-way width ("หนังสือตรวจสอบความกว้างของเขตทางจากสำนักงานเขตพื้นที่"), as stated by the Public Works director (Medium, press report): https://www.thaipr.net/general/3350353 . So the number that counts is issued per plot by the Watthana district office. The city's BangkokRoad viewer shows a right-of-way width per road, but it runs on `cpudgiportal.bangkok.go.th`, which is closed from here (7.3). This supports keeping the width as a user input with a visible "estimate" label.

**Planned widening.** None of the 4 roads is a planned road in the 2013 plan (section 1.3). In the draft plan, road ก 22 "Soi Sukhumvit 31 to Soi Mi Suk" (12 m) was proposed and then cancelled in the April 2026 version, along with ข 25 (already in the Sources list: Prachachat via LINE Today).

**Suggested changes to the presets (not edited, candidate's call):**

1. Car park off Thong Lo: show the road as "Soi Pai Di Ma Di (inferred)". Under the stricter-reading policy the estimate would drop from 8 m to 6 m, which fits a 5.2 m carriageway with no footpath.
2. L-shaped car park: 6 m matches the only number found. Add a note that a ditch may lie between the plot and the lane.
3. Sukhumvit 53 corner: keep 30 m. If the engine can take a second road edge, Soi Sukhumvit 53 is about 9 m.

### 7.7 Unsure

1. **The field names and the 93 % fill rate.** Unverified lead. Coverage in our block may differ from his test site.
2. **Whether the Thong Lo car park fronts Soi Pai Di Ma Di.** Inferred from the route lengths in the city's master plan (Soi Sukhumvit 53 is 750 m, Soi Thong Lo 9 is 170 m, Soi Pai Di Ma Di is 250 m) laid over our coordinates. That document itself names the lane two ways: "ซอยทองหล่อ 17 (ไปดีมาดี)" and "ซอยไปดีมาดี (สุขุมวิท 17)".
3. **Whether the L-shaped plot touches a public road at all.** If the ditch is public and unbridged, the frontage rules need a different reading. OpenStreetMap is the only evidence, and no satellite check was done.
4. **Soi Thong Lo 13 and road ข 41.** The planning office's statement on the draft plan lists Soi Thong Lo 13 with Soi 49/4 on the renumbered ข 41 (naewna, in the Sources list). The 2013 annex names only Soi 49/4 (600 m) for that leg, ending at Thong Lo. On the ground the east end of that leg is probably signposted Soi Thong Lo 13, so the M5 preset should match that name as well (Medium to Low). By our geometry the car park sits roughly 80 to 120 m south of that lane and does not front it (derived).
5. **Symmetry.** Every "if symmetric" width assumes the road is centred between the two property lines and that the OSM outline is the title boundary. Neither is checked.

### 7.8 Sources for this section

- Buildings service, archive copy 3 Aug 2022: http://web.archive.org/web/20220803074334/https://cityplangis.bangkok.go.th/arcgis/rest/services/CPUD_MapService/Landuse_Building/MapServer
- Permit-points service of the same name, archive copy 5 Aug 2022: http://web.archive.org/web/20220805133757/https://cityplangis.bangkok.go.th/arcgis/rest/services/LanduseMonitor/Landuse_Building/MapServer
- BangkokRoad page, archive copy 20 Jan 2024: http://web.archive.org/web/20240120215538/https://webportal.bangkok.go.th/cpud/page/sub/24994/BangkokRoad . The app it links to: https://cpudgiportal.bangkok.go.th/portal/apps/experiencebuilder/experience/?draft=true&id=f63e667566ef4ce3b5ea42d7d567f7dc&page=home&views=view_2
- Lead (docs only): https://github.com/prayushkale/general-machines-assignment
- Walking and cycling master plan, Phrom Phong station area: https://traffic.bangkok.go.th/project/Bike/003.pdf
- District office width letter: https://www.thaipr.net/general/3350353
- Thai PBS Facebook post on Soi Sukhumvit 31, post id 832036848972073 (snippet only; this short link form was not opened): https://www.facebook.com/ThaiPBS/posts/832036848972073
- Planning office statement naming Soi Thong Lo 13: https://www.naewna.com/local/846271

Not reached: layer 0's field list, the department's buildings dashboard page, the BangkokRoad app, the city's open data catalogue, and a named road for the two side lanes (three OpenStreetMap query servers failed or timed out).
