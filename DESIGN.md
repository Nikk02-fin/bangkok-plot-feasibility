---
name: Plot feasibility
description: What the law lets you build on a Bangkok plot, in 3D on the real site, with every number cited.
colors:
  slate-teal: "#0d7480"
  slate-teal-deep: "#0a5f69"
  envelope-edge: "#06464e"
  teal-wash: "#dcecee"
  survey-white: "#ffffff"
  paper: "#f7f9fa"
  plate-grey: "#ecf0f2"
  ink: "#1f3038"
  graphite: "#5d6c73"
  hairline: "#dbe2e5"
  pass-green: "#3f7d14"
  fail-red: "#b42318"
  caution-amber: "#a15c00"
  caution-wash: "#fbefdc"
  caution-line: "#e9c48f"
  fail-wash: "#fdecec"
  fail-line: "#efc2be"
  teal-pressed: "#c9e2e5"
  ground: "#eef1f2"
  park: "#dfe8e2"
  water: "#bcd4da"
  road: "#ffffff"
  road-casing: "#dfe5e8"
  massing-measured: "#fbfcfd"
  massing-estimated: "#e7ecee"
  map-label: "#7d8b92"
  map-place-label: "#4d5d64"
  field-line: "#d3d8db"
  field-line-hover: "#b9c2c6"
typography:
  hero:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.15
    fontFeature: "tnum"
  plot-area:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: 1.2
  verdict:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  row:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  headline:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  title:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.45
  body:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.45
  caption:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
  kicker:
    fontFamily: "IBM Plex Sans Thai, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0.08em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  hairline: "2px"
  inner: "4px"
  option: "5px"
  s: "6px"
  field: "7px"
  card: "8px"
  count: "9px"
  m: "10px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
components:
  button-primary:
    backgroundColor: "{colors.slate-teal}"
    textColor: "{colors.survey-white}"
    rounded: "{rounded.s}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "{colors.slate-teal-deep}"
  button-default:
    backgroundColor: "{colors.survey-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.s}"
    padding: "6px 12px"
  button-quiet-pressed:
    backgroundColor: "{colors.teal-wash}"
    textColor: "{colors.envelope-edge}"
    rounded: "{rounded.s}"
    padding: "4px 8px"
  chip-road:
    backgroundColor: "{colors.survey-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  chip-road-pressed:
    backgroundColor: "{colors.slate-teal}"
    textColor: "{colors.survey-white}"
  tag-binding:
    backgroundColor: "{colors.teal-wash}"
    textColor: "{colors.slate-teal}"
    rounded: "{rounded.s}"
    padding: "1px 6px"
  tag-estimate:
    backgroundColor: "{colors.caution-wash}"
    textColor: "{colors.caution-amber}"
    rounded: "{rounded.s}"
    padding: "1px 6px"
  stat-card:
    backgroundColor: "{colors.plate-grey}"
    textColor: "{colors.ink}"
    rounded: "{rounded.m}"
    padding: "12px 16px"
  map-card:
    backgroundColor: "{colors.survey-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.m}"
    padding: "12px"
  road-input:
    backgroundColor: "{colors.survey-white}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.s}"
    padding: "4px 8px"
    width: "84px"
---

# Design System: Plot feasibility

## Overview

**Creative North Star: "The Slate Survey"**

A surveyor's plate laid over the real city. The map is quiet ground: pale slate earth, white streets, every neighbouring building a soft, untextured block. On that ground one thing is coloured: the plot and the space the law allows above it, in a single slate teal. The client should read the subject first and the city second, and every number beside it should feel measured, not marketed.

The mood is calm and serious, the register of a feasibility memo rather than a sales deck. The panel is white paper with one line, under its tabs; text is IBM Plex Sans Thai and numbers are tabular IBM Plex Mono; the only shouting is the teal envelope. Status is always spelled out (a glyph and a word), never left to colour, because a planner will screenshot this and a print or a colour-blind reader must still get "Fail".

Rejected, by the candidate's review of the M2 site: a busy basemap full of restaurant labels in two languages, labels drawn under the 3D massing, an envelope that reads as a thin blue sliver, every building the same flat grey with no depth, and a camera that opens too far out.

**Key Characteristics:**
- One accent (slate teal) reserved for the plot, the allowed space and primary actions.
- Context massing in two quiet whites: measured heights solid, estimated heights paler and translucent.
- White panels, hairline borders, flat surfaces; shadows only on cards that float over the map.
- Tabular figures, one language on the map, labels upright to the viewer.
- Status and confidence by shape and word first, colour second.

## Colors

A cool, nearly colourless slate ground with one teal subject and three status hues held far from it.

### Primary
- **Slate Teal** (#0d7480): the allowed space (3D envelope at 55 % opacity), the plot outline and its 12 % fill, primary buttons, the pressed road chip, the kicker label, links. Hover and pressed: **Slate Teal Deep** (#0a5f69).
- **Envelope Edge** (#06464e): the envelope's crease lines, the frontage (road) edge drawn 6 px thick, text on teal wash.
- **Teal Wash** (#dcecee): the "binding" tag, the selected example, the "click the road edge" prompt.

### Neutral
- **Paper** (#f7f9fa): app background and map label halos.
- **Survey White** (#ffffff): panels, header, floating cards, inputs.
- **Plate Grey** (#ecf0f2): stat cards and waiting states.
- **Ink** (#1f3038): body text and the filled "read in the primary text" confidence dot.
- **Graphite** (#5d6c73): secondary text, captions, clauses.
- **Hairline** (#dbe2e5): every border and table rule.

### Status
- **Pass Green** (#3f7d14), **Fail Red** (#b42318), **Caution Amber** (#a15c00): each at least 60 degrees of hue from the teal (pinned by `tests/ui/tokens.test.ts`). Amber also rings the medium-confidence mark and colours the "estimate" tag on **Caution Wash** (#fbefdc).
- Banners and status cards: a warning or a what-if (site context failed, outside the traced block) on **Caution Wash** (#fbefdc) with a **Caution Line** (#e9c48f) bottom rule; an error (unreadable link, crossed outline, no legal building) on **Fail Wash** (#fdecec) with a **Fail Line** (#efc2be). One wash per meaning, not one per banner (M7 audit). **Teal Pressed** (#c9e2e5) is a map control held down.

### Map
- **Ground** (#eef1f2), **Park** (#dfe8e2), **Water** (#bcd4da); **Road** (#ffffff) with **Road Casing** (#dfe5e8); street labels **Map Label** (#7d8b92) uppercase, place names **Map Place Label** (#4d5d64).
- **Massing Measured** (#fbfcfd, opaque) for heights from a tag or storey count; **Massing Estimated** (#e7ecee at 72 % opacity) for the 9 m default and modelled heights.
- Light: white, intensity 0.22, azimuth 200 degrees (the Bangkok sun sits south most of the year), polar 50 degrees.

### Named Rules
**The One Subject Rule.** Teal belongs to the plot, its allowed space and the action that changes them. Nothing else on the map is coloured.

**The Spelled-Out Status Rule.** Pass, fail and "to confirm" are always a glyph and a word (✓ Pass, ✕ Fail, ! To confirm) in a status colour, never colour alone and never the accent.

## Typography

**Sans:** IBM Plex Sans Thai (400, 500, 600; fallback system-ui), for all text, Thai clauses included, so "ข้อ 17" sits in the same family as the English around it. **Mono:** IBM Plex Mono (400, 500, 600), for numeric values only: the plot area, the sellable area and units, each row's value, the road width, the sum in "why this number", tab counts and the build hash. A unit after a number (m², m, spaces) drops back to the sans at 62 % size. Both are self-hosted woff2 (Fontsource, bundled by Vite): no font CDN, so the CSP's `font-src 'self'` and the no-third-party rule hold (M7.1, the candidate's call).

Hierarchy comes from weight 600 against 400 and from size steps between the verdict, the large figures and the rows; every number is tabular so columns of square metres line up.

### Hierarchy
- **Hero figure** (Plex Mono 600, 30px): sellable area and units, side by side on a soft grey panel.
- **Plot area** (Plex Mono 600, 26px): the panel header.
- **Verdict** (600, 19px, -0.01em): a plain label, "Up to 15 storeys, 48 m"; one 14px line under it in Graphite.
- **Row** (400, 15px; value Plex Mono 600, 16px; calculation 12.5px Graphite): the Answer tab's rows.
- **Body** (400, 14px, 1.45): problems, toolbar text, More tab notes.
- **Small** (400, 12.5px): buttons, chips, table cells, labels.
- **Caption** (400, 12px): labels over figures, clauses, legend lines. Multi-line notes use Small (12.5px), never smaller.
- **Kicker** (600, 12px, uppercase, 0.08em, teal): retired from screens (an eyebrow over a heading); kept for print only.

## Layout

A fixed app frame, no page scroll: the report layout (picked on 12 Dec; the hero option is kept only as `docs/screens/layout-1.png`). A 48 px header (brand, zone badge, place, copy link, build hash), banners stacked under it, then two columns: the map stage and the panel (44 %, at least 440 px, white paper, scrolls on its own). The panel (M7.1, matched to the candidate's mockup panel-v7) reads top down: "Your plot" with a small outline of the plot, its area large, then frontage · zone · the street it faces; two equal-width plain dropdowns, Building and Road width (common widths, or type your own); then the tabs Answer | Designs (count) | Rules (count) | More, equal width with a teal underline, sticky as the panel scrolls, and in the share link. Answer: the verdict label and its line, the sellable and units pair, then the rows grouped Building / Open space and setbacks / Bonus options, each row a button that opens "why this number" beside the panel, over the map, never on the numbers. At 1280 x 720 the header, both dropdowns, the tabs, the verdict and the sellable and units pair show without scrolling.

**The One Line Rule.** The tab bar is the panel's only line. Rows, groups and sections are separated by spacing (18 px above a group heading, 9 px row padding), a row's hover is a Paper wash, and tables use a Paper band on alternate rows: no divider lines, no hairlines between rows or sections.

Floating cards sit 16 px in from the map's edges: the plot toolbar top left (300 px), map controls top right, the neighbour-heights chip bottom left (40 px up, clear of the attribution), problems bottom centre, "Back to my plot" top centre. Spacing runs on a 4 px base (4, 8, 12, 16, 24, 32, 48); panel padding is 24 px at the sides; groups are separated by space alone. The camera frames the plot low in the view with half the height left above it, and backs off further for a tall envelope.

## Elevation & Depth

Flat by default: the header, banners and panel are separated by hairlines, not shadows. Depth is reserved for what floats over the map.

**Shadow Vocabulary:**
- `0 6px 24px rgba(31, 48, 56, 0.12)`: map cards (plot toolbar).
- `0 4px 16px rgba(31, 48, 56, 0.12)`: problem cards.
- `0 6px 24px rgba(31, 48, 56, 0.18)`: "Back to my plot", the one floating action.
- `0 2px 8px rgba(31, 48, 56, 0.35)`: the plot pin.

**The Paper Panel Rule.** Anything attached to the frame is flat paper with a hairline; only things floating over the map cast a shadow.

## Shapes

Gently rounded: 6 px on buttons, inputs and tags (4 px for a control nested inside a 6 px one, such as the condo and office switch), 10 px on cards and panels' inner blocks, full pills for road chips and the zone badge. Confidence marks are 8 px circles: filled ink for "read in the primary text", a 2 px amber ring for "our reading". The plot pin is a teal teardrop with a 3 px white rim. Map handles: 6 px white circles with a 2 px teal ring, drawn above everything so a corner can always be grabbed.

## Components

### Buttons
Quiet, compact, one primary per surface.
- **Primary** (Slate Teal on white text, 6 px radius, 6 x 12 px; hover Slate Teal Deep): "Draw a plot", "Finish", "Back to my plot".
- **Default** (white, hairline border, ink text; hover border teal): "Copy link", "Undo corner", "Cancel".
- **Quiet** (no border; pressed state on Teal Wash): the example plot list.
- Focus: 2 px teal outline, 2 px offset. Disabled: 45 % opacity.

### Dropdowns
Two plain boxes, equal width, 40 px tall, 7 px radius, a #d3d8db border and a chevron. Building is a native select. Road width is an ARIA combobox: type any width, or open the list of common widths (4 to 40 m); the value in Plex Mono with "m" after it. An example's road width carries an amber "estimate" tag beside the label until the user sets one.

### Tabs
Four equal columns; the open tab in ink 600 with a 2 px Slate Teal underline over the panel's one line; counts in a small Plate Grey pill. Arrow keys, Home and End move between tabs.

### Answer rows
A full-width button: the label (15 px) with its calculation underneath (12.5 px Graphite), the value right-aligned in Plex Mono, then a teal "Why ›". A "Limit" tag (teal on Teal Wash) marks the row whose rule limits the plot. A 4 px used-against-allowed meter where the comparison means something: floor area against the allowance, height against the sky plane or 23 m, open space required against provided; teal when full, Graphite otherwise. Hover: a Paper wash across the row.

### Sellable and units
Two cells on one Paper panel (8 px radius): label, the figure large in Plex Mono, its basis ("50 % of floor area", "at 35 m² each"), "Why ›".

### Why this number
White, 8 px radius, ambient shadow, 356 px, opened beside the panel over the map at the height of its row (a bottom sheet on a phone): the label and value, the sum on a Paper block (arithmetic in Plex Mono), the rule, "Limiting rule for this plot" in Pass Green when it binds, the source and clause with "Open page N (PDF)", then the switches.

### Rules table
Fixed layout, no rules between rows, alternate rows on a Paper band, Small text: parameter with its confidence mark, the permitted value with a teal-wash "binding" tag where it binds, the Thai clause in Caption.

### Map cards
White, 10 px radius, hairline border, 12 px padding, ambient shadow: the plot toolbar (draw, examples, drawing instructions with Finish, Undo corner and Cancel) and the heights legend (translucent white at 94 %, collapsed to one line until opened). Problem cards carry a full border and a wash, never a side bar: errors on Link Error Wash (#fdecec) with its rule (#efc2be), actions on Teal Wash. Problems with the road show at the road field, not on the map.

### Signature: the allowed space
The envelope in Slate Teal at 55 % opacity with Envelope Edge crease lines, drawn above the map labels; the plot outline in teal with a 12 % fill; the road edge 6 px in Envelope Edge; neighbours under the plot cleared.

## Do's and Don'ts

### Do:
- **Do** keep Slate Teal (#0d7480) for the plot, the allowed space and primary actions only.
- **Do** write every status as a glyph and a word; keep status hues at least 60 degrees from the teal.
- **Do** set figures in tabular numerals and name the rule or reason under each one.
- **Do** label anything not measured as an estimate (road width from an example, building heights).
- **Do** draw the subject over the labels and the context massing under them; one language on the map, labels upright.

### Don't:
- **Don't** add a second accent, gradients or tinted panels; the panel is white paper with hairlines.
- **Don't** show points of interest, house numbers or road shields on the basemap.
- **Don't** put shadows on anything attached to the frame (header, banners, panel).
- **Don't** convey pass or fail by colour alone, or in teal.
- **Don't** use em dashes in any copy.
- **Don't** draw divider lines in the panel: the tab bar is its only line (The One Line Rule).
- **Don't** write drama ("fits here", "is what stops it"). Labels, headings and values are plain factual labels: "Up to 15 storeys, 48 m", "Required ≥ 768 m² · This design 1,560 m²". Every explanation line (Answer rows, the sellable and units pair, the verdict line, "why this number", the report) is plain spoken English, the way you would explain it to a client across a table: short sentences, words over symbols, the sum written out with the numbers on screen, who sets each input named (zone ย.10, the law, the 2013 plan, our assumption, what you entered), no brackets inside brackets, an assumption flagged at the end. "Zone ย.10 lets you build 8 times the plot: 8 × 5,018 = 40,144 m². Your road is under 18 m, so the law caps it at 30,000 m²." Instructions and errors name the problem and the fix in as few words. Counts agree with their number: "1 floor", "2 floors".
- **Don't** set words in mono: Plex Mono is for numeric values only.
