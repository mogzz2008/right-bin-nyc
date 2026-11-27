# Right Bin NYC

**Sort it right. Measure it. Fix your building.**

A web app for the more than 8 million New Yorkers who now have to sort waste four ways: metal, glass, plastic and cartons; paper and cardboard; compost (mandatory citywide, with fines since April 1, 2025); and trash. Some items, like lithium batteries and e-waste, can't go curbside at all.

| | |
|---|---|
| **Sort it** | Look up 94 items, plus 300+ aliases and typos, and get the bin with the official DSNY reason and source link. Condition-dependent items, such as lightly soiled vs. greasy pizza boxes, show both rules. Works offline. |
| **My district** | Real **DSNY Monthly Tonnage** (NYC Open Data `ebb7-mvp5`, Jan 2023 to Oct 2026) for all 59 community districts. Shows the trailing-12-month diversion rate, rank, the year-over-year change in compost tonnage, and how many tons would leave the trash if the district matched the best one. |
| **Bin audit** | A super or resident opens one bin and taps what they see for 2 minutes. They get the share of items in the wrong bin, a letter grade and hazard flags (batteries/e-waste first). One click prints a sign with **that building's own top 3 mistakes**. A second audit gives a **before/after comparison**, and audits export to CSV. |
| **Sort Sprint** | A 10-question game weighted to the tricky items, for kids, roommates and tenant meetings. |

## Why it matters (Elmhurst / Corona, Queens CD 4, last 12 months)
- **20.2%** of DSNY-collected tons stayed out of the trash. That ranks **#31 of 59**, against a citywide rate of 19.9%.
- Compost tonnage rose **+46%** year over year (Nov 2025–Oct 2026 vs. the 12 months before).
- **7,948 tons a year** would leave the trash if the district matched #1 (Bayside / Little Neck, 33.3%).

## How we'd measure impact
1. **Building level (primary):** the misplaced-item rate from repeated bin audits, comparing the baseline with audits 30 and 60 days after the sign goes up. The app computes and stores this, and exports it to CSV.
2. **District level:** the monthly diversion rate and compost tons from DSNY's public tonnage feed. The app already ingests it, and `npm run data` refreshes it.
3. **Safety:** the count of hazardous items (lithium and button batteries, e-waste) found in trash and recycling audits. The target is zero.

## Run it
```bash
npm install          # dev tools only (eslint, puppeteer-core); the app has zero runtime dependencies
npm run serve        # http://localhost:8090
npm test             # 56 unit/data tests
npm run lint
npm run qa:browser   # 34 headless-Chrome end-to-end checks + screenshots in docs/screenshots
```
It's a static site: `index.html`, `styles.css`, `src/` and `data/` can be hosted on GitHub Pages as they are.

## Sources
- Rules: NYC Department of Sanitation pages, checked Nov 27, 2026:
  - [Metal, Glass, Plastic & Cartons](https://www.nyc.gov/site/dsny/collection/get-rid-of/metal-glass-plastic-cartons.page)
  - [Mixed Paper & Cardboard](https://www.nyc.gov/site/dsny/collection/get-rid-of/mixed-paper-cardboard.page)
  - [Curbside Composting](https://www.nyc.gov/site/dsny/collection/residents/curbside-composting.page)
  - [Batteries](https://www.nyc.gov/site/dsny/collection/get-rid-of/batteries.page)
  - [Electronics](https://www.nyc.gov/site/dsny/collection/get-rid-of/electronics.page)
  - …and the other pages cited per item in `src/bins.js`.
- Data: [DSNY Monthly Tonnage](https://data.cityofnewyork.us/City-Government/DSNY-Monthly-Tonnage-Data/ebb7-mvp5). "Diversion" here means paper + MGP + all organics streams, as a share of all DSNY-collected tons. It covers DSNY-collected (residential and institutional) waste only, not commercial carters.

## Architecture
Plain ES modules, with no framework and no build step.
- `src/items.js`: the rules table.
- `src/search.js`: tokenizing, stemming and typo-tolerant ranking.
- `src/districts.js`: pure tonnage math.
- `src/audit.js`: scoring, comparison and CSV export.
- `src/quiz.js`: seeded rounds.
- `src/app.js`: the UI. User text is only ever rendered with `textContent`.
- `tools/build-data.mjs`: compiles the raw Open Data export into `data/districts.js`.

Not affiliated with the City of New York. MIT licensed.
