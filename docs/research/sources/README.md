# Primary sources

Downloaded 2026-12-12. Each PDF sits in `pdf/` next to a `pdftotext -layout` extract (`.txt`). The extracts are the working copies: search them, then check the PDF page.

| File (`pdf/`) | Document | Authority | Source URL | sha256 (first 12) |
|---|---|---|---|---|
| `bkk-comprehensive-plan-2556` | Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556 (2013). Royal Gazette vol. 130 part 41 ก, 16 May 2013, plus the erratum of 9 Oct 2013 | Ministry of Interior | https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf | `2c7d597c97ae` |
| `bma-building-control-ordinance-2544` | Bangkok Metropolitan Administration Ordinance on Building Control B.E. 2544 (2001) | BMA | https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf | `00c093149488` |
| `mr33-2535-consolidated` | Ministerial Regulation No. 33 (B.E. 2535), high-rise and extra-large buildings, consolidated with amendments | Ministry of Interior | https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf | `2eba308ef7a9` |
| `mr55-2543-consolidated` | Ministerial Regulation No. 55 (B.E. 2543), general building rules, consolidated with amendments | Ministry of Interior | https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf | `0ad89f2d5527` |
| `building-control-act-2522-consolidated` | Building Control Act B.E. 2522 (1979), consolidated | Parliament | https://download.asa.or.th/03media/04law/cba/cba22-upd60.pdf | `38282dd04585` |
| `bkk-plan-2556-blocks-and-roads` | Annex to the 2556 plan: boundary description of every zone block, and the list of planned roads (132 pages) | Ministry of Interior | https://download.asa.or.th/03media/04law/cpa/mr56-bma-blocks&roads.pdf | `1c51cadef74e` |
| `bma-announcement-281-2535-floor-area` | Bangkok announcement ป.281/2535 (gazetted 23 Dec 1992): how floor areas are counted in a permit application | BMA | https://download.asa.or.th/03media/04law/cba/bm/ba35-281.pdf | `a143bbe784da` |

Notes on the copies:

- Host: the Association of Siamese Architects (ASA) law library. The plan PDF is the gazette text itself (page headers read "เล่ม ๑๓๐ ตอนที่ ๔๑ ก ราชกิจจานุเบกษา ๑๖ พฤษภาคม ๒๕๕๖"). The other four are ASA consolidations: primary text, with amendments merged by ASA and footnoted.
- The plan extract uses Thai numerals and sometimes spaces out letters inside a word. Strip whitespace before searching.
- The four ASA extracts drop some Thai tone and vowel marks (for example "ที" for "ที่"). Arabic numerals are intact. Read the PDF page when a word is unclear.
- The gazetted land use map is page 101 of https://download.asa.or.th/03media/04law/cpa/mr56-bma-full.pdf (287 pages, 15.7 MB, an A0 scan with a UTM grid). It was read and georeferenced for the zone trace but is too large to keep in the repo.

Lead credit: the ASA URLs were found via the source list in prayushkale/general-machines-assignment (`docs/research/domain/SOURCES.md`). Files were downloaded from ASA directly and every number was re-read here.
