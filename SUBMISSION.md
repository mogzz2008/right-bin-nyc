# SUBMISSION: Arbiter Hacks V1, Theme Track "Rethinking Waste"

- **Hackathon:** https://arbiter-hacks-v1.devpost.com/ (rules: /rules)
- **Track:** **Theme Track: Rethinking Waste**. One submission per team, one track only.
- **Deadline:** **Mon Dec 21, 2026, 12:00 AM EST** (Sun Dec 20, 9:00 PM PST). Late submissions are not judged.
- **Prizes (cash):**
  - Theme track: 1st $2,100 (+$100, plus Adaption and Deployxa credits), 2nd $1,550 (+$50 + credits).
  - Participation Prize: $500.
  - Total pool: $7,800.
- **Eligibility (⚠ confirm first):** "**Students only**", ages 13+. Companies are excluded. All countries except the standard exceptions. **Mohammad must currently be a student** (high school or college) to enter. If he is not, do not submit.
- **Fee:** free. **KYC:** none to enter.

## Required items (from the official overview)
| Requirement | Ours | Status |
|---|---|---|
| Public code repository | `mogzz2008/right-bin-nyc` (local git, ready) | ⏳ push on OK |
| Demo video, 2–3 min max, YouTube or Vimeo | `demo.mp4` (2:01, 1280×720, narrated; captured from the real app) | ⏳ upload on OK |
| Written description: what it does, how it was built, what's next | below | ✅ |
| Theme only: one paragraph on the waste problem + how you'd measure it | below | ✅ |
| Working project | static site, 56/56 tests, 34/34 browser checks | ✅ |

Video note: the narration is a synthetic TTS voice. Arbiter's rules don't prohibit that. If Mohammad would rather use his own voice, the timed script is in `video/script.json`.

## Exact steps to submit (after Mohammad's OK)
1. `cd /workspace/fast-entry-1 && gh repo create mogzz2008/right-bin-nyc --public --source . --push` (or create the repo on github.com and `git push`).
2. GitHub → Settings → Pages → Deploy from branch `main`, folder `/` (root). Live URL: `https://mogzz2008.github.io/right-bin-nyc/`.
3. Upload `demo.mp4` to YouTube as **Public**. Title: "Right Bin NYC – Arbiter Hacks V1 (Rethinking Waste)".
4. On https://arbiter-hacks-v1.devpost.com/, click **Join hackathon** (pick **Theme Track**), then **Enter a submission**, paste the fields below, and add the repo, video and live links plus screenshots from `docs/screenshots/`.
5. Submit before **Sun Dec 20, 9:00 PM PST (Mon Dec 21, 12:00 AM EST)**.

---

## Paste-ready Devpost fields

**Project name:** Right Bin NYC

**Tagline (elevator pitch):** Sort it right, measure it, fix your building: DSNY-accurate sorting answers, real district data, and a 2-minute bin audit that prints a sign for your building's own top mistakes.

**Track:** Theme Track: Rethinking Waste

**Theme paragraph (the waste problem + how we'd measure it):**
New York City now requires every resident to sort waste four ways, and since April 1, 2025, building owners can be fined if compostable material isn't separated. Yet in my district, Elmhurst/Corona in Queens (Community District 4), only **20.2%** of the 60,790 tons DSNY collected in the last 12 months stayed out of the trash. That ranks #31 of 59 districts. The rules are genuinely confusing: cartons go with plastic, not paper; lightly soiled pizza boxes are paper but greasy ones are compost; lithium batteries are illegal in any curbside bin. Most buildings never find out which mistakes their residents actually make. Right Bin NYC targets **misplaced items at the building level**, which is where sorting actually happens. **How we'd measure it:**
1. **Primary:** the misplaced-item rate from repeated 2-minute bin audits, comparing a baseline with audits 30 and 60 days after the building posts the auto-generated "top 3 mistakes" sign. The app stores before/after results and exports them to CSV.
2. **Outcome:** the district's monthly diversion rate and compost tonnage from DSNY's public tonnage feed, which the app already ingests.
3. **Safety:** the number of batteries and e-waste items found in trash or recycling audits. The target is zero.

**What it does:**
- **Sort it.** Search 94 items (314 aliases, typo-tolerant, works offline) and get the right bin, the reason, and a link to the exact official DSNY page. Items whose bin depends on their condition (pizza boxes) show both rules. Items people often get wrong carry a warning like "this does NOT go in Mixed Paper."
- **My district.** Real DSNY Monthly Tonnage for all 59 community districts (Jan 2023 to Oct 2026, NYC Open Data). It shows the trailing-12-month diversion rate, the citywide rank, a 24-month trend, compost growth (Elmhurst: +46% year over year), and the tons that would leave the trash if the district matched the top district (Elmhurst: about 7,948 t/yr).
- **Bin audit.** A super or resident opens one bin and taps what they see. The app gives the percentage of items in the wrong bin, a letter grade, and hazard flags that list batteries and e-waste first. It saves each audit and compares it with the first one, prints a one-page sign with that building's top 3 mistakes, and exports CSV.
- **Sort Sprint.** A 10-question game weighted toward the tricky items, for kids, roommates and tenant meetings.

**How we built it:**
- Plain HTML, CSS and ES modules. No framework, no build step and zero runtime dependencies, so it loads fast on old phones and can be hosted free on GitHub Pages.
- The rules table was transcribed by hand from DSNY's official pages and checked on Nov 27, 2026. Every item cites its source page, and spot-check tests pin the tricky rules to the DSNY wording.
- `tools/build-data.mjs` compiles the raw NYC Open Data export (2,714 rows) into a compact district dataset. Organics include residential, school, leaf, Christmas-tree and other organics.
- Search uses tokenizing, light stemming, prefix matching and bounded edit distance, so "styrofom" finds foam and "lithum battery" finds lithium-ion.
- Quality:
  - 56 unit and data tests (`node --test`), including a test that rebuilds the dataset from the raw export, plus ESLint with 0 warnings.
  - 34 headless-Chrome end-to-end checks covering search, district switching, audit math, before/after comparison, the print view, CSV export, a full quiz round, keyboard tab navigation, mobile layout and zero console errors.
  - User-typed text is only rendered with `textContent`, and a QA check verifies that.

**Challenges:**
- DSNY's rules are spread across a dozen pages and sometimes depend on the item's condition, as with pizza boxes, paper plates and paint. We modeled those as grouped rules so users always see both sides.
- Tonnage per district varies hugely in absolute size, so we compare rates and trailing 12-month windows rather than raw tons.

**What's next:**
- Pilot with 3 Elmhurst/Corona buildings: a baseline audit, the sign, then 30- and 60-day re-audits. Publish the measured change.
- Spanish, Chinese and Bengali signage reviewed by native speakers. CD 4 is one of the most linguistically diverse districts in the U.S.
- A shared audit link so a block association can pool results across buildings.
- An optional photo lookup that runs on-device.

**Built with:** javascript, html5, css3, nyc-open-data, node.js, puppeteer, eslint, github-pages

**Links:**
- Repo: https://github.com/mogzz2008/right-bin-nyc (after push)
- Live: https://mogzz2008.github.io/right-bin-nyc/ (after Pages)
- Video: YouTube link (after upload)
