# News toolbar verification · 2026-12-09

The mobile collection UI now has one 44px toolbar row. Browse opens a dropdown;
Search & filter opens a native modal sheet with relevant fields, live counts,
reset/show results actions, and clear dismissal. The redundant Stories heading
is removed; all articles remain in initial HTML.

At 390×700 the first hardware headline moved from 417.7px to 323.0px. Both
hardware titles fit in a 375×600 viewport. See the before/after screenshots.
These are CSS viewport measurements; native iOS browser bars and the keyboard
were not simulated.

`check-toolbar-flow.js` is a headless Playwright CLI verification flow against a
locally built site at port 4321. Run from the repo root with `output/playwright/`
created. It checks 320/375/390/1280 layouts, dropdown navigation, modal focus and
close, search, intersecting filters, empty/reset states, Back restoration,
zero document reloads for internal navigation, and no-JS article visibility.
The dated counts describe the checked-in December 9 content fixture.

`local-browser-report.json` records all deterministic checks. `jev-review.json`
records the separate image review; its verdict does not replace the assertions.
Source text, IDs, slugs, citations, weekly picks and scheduled jobs are unchanged.

Technical validation belongs here. No routine task entry was added to the
social-content log.
