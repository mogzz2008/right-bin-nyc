# QA log: Right Bin NYC (Fri Nov 27, 2026, EST)

Three full passes were run. The final pass is the source of record.

| Check | Result |
|---|---|
| Unit + data tests (`npm test`) | **56/56 pass** (`docs/unit-test-output.txt`) |
| ESLint (`--max-warnings 0`) | **0 errors, 0 warnings** |
| Headless Chrome E2E (`npm run qa:browser`) | **34/34 pass**, 0 console errors (`docs/qa-browser-output.txt`); passed on two consecutive runs |
| Rule accuracy | Each tricky rule cross-checked against the DSNY page text fetched Nov 27, 2026 (cartons → MGP; paper cups → paper; lightly soiled vs. greasy pizza boxes; soft plastics, foam and ice-cream tubs → trash; lithium and e-waste → drop-off; alkaline → trash allowed; ink → trash; pet waste → trash) |
| Data integrity | 59 districts × 46 contiguous months (2023-01 to 2026-10). All values are finite and non-negative. The shipped data equals a rebuild from the raw export. |
| Security | All user text is rendered via `textContent`. The QA injects `<img onerror>` into the building name and confirms it renders as text. The one `innerHTML` use is a static SVG built from numbers. |
| Accessibility | ARIA tabs with arrow-key navigation, labeled inputs, `aria-live` results, focus-visible outlines, and color plus text labels for every bin |
| Mobile | 390×844 viewport: no horizontal overflow |
| Print | The print stylesheet shows only the 3-item sign (`docs/screenshots/04-sign-print.png`) |
| Video | `demo.mp4`: 2:01, 1280×720 H.264 + AAC. Real screen capture of the running app. Contact sheet reviewed: all 6 scenes match the narration. |

Bugs found and fixed during QA:
1. The pizza-box search hid the greasy variant. Fixed with grouped condition rules.
2. Fuzzy search was too loose ("battery" matched "butter" and "pottery"). Now the first letter must match, with edit distance 1 under 9 characters.
3. The audit grid re-rendered on every tap and lost its scroll position. Now only the tapped cell updates.
4. The sticky header could cover tapped cells. Fixed with `scroll-padding-top`.
5. The sign showed fewer than 3 items for clean bins. It now fills up with the city's tricky items.
