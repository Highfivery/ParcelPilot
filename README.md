# ParcelPilot

[Open ParcelPilot on GitHub Pages](https://highfivery.github.io/ParcelPilot/)

ParcelPilot is a browser-based companion for Atlas Earth. Track a parcel portfolio, compare purchase strategies, record boosts and withdrawals, and review earnings over time. Calculations and screenshot recognition run locally. ParcelPilot does not sign in to the game or make purchases.

## Install and use offline

Open the [public app](https://highfivery.github.io/ParcelPilot/) online and choose **Settings → Install ParcelPilot**. Follow the browser prompt or the on-screen instructions. On iPhone or iPad, use Safari’s **Share → Add to Home Screen**.

Launch the installed app online once. Reopen **Settings** and look for **Available offline** before disconnecting. When **Update ready** appears, finish saving your edits and select **Reload ParcelPilot**. If an older version stays open, use [Update ParcelPilot](https://highfivery.github.io/ParcelPilot/update.html) in the same browser profile, then reload any other open app windows. Keep your site data to preserve local players. If your device clears site data, reconnect to download the app files and use a private backup to restore your players.

Back up your players before installing. Some devices give the installed app separate storage. If it opens with a blank player, restore your export there.

## Sync a Mac and iPhone through iCloud Drive

Use **Settings → iCloud Drive sync** on each device. Select a private folder, since the two files contain unencrypted player data. Save a separate backup on both devices before the first transfer. Sync replaces the entire player list, including history and settings. **Restore from backup** still adds separate copies.

1. In Chrome or Edge on your Mac, choose an empty folder in iCloud Drive. ParcelPilot writes `ParcelPilot-Mac.json`. Keep the browser tab open and visible to check for replies every 30 seconds. You can also use **Check now**.
2. On iPhone, tap **Open from Files** and select `ParcelPilot-Mac.json`. Check the players and saved time before accepting. If the phone has the latest data, save its copy first instead.
3. After editing on iPhone, tap **Save to Files**, choose **Save to Files** in the share sheet and save `ParcelPilot-iPhone.txt` in that same folder. Choose **Replace** for an existing reply. The text file contains JSON. If the share sheet is unavailable, move the download there with Files.
4. Allow time for iCloud Drive to deliver the file. The Mac accepts a reply based on its current revision automatically when no editor is open. If both copies changed, compare them and choose which to keep. Open the updated Mac file on the phone before your next session.

If the Mac file changed elsewhere, choose **Check now** or **Review Mac file**. If access expired, use **Reconnect folder** and select the same folder. Compare the players before choosing **Use folder copy** to load the Mac file or **Use browser copy** to keep this browser’s players and update the file. Close the comparison to leave both copies alone.

**Recover previous local copy** restores the most recent displaced copy, including a folder copy replaced from the browser. Disconnecting stops sync on this device and leaves the files in place. The Mac folder permission and daily automatic backups are separate.

The iPhone PWA needs user interaction to open and save files. The **Use Apple Shortcuts** section on the phone has optional setup instructions for a clipboard shortcut and a Share Sheet shortcut. Use only trusted shortcuts. Copying a backup places the full player list on the clipboard.

## Events and leaderboard

**Overview → Upcoming events** shows the next saved 50× boost and a live countdown. Choose **Plan event** to enter the local start and end date and time. You can leave the end blank. Under **Game countdown**, you can also select **Event already started**, set the start and enter the remaining time. ParcelPilot uses the schedule saved for the current player. There is no automatic event feed.

Log each ad once with **+1h · Log ad**. Active and queued boosts switch to 50× for the portion inside each saved event and resume the regular tier afterward. Unboosted gaps still earn 1×. If only the start is known, the app uses [Atlas Earth’s 32-hour estimate](https://atlasreality.helpshift.com/hc/en/3-atlas-earth/faq/39-why-do-ad-boosts-change-and-how-do-i-see-my-current-boost-rate/) or the next event start, whichever comes first. Select **Add end date** or **Edit end date** below an event’s dates. Choose **Game countdown** and enter the remaining time, for example `1D 4H 25M 4S`. For screenshots, set **When you saw the timer** to the capture time. Check the calculated local end and select **Save end date**. **Date & time** still accepts an exact end. For a finished event, expand **Past events**. The new end corrects coverage and estimated balances since your last game reading. To go back to an estimate, clear the end under **Edit event** and save. Older manual 50× entries remain available in History.

**Overview → Leaderboard** ranks the active profile and players you track manually or by screenshot. Choose **Compare with me** on any rival or **Head-to-head** to select two players. Desktop users can also open both pages from the sidebar.

- **Compare** explains differences in forecast rent by parcel count, rarity, passport and tier. If you trail, it models a purchase mix and tests whether more boost time alone could catch up.
- **Growth** compares lifetime readings, recent pace and snapshot history. Measured rates require at least 24 hours of nondecreasing readings. Each player’s history can span different dates.
- **Race** estimates when lifetime totals could cross. Switch between a shared forecast and measured rates to see how the outcome changes over 30, 90 or 365 days. Estimates assume constant rates and unchanged holdings.

## Stocks vs. parcels

Open [Investments](https://highfivery.github.io/ParcelPilot/#investments) from Overview. **Goal forecast** starts with your withdrawal target and a flat stock price. Change the budget, annual growth, conversion rate or boost schedule and try one, three, five or ten years. **Cash value** compares the stock including principal against extra rent. **Earnings only** compares the stock gain against that rent. The model applies tier changes to all holdings and assigns no resale value to land or unused Bucks.

- In **Activity → Withdrawals**, mark a payout received, then choose **Log investment**. Enter the amount invested including fees, US ticker, trade date and price per share. Split a payout across trades or leave part unallocated. One entry tracks one purchase through a full sale. For an intended partial sale, record the portions as separate entries.
- Choose **What if** for a simulation. **Compare stock** on a conversion or parcel-only purchase copies that decision as a separate scenario. Verify the equivalent rent budget and starting holdings, especially for prior purchases or promotional rates. Subsequent changes to the original game record leave the copy intact.
- **My tracker** keeps real investments separate from simulations. Enter prices, cumulative cash dividends, cumulative split factors and sales manually, even offline. Stock proceeds do not change game cash flow. Each comparison ends on its last observation date and uses a fixed rent estimate. Figures exclude taxes and dividend reinvestment.
- For supported stocks, choose **Look up starting close** in a simulation or enable **Automatically update daily prices** per entry. These actions request the ticker from [Public Markets](https://github.com/Pubmarks/datasets) via pubmarks.github.io without a key, account, player name or investment amount. Automatic updates check on the Investments screen, read up to 366 recent trading sessions and skip feeds over seven days old. Other stocks and ETFs use manual prices. Check corporate actions and prices against your records.

## Run locally

Use Node.js 22 or newer with npm. Python 3 is needed for the asset and syntax checks. No dependency installation, build step or API key is required.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000/) in your browser. On macOS you can also double-click Start.command. Keep the terminal open while using the app. Press Control-C to stop. The development server serves application files from dist and injects automatic reload in memory. Save forms before editing files.

Live reload skips offline caching. For an offline test, run `npm run build` and serve the unmodified files with `python3 -m http.server 3001 --bind 127.0.0.1 --directory dist`. Visit [the test origin](http://127.0.0.1:3001/), wait for **Available offline**, stop the server and reload.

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
