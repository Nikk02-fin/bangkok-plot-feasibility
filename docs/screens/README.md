# Design directions (M4 step 0, pulled forward)

Same view for all three: worked-example plot (40 x 60 m, condo, 16 m road), zoom 17.05, pitch 60, bearing -28, 1440 x 900. Shot with `node scripts/shoot_directions.mjs` from the built site; switch live with `?d=a`, `?d=b`, `?d=c`. Tokens in code: `src/ui/tokens.css` (panel) and `src/ui/tokens.ts` (map). The candidate picks one; the other two are deleted.

Common to all three (from the candidate's critique): labels over the context massing and the subject over the labels; POIs, house numbers, shields and one-way arrows dropped; one language per label (English name, else the local name); road names upright in capitals; camera opens framed on the plot; existing buildings on the plot cleared; measured-height buildings solid, estimated ones (9 in 10) lighter and translucent; one sun for the map and the envelope, from the south-south-west (azimuth 200, polar 50), which is where it stands over Bangkok most of the year.

| | A: Slate survey | B: Cobalt model | C: Paper and signal |
|---|---|---|---|
| Source | Dealt palette 1, cool-white-slate | Dealt palette 2, cool-grey-cobalt | Off-deal, after the Silicon Bricks concept screens |
| Type | Geist, Geist Mono | Manrope, JetBrains Mono | IBM Plex Sans, IBM Plex Mono |
| Ground / panel / ink | #eef1f2 / #ffffff / #1f3038 | #e3e6ea / #f9fafb / #0b0c0e | #eee8dc / #fbf8f2 / #1c1a17 |
| Subject (envelope, plot) | teal #0d7480, 55 % | cobalt #1f2de6, 50 % | signal orange #e0531f, 55 % |
| Measured massing | #fbfcfd, opaque | #ffffff, opaque | #fdfbf6, opaque |
| Estimated massing | #e7ecee, 72 % | #eef0f3, 62 % | #f0ebe1, 68 % |
| Light intensity | 0.22 (soft) | 0.36 (strongest shade) | 0.28, warm #fff3e2 |
| Radius s / m | 6 / 10 px | 8 / 14 px | 2 / 4 px |
| Feel | calm survey drawing, closest to a planning tool | crisp card model, most contrast | marked-up site plan, warmest |

![A](direction-a.png)
![B](direction-b.png)
![C](direction-c.png)
