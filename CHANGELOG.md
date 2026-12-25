# Changelog

## Stocks vs. parcels

- Added an adjustable withdrawal goal forecast, cash and earnings charts, parcel payback and whole-portfolio boost effects.
- Added receipt-linked US stock and ETF tracking with fractional shares, dated updates, dividends, splits, fees and sales. Supported stocks can opt into daily closing prices without an account.
- Added independent comparisons from conversions and parcel purchases. Investment records travel with player backups and iCloud Drive exchange.

## Event end countdowns

- Added Game countdown to Add end date and Edit end date. A live event with an estimated end opens directly on the countdown. Enter the time remaining or paste the Event Ends line, adjust the observation time for screenshots and confirm the calculated end.

## Event end dates

- Added direct end date and time editing on upcoming, live and past event cards, with a shortcut for an event that just ended. The event planner now opens on the date fields. Game countdown entry remains available.

## Automatic 50× tracking

- Unified ad logging and applied saved 50× events to existing and queued time, including partial ads and events that happen while the app is closed.
- Added an already-started option, estimated end times, and live queue coverage. Corrections to saved events recalculate estimated balances since the last reading.
- Updated activity, history, reminders, daily progress, logged forecasts and missed earnings. Preserved older explicit boosts and backup compatibility.

## Upcoming events and leaderboard

- Added direct navigation, a live Overview countdown and a separate past events list for planned 50× boosts.
- Added differences versus the active profile, per-parcel ranking, snapshot age, fastest measured pace and projected overtakes.
- Expanded head-to-head comparisons with annual rent drivers, catch-up scenarios, recent growth, parcel mix and 30-, 90- and 365-day projections.

## Offline app updates

- Fixed older offline versions hiding the Mac folder recovery controls while another tab was open. Updated app files can activate as soon as the download passes verification.
- Added a direct update page for older installations and a reload prompt for future releases. Open editors stay in place until you reload.

## Mac folder recovery

- Fixed Check now and Reconnect folder repeating the same warning when a Mac file changed. Both actions now offer a choice between the folder and browser copies, with recovery for the copy replaced.
- Added feedback for canceled folder selection and denied access. Fixed a false conflict when saving during a folder write.

## iCloud Drive sync

- Added an optional Mac folder connection and iPhone Files exchange for all players. The Mac checks for updates while open. iPhone transfers require opening or saving a file.
- Added conflict review, one previous local copy for recovery and optional Apple Shortcuts instructions. Existing manual restores and daily backups remain separate.

## Installable web app

- Added standalone launch, home-screen icons and an install action in Settings.
- Added offline access to the app and its hash routes after an initial online visit. Updates wait for open windows to close. Player data and backup formats are unchanged.

## GitHub Pages

- Added local build and release commands. The release command tests the app and publishes the static files from `dist` to the gh-pages branch.

## Initial public source

- New installations start with an empty player. Existing browser data, legacy imports and backup formats are preserved.
- The tests use synthetic data. Local storage checks cover empty profiles, saved profiles, legacy data and invalid records.
- Local development includes automatic reload, syntax and asset checks, a Mac launcher and a dependency-free test suite.

## Earlier application milestones

Version numbers refer to the original application releases. The public Git history starts with the cleaned source.

| Version | Change |
| --- | --- |
| 42 | Added local player-name recognition and warnings when a screenshot name differs from the selected player |
| 41 | Leaderboard, screenshot reader, report styling and regression changes |
| 40 | Added leaderboard.js and connected imports and backups |
| 37 | Added reports.js and reports.css |
| 33 | Added season.js and season.css |
| 32 | Added analytics.js and analytics.css |
| 30 | Added player-stats.js |
| 29 | Added scan.js |
| 28 | Added backups.js |
| 19 | Added insights.js and insights.css |
| 18 | Added test-model.cjs and polish.css |
| 15 | Added plots.js |
| 13 | Added version-assets.py |
| 8 | Added shared interface script and styles |
| 7 | Added lab.js |
| 6 | Added boosts, goals and membership scripts |
| 5 | Added income and portfolio scripts |
| 4 | Added payouts.js |
| 2 | Replaced landscape.js with art.js |
| 1 | First saved shell, styles, scripts and hosting manifest on December 17, 2026 |
