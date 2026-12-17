# Cube timer

A speedcubing timer for all 17 WCA events, built to be as simple as csTimer but easier on the eyes: giant high-contrast digits, a yellow scramble band, and nothing on screen you don't need while solving.

**Open it:** https://puseca.com/timer/

It runs in any modern browser and installs as an app (Chrome or Edge: the **Install app** button in the top bar, or the install icon in the address bar). Once it has been opened, it works offline.

**Windows desktop app:** download it from [Releases](https://github.com/puseca25/cube-timer/releases/latest).
- `Cube-timer-<version>-portable.exe` is one file: double-click it, nothing gets installed. Your solves are kept in a `Cube timer data` folder next to the exe, so the app and your times travel together (a USB stick, a synced folder).
- `Cube-timer-<version>-x64.zip` is the same app unpacked; run `Cube timer.exe` inside it.
- The desktop app talks to the GAN Smart Timer through **Windows' own Bluetooth**, with no browser involved, and works fully offline (fonts and scrambler are built in).
- It isn't code-signed, so the first time Windows SmartScreen may say "Windows protected your PC": choose **More info → Run anyway**.
- **It updates itself.** Every time it opens (and every 6 hours while it stays open) it checks for a new version and downloads it in the background. A small update to the timer usually applies within seconds of opening; a new version of the app itself shows **Restart to update** in the header, and if you carry on, it's in place the next time you open the app. **Settings → App updates** shows your version and has **Check now**. Version 1.0.0 doesn't update itself: download the latest version once by hand.

---

## Features

### Scrambles
- **Every WCA event**, picked from the menu in the top bar: 3x3, 2x2, 4x4, 5x5, 6x6, 7x7, 3x3 blindfolded, fewest moves, one-handed, Clock, Megaminx, Pyraminx, Skewb, Square-1, 4x4 and 5x5 blindfolded, and multi-blind.
- **Scrambles made the way the WCA regulations ask:** random-state for 2x2, 3x3, 4x4, Pyraminx, Skewb, Square-1 and Clock; 60, 80 and 100 random moves for 5x5, 6x6 and 7x7; the standard seven-line scramble for Megaminx. Blindfolded scrambles also turn the cube to a random orientation, and states that are too few moves from solved are thrown out.
- The scramble engine runs in the background and keeps the next scrambles ready. Most appear instantly; the first 4x4 or Square-1 scramble can take a second or two, and a fewest-moves scramble several seconds.
- A **picture of the scrambled puzzle** sits beside every scramble, so you can check yours before you solve. Click it for a bigger one, with how to hold the puzzle while you scramble.
- **Next** skips to a new scramble (or press `N`), and **Copy** copies the scramble text.
- If the scramble engine can't load, cubes fall back to random-move scrambles, and the app tells you so on hover.

### Inspection
- **WCA-style 15-second inspection**, which you can turn on or off with the switch in the top bar.
- The countdown is shown in large digits and turns red after 12 seconds.
- **Optional beeps** at 8 and 12 seconds, like a judge calling time.
- Penalties are applied automatically: starting after 15 seconds gives **+2**, after 17 seconds gives **DNF**.
- `Esc` cancels inspection.
- Blindfolded events and fewest moves have no inspection, as in the regulations.

### The timer
- **Hold Space (or touch and hold the screen) until the digits turn green, then let go to start.** Any key or a touch stops the timer.
- **Hold time** can be instant, 0.3 s or 0.55 s (stackmat-like).
- Times are taken from the moment of the key or touch event itself, not from the next screen refresh, so they aren't affected by frame timing.
- Singles are shown to the hundredth and **truncated, as the WCA does**. Averages are rounded. From 10 minutes up, results are shown to the second.
- **While solving, show** the full running time, seconds only, or nothing (Settings).
- While the timer runs, everything except the time disappears.
- Works with a keyboard, a mouse or a touch screen, and on phones and tablets.

### Fewest moves and multi-blind
- **Fewest moves:** start the 60-minute clock, find a solution and type it in. The app **checks that it solves the cube and counts the moves** (wide turns count 1, rotations 0). If it doesn't solve, you can fix it or take a DNF. Results are in moves, and your solution is saved with the solve.
- **Multi-blind:** choose 2 to 60 cubes and get a numbered scramble and picture for each. The time limit is 10 minutes a cube, up to 60. Stop the timer, enter how many you solved, and it works out the points, including the DNF rules. Results rank by points, then time.

### GAN Smart Timer (Bluetooth)
- **Connects to a GAN Smart Timer** over Bluetooth, and the timer itself times every solve, to the millisecond.
- The display follows the timer: red while your hands are on it, green when it's ready, running when you lift your hands. The result lands in your list the moment you stop it.
- Space or a tap still starts inspection, and inspection penalties still apply.
- `Esc` throws away a solve in progress. If the timer disconnects mid-solve, the keyboard takes over so the solve isn't lost.
- **Reconnects by itself** when the timer wakes up or comes back in range.
- Works in **Chrome and Edge** on Windows, macOS, Android and ChromeOS. Firefox and Safari have no Web Bluetooth.
- In the **Windows desktop app**, a small native helper (`gan-bridge.exe`, 11 KB) talks to the timer through Windows' Bluetooth LE stack instead of the browser. It only listens and never writes to the timer. The same helper runs in the Claude desktop app.

### Results and statistics
- **Current and best** single, **ao5, ao12 and ao100**, plus solve count and mean. 6x6, 7x7, blindfolded and fewest moves also show the **mean of 3** that the WCA uses.
- Averages are **WCA-style trimmed**: the fastest and slowest 5% are dropped, and an average with more DNFs than it can drop is a DNF.
- A **solve list**, newest first, with the rolling ao5 and ao12 beside each solve. Your best single and best averages are highlighted.
- The list shows 100 solves at a time; **Show more** loads the rest.
- **Penalties after the fact:** OK, +2 or DNF on the last solve (or press `2` or `D`).
- Click any solve to see its **date, time and scramble**, and to change its penalty or delete it.
- **Delete with undo** (`Delete` or `Backspace` removes the last solve, and the toast offers Undo).
- **Quick ao5 and ao12** under the timer.

### Personal bests (the exciting part)
- **New best single, ao5, ao12 or ao100?** The time turns blue, a banner pops up showing the old and new best, and a short chime plays.
- **Focus mode** (switch in the top bar) turns the celebrations off when you just want to grind.

### Sessions
- **Each event has its own session.** Pick an event and you're back in the session you last used for it.
- Want more than one for an event (warm-up, a new method…)? Create, rename and delete them under **Sessions**. A second menu appears in the top bar when an event has more than one.
- Sessions from before events existed are matched to an event by name; you can change it under **Sessions**.
- Each session has its own statistics. Competition rounds go to their own "Competition" session, so they never mix with practice.

### Competition simulator
Press **Competition** to sit an official-style round:
- **Pick any event, and the round follows its WCA format:** average of 5 for most, mean of 3 for 6x6, 7x7 and fewest moves, best of 5 for 3x3 blindfolded, best of 3 for 4x4 and 5x5 blindfolded, and one attempt for multi-blind.
- **A whole competition, not just one round.** You compete against a simulated field sized to the event (around 48 for 3x3 at a local competition, fewer for 6x6 or the blindfolded events). Pick a local, regional, national or world championship: each step up is bigger and faster. As at a WCA competition there are up to four rounds, at least a quarter of the field goes out each time, and only the top N advance. A **psych sheet** seeds you by your practice average before the first round.
- **Cutoffs and time limits:** slower events have a first-round cutoff (beat it in your first attempts to get the rest), and a solve that reaches the time limit becomes a DNF.
- **Results after every round:** a ranked table with who goes through, your place, and what the last place through had. Make the final and you get a podium finish (or a win). If you leave part way, your next round waits for you that day.
- **The scrambler brings your cube:** a short wait between attempts (you can turn the waits off).
- **Scramble your own cube** with the scramble shown, then press Space. The judge asks **"Are you ready?"**
- **Blindfolded:** no inspection, and memorising counts. **Fewest moves:** 60 minutes on the clock, with a call at five to go.
- **No countdown on screen,** like a real competition: the judge calls **"Eight seconds"** and **"Twelve seconds"** out loud, and +2 and DNF still apply.
- **A stackmat-style 0.55 s hold** to start.
- **Check your result, then sign:** you can mark +2 or DNF before you sign with Space, and once signed it stays.
- **A paper scorecard** fills in by hand as you go, with the judge's initials and your signature.
- **The hall sound**, made live with Web Audio (no recordings): crowd chatter, nearby cubers turning and slapping their timers, chairs scraping, applause, and an announcer calling groups, scramblers and judges.
- A **hall noise slider** and switches for the announcer, the judge's voice and the waits.
- **A results screen** shows your result for that format, and how an average or mean compares with your practice average. A new best gets bigger applause.
- **Past rounds**: every round you've sat in that event, with the round, your place, its result and how it compared.
- **Works with the GAN Smart Timer:** with the timer connected, one Space press after scrambling starts inspection, and if you just use the timer the solve still counts.

### Your data
- **Saved instantly** in this browser, and it survives closing the tab or going offline.
- **Sync across devices with GitHub** (optional): in Settings, paste a GitHub token that has only the *gist* permission. Your solves and settings are kept in a **secret gist** on your account and appear on every device you connect with the same account.
  - Each device writes only its own new solves, so two devices solving at once don't overwrite each other.
  - Changes from other devices arrive within about 30 seconds, or straight away when you come back to the app or press **Sync now**.
  - The token stays in your browser and is only sent to GitHub.
- **Import from csTimer:** pick csTimer's export file in Settings. Each csTimer session becomes a session here with its event, and solves already imported are skipped, so importing twice is safe.
- **Export to csTimer's format:** a file download or a copy to the clipboard, which imports straight back into csTimer or into this app.

### App and look
- **Installs as an app** on Windows, macOS, Linux, ChromeOS and Android, and works **offline** after the first visit.
- **Portable:** nothing to install on the computer, and your data comes with you through GitHub sync. Every file is static, so the whole folder can also be hosted anywhere.
- **Light and dark** themes follow your system.
- **Big, high-contrast digits** (Inter Tight), a yellow scramble band, a monospaced scramble, and red, green and blue that each mean one thing: hold, go and personal best.
- Usable at any size, from a phone to a big monitor.

## Keys

| Key | What it does |
| --- | --- |
| `Space` | Hold until green, release to start. Any key stops. With inspection on, a press starts inspection. |
| `Esc` | Cancel inspection (or throw away a Bluetooth-timer solve in progress) |
| `2` | Toggle +2 on the last solve (in a competition: on the result you're about to sign) |
| `D` | Toggle DNF on the last solve (in a competition: on the result you're about to sign) |
| `Delete` | Delete the last solve (with undo) |
| `N` | Next scramble |

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole app: markup, styles and code in one file |
| `sw.js` | The service worker that makes the app work offline |
| `manifest.webmanifest`, `icons/` | What makes it installable, with its icon |
| `vendor/scrambler.js` | The scramble engine, built from cubing.js (license in `vendor/LICENSE-cubing.md`) |
| `scrambler/` | The scramble engine's source and build script: `npm ci`, then `npm run build` |
| `desktop/` | The Windows desktop app (Electron): `main.js`, `updater.js` (automatic updates), `preload.js`, `make-update.mjs` (builds the update feed), and `bridge/` with the native Bluetooth helper's C# source |

### Building the desktop app

In `desktop/`, on Windows with Node.js: `npm ci`, then `npm run dist`. That copies the page in, bundles the fonts, compiles `gan-bridge.exe` with the C# compiler built into Windows, and writes the portable exe and the zip to `desktop/dist/`. Build from a short folder path (for example `C:\ct`): the installer tool used for the portable exe can't handle very long paths.

### Releasing an update

The desktop app reads `https://puseca.com/timer/desktop/update.json`. It lists the version, the SHA-256 and size of every file of the page, and (for a new app) the download links of the portable exe and the zip. The app only uses a file whose checksum matches.

- **Page-only update** (timer, scrambles, competition, anything in `index.html` or `vendor/`): raise `version` in `desktop/package.json`, then in `desktop/` run `npm run sync` and `node make-update.mjs --notes "What changed"`. Copy what's in `desktop/update/` to `timer/desktop/` on the site and deploy it. Apps open within a few seconds of it, or at their next launch. It keeps the app part of the live feed, and the page says which app it needs (`minShell`), so an older app never loads a page it can't run.
- **New app** (anything in `main.js`, `updater.js`, `preload.js`, the Bluetooth helper or Electron itself): raise `version`, run `npm run dist`, then `node make-update.mjs --shell --notes "What changed"`. Upload `dist/Cube-timer-<version>-portable.exe` and `dist/Cube-timer-<version>-x64.zip` to the GitHub release `v<version>` **first**, then deploy `desktop/update/` as above. A portable exe swaps itself for the new one when the app closes; the zip build copies the new files over its folder after it closes. If the app's folder can't be written to, it says so and points to the download page.

## Credits

Scrambles and puzzle pictures are built on [cubing.js](https://js.cubing.net) (MPL-2.0). The GAN Smart Timer's Bluetooth messages are decoded as documented by [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth).
