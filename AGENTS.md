# Working on ParcelPilot

## Start here

- Read PROJECT_CONTEXT.md and README.md. Check the working directory and `git status -sb`. Preserve local changes.
- Keep private history, hosting configuration and credentials outside the public repository. Never merge old deployment branches or publish private tags. Use only synthetic profiles and test fixtures.
- After testing each requested change, publish the reviewed source to Highfivery/ParcelPilot on main and the matching dist tree to the existing GitHub Pages site on gh-pages. The maintainer has approved both steps for future releases unless they request a hold. Follow docs/RELEASE.md and verify the live result. Ask separately before changing visibility or hosting destinations.

## Implementation

- Edit deployable source directly under dist. Keep the app buildless, offline-capable and dependency-free. Retain the classic script order in index.html. Watch for global name collisions. Follow adjacent code style and avoid unrelated formatting.
- Extend the feature file that owns a calculation or view. Reuse shared functions, delegated actions, the unified player editor, dialogs, charts and SVG icons. Escape user text with esc when constructing HTML. Keep editable controls stable during patch updates.
- Use the existing violet palette, theme variables, rarity colors, illustrations and motion preferences. Scope feature CSS. Inspect the whole page on small and large screens, including long names, empty states, keyboard focus, chart labels, touch targets and open sheets.
- Distinguish elapsed time from local calendar dates, logged time from estimates, and received cash from available and lifetime rent. Verify current official game rules before changing assumptions. Do not couple the app to private game endpoints.

## Data and privacy

- Maintain parcelpilot-2 and the legacy fallback. Never reset storage to fix a parse failure. Treat production browser data as read-only during development. Use synthetic fixtures in an isolated profile. Do not upload screenshots or commit player exports, tokens, backup folders or local test artifacts.
- For persistent fields update defaults, lazy initialization, validators, import and export, historical handling and regression coverage. Exercise version 2 single-player and version 3 multi-player restores with duplicate names. Keep tracked players separate from independent profiles.
- Review all staged paths, file content and commit metadata before any external transfer. Never use an archive of the whole workspace for deployment.

## Before finishing

- Add regression cases alongside meaningful changes. Review and run version-assets.py after application asset edits. It rewrites dist/index.html. Inspect the diff, run `npm run check`, `git diff --check` and `git diff --cached --check`.
- Exercise affected routes in a browser with both themes and real navigation, refresh, Back and Forward. Check console errors and backup round trips before any release. A model render does not verify layout.
- Update PROJECT_CONTEXT.md, README.md and CHANGELOG.md when their facts change. Separate local work from verified deployed versions. Report any checks that could not run.
