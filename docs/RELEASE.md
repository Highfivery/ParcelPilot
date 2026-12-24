# Release checklist

## Publish source

1. Review the changes, file list and author metadata. Keep player data, private hosting manifests, credentials and screenshots out of Git. Never merge private deployment history into public branches or push private tags.
2. Refresh asset hashes with `python3 version-assets.py` after changes in dist. Review dist/index.html and dist/sw.js. Run `npm run check`, `git diff --check` and `git diff --cached --check`.
3. Run `npm run dev`. Use an isolated browser profile to test desktop and mobile widths, both themes, navigation, direct links, refresh, Back and Forward. Check the console and verify backup round trips with synthetic profiles.
4. The maintainer has approved routine releases to Highfivery/ParcelPilot. After testing, publish the reviewed source to main and the matching static app to gh-pages unless the maintainer requests a hold. Keep the existing visibility and hosting destination.

## Publish to GitHub Pages

1. Run `npm run build` locally. Review any refreshed asset fingerprints, commit on `main` and push the reviewed source. A push to main leaves the site unchanged.
2. Run `npm run deploy` from the clean public checkout. It repeats the local build and tests, fetches the existing gh-pages branch from origin and pushes only the committed dist tree when it changes. The command requires Git write access to origin. If using the GitHub connector, verify the same tree hashes and check both branch heads before updating them.
3. Keep Settings → Pages set to **Deploy from a branch**, `gh-pages`, `/ (root)`. GitHub runs its built-in Pages deployment. Check [deployment status](https://github.com/Highfivery/ParcelPilot/actions), then visit [the public app](https://highfivery.github.io/ParcelPilot/) and refresh [Overview](https://highfivery.github.io/ParcelPilot/#overview). Check styles, navigation and browser errors.
4. In an isolated browser, verify **Settings → Available offline**, then reload a deep link offline. Check standalone launch and update behavior on a supported device when available.

## Other hosting

Serve only the contents of dist on a dedicated origin. Never upload a workspace archive, data folder or Git directory. Hosting configuration belongs in the deployment environment.

For an existing private Sites deployment, open its authenticated private source checkout separately. Verify its project ID, audience and current version. Copy only the reviewed static assets, retaining its original hosting manifest and private history. Use the official Sites workflow with a fresh credential passed over hidden stdin. Confirm the archive, source revision, owner-only audience and deployment status. Keep private identifiers and credentials out of the public repository.

A rollback changes application code. It does not restore browser data. Check storage compatibility before rolling back and keep a private backup.
