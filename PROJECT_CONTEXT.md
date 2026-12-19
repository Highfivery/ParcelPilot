# ParcelPilot project context

ParcelPilot is a browser-based Atlas Earth companion. It records observations, estimates rent, tracks spending and compares strategies. Actions log decisions made in the game. They do not buy anything, request money, or access an Atlas Earth account. See README.md for first launch and profile transfer.

The public GitHub Pages site uses the `/ParcelPilot/` project path. Keep asset URLs relative and navigation hash-based. The local release command publishes the committed dist tree to gh-pages. The empty dist/.nojekyll file disables Jekyll processing. See docs/RELEASE.md for the release steps.

## Execution and file ownership

`dist/index.html` provides the sidebar, header, main view, dialog, toast and script order. The 19 classic scripts share the page's global lexical scope. Definitions can refer to later scripts when invoked after initialization. Moving calls to module scope, renaming globals or adding defer/async can break startup. Application state lives in memory and browser storage. There is no server calculation or build step.

| Source in dist | Responsibility |
| --- | --- |
| app.js | Startup, defaults, storage, rate constants, annual rent, wallet pace, overview, Labs shell, delegated actions, routes and rendering |
| interface.js, art.js | Dialog stack, settings, player picker, activity feed, icons, illustrations and reusable form elements |
| portfolio.js, payouts.js | Live balances and rates, transaction ledger, incremental attribution, conversions, pending and received payouts |
| boosts.js | Queue, intervals, overlays, boost history, active stack, logged estimates and forecast overrides |
| goals.js, income.js | Objectives and next steps, purchase sequencing, rewards by source, savings pace |
| membership.js, season.js | Explorer Club, plan fees, store offers, pass payments, monthly levels, premium versus free rewards |
| lab.js, plots.js | Spending plans, payback, allocation, purchase previews, tier endpoints and recovery quantities |
| player-stats.js, scan.js | Shared stats editor, timed corrections, scheduled rent readings and local pixel recognition |
| insights.js, analytics.js | Readings, daily aggregation, check-ins, notifications, Performance charts, calendar, records, ranges, comparisons and CSV |
| reports.js | Monthly report, data health, accuracy, rent waterfall, waiting cost, profitability, events and renewal analysis |
| leaderboard.js | Rival snapshots, cropped screenshot alignment, ranking, comparisons, inferred boosts and overtake estimates |
| backups.js | Profile validation, export, append-only restoration, automatic folder writes and permissions |

Styles load as style.css, interface.css, polish.css, insights.css, analytics.css, season.css and reports.css. Preserve the cascade. The root data-theme attribute selects Light or Dark. Auto evaluates the OS preference at render time. Keep the violet gradients, custom parcel artwork, rarity colors, compact cards, accessible labels, reduced-motion behavior and responsive navigation. Review the complete page after changing a grid or shared selector.

## Navigation and updates

`readRoute()` maps hashes to a numeric page, Lab flags or reportTab. `render()` initializes missing fields, accrues rent, captures the latest rate, updates the theme, nav, heading and view, then normally saves and calls `syncRoute()`. Inline edits use `patch()` to preserve focus. Actions use data-act and fields use data-field. The history listener closes the active dialog before rerendering. A storage listener handles changes from other tabs. There are six primary navigation buttons, 12 page renderers and 18 direct routes.

| Destination | Hashes |
| --- | --- |
| Overview, plan, tiers | #overview, #plan, #tiers |
| Labs | #packs, #subscriptions, #plots |
| Activity | #activity, #purchases, #withdrawals, #income |
| Measurement and challenges | #performance, #today, #challenges |
| Reports | #reports, #health, #events, #renewals, #leaderboard |

The empty hash and unknown hashes select Overview. Explorer Club simulations live under #subscriptions. Subscription performance is #renewals. Leaderboard is a Reports tab. Main navigation and browser history both need coverage.

## Storage contract

- `parcelpilot-2` is JSON shaped as `{active, users}`. The active index identifies the profile referenced by `s`. Each user needs a name and logs array. Startup checks the envelope. If the primary key is absent, the app merges legacy `pilot-v1` fields into its starting profile. Unreadable data sets storageBlocked. Never clear the key as an error recovery step.
- A fresh origin starts with a blank Player 1 profile. Existing saved profiles take priority. Never seed personal values in code, documentation, fixtures or issues.
- Profile holdings are c, r, e, l and b for the four rarity counts and badges. ab and d hold Bucks and diamonds. cash is current rent, total is lifetime rent. stamp and anchor track accrual and baseline timing. nextReading can hold a scheduled balance update. readings hold timed measurements and the annual forecast at capture, capped at 4,000 rows. rentRates and rateArchive track rate history.
- logs record cash purchases including membership and pass entries. assets record acquired items, source index, cost, apply and debit flags. converted records rent exchanges. payouts include payment and deduction state. income records Bucks by source. checks hold local date, wallet balance, used and optional timestamp. boosts retain original log times. events describe plans. members, seasons and offers store subscription and store settings.
- goal and focus drive passport, monthly rent, land growth, spending recovery, withdrawal or combined growth and withdrawal plans. Forecast source, schedule, lab overrides, chart selections, alerts, theme and motion are profile-specific. View-only controls such as reportTab and the analytics dash object are separate.
- rivals belong to one user. Each rival has a case-insensitively unique name, latest snapshot and optional past array. Snapshots store counts, passport percentage, nullable lifetime total and timestamp. Images stay local and are not saved in the player history. Count and passport percentage are different observations.
- Manual export uses version 2 for one profile or version 3 for all players. readPlayer delegates to feature validators. Restore reviews files up to 20,000,000 bytes, appends players and numbers duplicate names. Validate assumptions about optional fields by round-tripping. Folder access is separate from JSON. The `parcelpilot-folder` key refers to an IndexedDB handle in `parcelpilot-folders`, store `handles`, key `auto`. Automatic backup updates one file per local day per folder connection. Notification state uses `pp-alerts-` plus the active index.

## Calculation reference

These are v42 model assumptions. Verify external rules and prices before changing them.

- Base dollars per second equal `(11c + 16r + 22e + 44l + 15.8 × simulated parcels) × 10⁻¹⁰`. Expected rarity probabilities are 50%, 30%, 15%, 5%. Existing holdings use recorded counts. Badges at 1, 11, 31, 61 and 101 each add five percentage points.
- The regular multiplier applies to the entire post-purchase portfolio. Inclusive caps 150, 220, 290, 365, 435, 545, 625, 730, 875, 1100, 1500 and unlimited correspond to 30, 20, 15, 12, 10, 8, 7, 6, 5, 4, 3 and 2 times. Check 435 → 436 and 60 → 61 badges. Standard land costs 100 AB and badges 200 AB.
- rentYear uses H = 365 × daily boosted hours and E = min(H, 12 × monthly event hours). Multiply the passport-adjusted per-second base by 3600 × (8760 − H + (H − E) × regular multiplier + 50 × E). Annual comparisons scale by 1/365, 7/365 and 1/12. The live ticker accrues elapsed milliseconds against rate history and actual intervals.
- boostQueue sorts by start and pushes the next ad to the tail without extending its duration twice. spans merges intervals and applies 50× overlays only during actual boosted time. A planned event alone contributes nothing. Example ads at 12:27 and 12:38 expire at 14:27. Stack capacity is six hours or eight with active Explorer Club. Each event has its own start/end clock. Duration may be unknown.
- The logged schedule measures elapsed coverage over up to seven days with a one-day minimum denominator. Queued future time is excluded. Overview uses logged figures even when the global forecast is custom. Lab overrides stay independent. Preserve local calendar boundaries and timestamp arithmetic across daylight saving changes.
- Wallet pace uses elapsed time between checks, balance change plus spending minus purchased and converted Bucks. Per date the larger of recorded asset spending and manually entered spending is used. Without check-in history earnedPace falls back to seven-day logged rewards divided by seven. Waiting comparisons stop crediting early rent once free saving catches up.
- Realized net cash equals received payouts minus purchase spend. Estimated value also includes pending payouts and current rent. Reinvestment stays separate. A redemption starts at five whole dollars and never lowers lifetime rent. The exchange form defaults to 25 AB per dollar. Profit projections account for recurring fees, whole-dollar eligibility and exclude pending payments. Pack attribution measures incremental changes.
- Accuracy uses the sum of absolute interval errors, divided by measured gain and subtracted from one with a zero floor. Corrections or insufficient history suppress the score. Rival pace needs 24 hours and nondecreasing readings. Inferred boost ranges require 24 hours of eligible unchanged holdings and passport. Overtakes require a closing gap and a usable pace.

## Risks and future work

The v42 scripts share globals, action names and CSS. The existing test harness loads scripts as text and stops before browser startup. Keep its order synchronized with index.html. It cannot catch visual regressions or browser permission failures. Screenshot sampling depends on layout and recognizable glyphs. Preserve editable review and mismatched-name warnings. Notifications and folder saves rely on an open app and browser support. Different origins never share localStorage.

Future ideas include multi-tier planning, uncertainty ranges and backtesting, longer-term attribution, leaderboard growth history, more screenshot layouts, stronger offline support and optional synchronization. No game API is required. Research official terms before considering integrations. Never collect game credentials or depend on undocumented private endpoints.
