# Cube timer

A speedcubing timer for the 3x3, built to be as simple as csTimer but easier on the eyes: giant high-contrast digits, a yellow scramble band, and nothing on screen you don't need while solving.

**Open it:** https://puseca.com/timer/

It runs in any modern browser and installs as an app (Chrome or Edge: the **Install app** button in the top bar, or the install icon in the address bar). Once it has been opened, it works offline.

**Windows desktop app:** download it from [Releases](https://github.com/puseca25/cube-timer/releases/latest).
- `Cube-timer-<version>-portable.exe` is one file: double-click it, nothing gets installed. Your solves are kept in a `Cube timer data` folder next to the exe, so the app and your times travel together (a USB stick, a synced folder).
- `Cube-timer-<version>-x64.zip` is the same app unpacked; run `Cube timer.exe` inside it.
- The desktop app talks to the GAN Smart Timer through **Windows' own Bluetooth**, with no browser involved, and works fully offline (fonts and scrambler are built in).
- It isn't code-signed, so the first time Windows SmartScreen may say "Windows protected your PC": choose **More info → Run anyway**.

---

## Features

### Scrambles
- **Random-state scrambles** made with the Kociemba two-phase solver (cubejs), the same kind of scramble the WCA uses. They are usually 16 to 22 moves.
- The scramble engine runs in the background, and three scrambles are ready ahead of time, so the next one appears instantly.
- A **preview net** of the scrambled cube sits beside the scramble, so you can check your cube before you solve.
- **Next** skips to a new scramble (or press `N`), and **Copy** copies the scramble text.
- If the solver can't load, the app falls back to a 25-move random-move scramble and tells you so on hover.

### Inspection
- **WCA-style 15-second inspection**, which you can turn on or off with the switch in the top bar.
- The countdown is shown in large digits and turns red after 12 seconds.
- **Optional beeps** at 8 and 12 seconds, like a judge calling time.
- Penalties are applied automatically: starting after 15 seconds gives **+2**, after 17 seconds gives **DNF**.
- `Esc` cancels inspection.

### The timer
- **Hold Space (or touch and hold the screen) until the digits turn green, then let go to start.** Any key or a touch stops the timer.
- **Hold time** can be instant, 0.3 s or 0.55 s (stackmat-like).
- Times are taken from the moment of the key or touch event itself, not from the next screen refresh, so they aren't affected by frame timing.
- Singles are shown to the hundredth and **truncated, as the WCA does**. Averages are rounded.
- **While solving, show** the full running time, seconds only, or nothing (Settings).
- While the timer runs, everything except the time disappears.
- Works with a keyboard, a mouse or a touch screen, and on phones and tablets.

### GAN Smart Timer (Bluetooth)
- **Connects to a GAN Smart Timer** over Bluetooth, and the timer itself times every solve, to the millisecond.
- The display follows the timer: red while your hands are on it, green when it's ready, running when you lift your hands. The result lands in your list the moment you stop it.
- Space or a tap still starts inspection, and inspection penalties still apply.
- `Esc` throws away a solve in progress. If the timer disconnects mid-solve, the keyboard takes over so the solve isn't lost.
- **Reconnects by itself** when the timer wakes up or comes back in range.
- Works in **Chrome and Edge** on Windows, macOS, Android and ChromeOS. Firefox and Safari have no Web Bluetooth.
- In the **Windows desktop app**, a small native helper (`gan-bridge.exe`, 11 KB) talks to the timer through Windows' Bluetooth LE stack instead of the browser. It only listens and never writes to the timer. The same helper runs in the Claude desktop app.

### Results and statistics
- **Current and best** single, **ao5, ao12 and ao100**, plus solve count and mean.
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
- Keep separate **sessions** (3x3, one-handed, warm-up…), and switch between them from the menu in the top bar.
- Create, rename and delete sessions under **Sessions**.
- Each session has its own statistics. Competition rounds go to their own "Competition" session, so they never mix with practice.

### Competition simulator
Press **Competition** to sit an official-style round:
- **Average of 5**, scored like a WCA round. Rounds advance from First round to Second round, Semi-final and Final, with a random group number.
- **The scrambler brings your cube:** a short wait between attempts (you can turn the waits off).
- **Scramble your own cube** with the scramble shown, then press Space. The judge asks **"Are you ready?"**
- **No countdown on screen,** like a real competition: the judge calls **"Eight seconds"** and **"Twelve seconds"** out loud, and +2 and DNF still apply.
- **A stackmat-style 0.55 s hold** to start.
- **Check your result, then sign:** you can mark +2 or DNF before you sign with Space, and once signed it stays.
- **A paper scorecard** fills in by hand as you go, with the judge's initials and your signature.
- **The hall sound**, made live with Web Audio (no recordings): crowd chatter, nearby cubers turning and slapping their timers, chairs scraping, applause, and an announcer calling groups, scramblers and judges.
- A **hall noise slider** and switches for the announcer, the judge's voice and the waits.
- **A results screen** shows your average and best single, and how the average compares with your practice ao12 (or ao5). A new best competition average gets bigger applause.
- **Past rounds**: every round you've sat, with its average and how it compared.
- **Works with the GAN Smart Timer:** with the timer connected, one Space press after scrambling starts inspection, and if you just use the timer the solve still counts.

### Your data
- **Saved instantly** in this browser, and it survives closing the tab or going offline.
- **Sync across devices with GitHub** (optional): in Settings, paste a GitHub token that has only the *gist* permission. Your solves and settings are kept in a **secret gist** on your account and appear on every device you connect with the same account.
  - Each device writes only its own new solves, so two devices solving at once don't overwrite each other.
  - Changes from other devices arrive within about 30 seconds, or straight away when you come back to the app or press **Sync now**.
  - The token stays in your browser and is only sent to GitHub.
- **Import from csTimer:** pick csTimer's export file in Settings. Each csTimer session becomes a session here, and solves already imported are skipped, so importing twice is safe.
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
| `vendor/cube.js`, `vendor/solve.js` | The cubejs two-phase solver used for random-state scrambles (license in `vendor/LICENSE-cubejs.txt`) |
| `desktop/` | The Windows desktop app (Electron): `main.js`, `preload.js`, and `bridge/` with the native Bluetooth helper's C# source |

### Building the desktop app

In `desktop/`, on Windows with Node.js: `npm ci`, then `npm run dist`. That copies the page in, bundles the fonts, compiles `gan-bridge.exe` with the C# compiler built into Windows, and writes the portable exe and the zip to `desktop/dist/`. Build from a short folder path (for example `C:\ct`): the installer tool used for the portable exe can't handle very long paths.

## Credits

Random-state scrambles use [cubejs](https://github.com/ldez/cubejs). The GAN Smart Timer's Bluetooth messages are decoded as documented by [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth).
