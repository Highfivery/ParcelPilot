# ParcelPilot

[Open ParcelPilot on GitHub Pages](https://highfivery.github.io/ParcelPilot/)

ParcelPilot is a browser-based companion for Atlas Earth. Track a parcel portfolio, compare purchase strategies, record boosts and withdrawals, and review earnings over time. Calculations and screenshot recognition run locally. ParcelPilot does not sign in to the game or make purchases.

## Run locally

Use Node.js 22 or newer with npm. Python 3 is needed for the asset and syntax checks. No dependency installation, build step or API key is required.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000/) in your browser. On macOS you can also double-click Start.command. Keep the terminal open while using the app. Press Control-C to stop. The development server serves application files from dist and injects automatic reload in memory. Save forms before editing files.

## Your data

A new installation starts with a blank **Player 1**. Use Settings → Manage players to rename it. Data belongs to the browser profile and origin you use. Changing the hostname, scheme, port or browser profile gives you separate storage.

The public app stores player data in your browser. Other sites on the same `highfivery.github.io` hostname share that browser storage. Use a dedicated origin for isolated storage.

1. Under **Settings → Backup & restore**, choose **Download all players** to save a JSON backup. Store the unencrypted file privately, outside the repository.
2. To move your data, open the destination, back up any existing players, then choose **Restore from backup**. Review names and totals before confirming. Imported profiles are appended. Matching names get a number.
3. Verify holdings, balances, history and tracked players after reloading. Keep the original backup. If using automatic backups, reconnect a private folder in each supported browser. Automatic saves require the app to be open.

Never attach real exports, account screenshots or personal information to a public issue or pull request.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Run the model suite and local integration tests on macOS or Linux |
| `npm run check` | Check JavaScript syntax and asset hashes, then run the tests |
| `npm run build` | Refresh asset fingerprints in dist/index.html and run checks locally |
| `npm run deploy` | Recheck a clean main checkout and push the static app to the configured gh-pages branch |

Read [project context](PROJECT_CONTEXT.md) for architecture, routes and calculation details. See the [changelog](CHANGELOG.md) for application milestones and [release checklist](docs/RELEASE.md) for publishing. The static application lives entirely in dist.
