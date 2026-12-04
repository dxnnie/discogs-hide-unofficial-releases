# Discogs: Hide Unofficial Releases

Userscript to hide releases marked as **Unofficial Release** in the versions list of a Discogs Master page.

[![Install from Greasy Fork](https://img.shields.io/badge/Install%20from-Greasy%20Fork-670000?style=for-the-badge)](https://update.greasyfork.org/scripts/608840/Discogs%3A%20Hide%20Unofficial%20Releases.user.js)

## Installation

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension.
2. Click the **Install from Greasy Fork** button above (or visit the [Greasy Fork script page](https://greasyfork.org/en/scripts/608840-discogs-hide-unofficial-releases) / [raw GitHub file](https://raw.githubusercontent.com/dxnnie/discogs-hide-unofficial-releases/main/discogs-hide-unofficial.user.js)).
3. Confirm the installation in Tampermonkey.
4. Open or reload a Discogs Master page.

## What It Does

- Runs only on `https://www.discogs.com/master/*` URLs.
- Looks for the **Versions** section and inspects the text of each row containing a release link.
- Hides the row when that version's format contains the exact text `Unofficial Release`.
- Displays a counter and a toggle button once at least one version has been hidden.
- Lets you temporarily show hidden versions or hide them again.
- Processes releases in small non-blocking batches and updates the counter progressively without blocking the page during the initial scan.
- Watches for list changes and processes newly added releases without rescanning the entire section when native filters change.

The counter reflects the versions currently loaded in the list, not necessarily all versions of the Master at once. The script only modifies how the page is displayed in your browser. It does not change data on Discogs, makes no additional requests, and does not require an API key.

## Limitations

Detection relies on the text and HTML structure rendered by Discogs. If the site changes the markup of the **Versions** section or how formats are displayed, the userscript may need updates. Only versions whose row contains the exact string `Unofficial Release` are filtered; terms in reviews, notes, or elsewhere are not used as criteria.

## Suggestions and Contributions

Suggestions, bug reports, and improvements are welcome. You can open an [issue](https://github.com/dxnnie/discogs-hide-unofficial-releases/issues) to share an idea or report a problem. Contributions via pull request are also welcome; for larger changes, please open an issue first to align on the approach.

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for the full text.
