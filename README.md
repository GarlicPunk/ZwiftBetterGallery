# Zwift Better Gallery

A Tampermonkey userscript that adds a full-screen lightbox with **Next / Previous** buttons, keyboard navigation, full-resolution image lookup, and automatic filtering of `blank.png` placeholders on Zwift activity pages.

## Features

* **Gallery Lightbox:** Click an activity screenshot or video thumbnail to open a full-screen viewer instead of closing and reopening popups one at a time.
* **Next / Previous Navigation:** Cycle through activity media using the on-screen `<` and `>` buttons or the **Left Arrow** and **Right Arrow** keyboard keys.
* **Quick Close:** Exit the lightbox using the **×** button, clicking the dark backdrop, or pressing **Escape**.
* **Full-Size Media Resolution:** Checks parent links, `data-*` attributes, and `srcset` candidates first, and strips Zwift thumbnail size suffixes (such as `_256`) so full-resolution images load when available.
* **Placeholder Filtering:** Ignores small icons/avatars, data/blob URLs, and `/images/blank.png` placeholders so extra blank slides do not appear in the counter.
* **Single-Page App Support:** Watches dynamic DOM updates with a `MutationObserver` so media on Zwift activity pages is detected as it loads.

## Installation

1. Install **Tampermonkey** (or another compatible userscript manager) in your browser.
2. Open the Tampermonkey dashboard and click **Create a new script**.
3. Paste the userscript code (saved as `zwift-better-gallery.user.js`) into the editor.
4. Save with `Ctrl + S` (`Cmd + S` on Mac).
5. Reload your Zwift activity page (for example, `https://www.zwift.com/uk/activity/...`).

## Usage & Controls

* **Open Lightbox:** Click any activity image or video on the page.
* **Next Item:** Click `>` or press `ArrowRight`.
* **Previous Item:** Click `<` or press `ArrowLeft`.
* **Close Lightbox:** Click `×`, click outside the media, or press `Esc`.

## Troubleshooting

* **Script shows "This script hasn't run yet":** Confirm the script is enabled in Tampermonkey, uses `@match *://*.zwift.com/*` and `@run-at document-idle`, and do a full page reload (`Ctrl + R` / `Cmd + R`).
* **Extra blank item in counter:** Check the browser console log (`Zwift Lightbox items:`) to confirm `/images/blank.png` and non-activity images are excluded by `scanMedia()`.
