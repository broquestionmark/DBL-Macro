# DBL-Macro

Android AFK macro for **Dragon Ball Legends** that farms the Frieza stage event for guild points. Built with AutoJs6 and OCR.

Made by **Bro?** (Discord: `broquestionmark`)

> **Legends Pass support is new in v0.9 and not yet verified.** If you have the pass, run the self-check first (see below) and report what it shows.

> **Risk:** AutoJs6 is no longer maintained, and using macros breaks the game's rules. Your account could be actioned. Use at your own risk.

## What it does

- Skips stages (slider set to 100) until the "equipment list is full" popup appears
- Presses "Continue Skipping" if a skip ends without the popup
- Sells junk gear automatically (Auto Select, with a tap fallback)
- Never sells locked (favorited) gear
- Reads both counters if you have Legends Pass
- Stops itself if it gets stuck, logs the reason and vibrates
- Keeps the screen on for up to 12 hours

## Requirements

**Phone**
- Android phone, **1080x2340** recommended. Other sizes are scaled automatically: 720x1612 has worked (tester report), others are untested.
- **3-button navigation** (tested). Gesture navigation is untested.
- Game language set to English
- Minimum Android version: check the AutoJs6 release page
- Charging, with the screen on

**Apps**
- **AutoJs6 v6.8.1**: [download from the release page](https://github.com/SuperMonster003/AutoJs6/releases/tag/v6.8.1). Pick the `arm64-v8a` APK (works on most modern phones). Other versions are untested.
- **ML Kit OCR plugin**: installed from inside AutoJs6 ("ML Kit OCR (Chinese)"). Download it before the first run.

**Permissions for AutoJs6**
- Accessibility (you may need to allow "Restricted settings" for the app first)
- Display over other apps
- Screen capture (asked on first run)
- File access (for the log file)
- Battery set to **Unrestricted**

 ## Installing AutoJs6

AutoJs6 is not on the Play Store, so you install the APK by hand. On some phones (for example Samsung), Android blocks this, and you have to switch two protections off for a few minutes. Switch them back on right after.

1. Download the `arm64-v8a` APK from the [v6.8.1 release page](https://github.com/SuperMonster003/AutoJs6/releases/tag/v6.8.1). Only use this page, not other sites.
2. If you have **Auto Blocker** (Samsung), turn it off temporarily. It can block downloads and installs from outside the Play Store.
3. Open the file from your **My Files** app (or Downloads), not straight from the browser. The browser may not be allowed to launch it.
4. If **Play Protect** blocks the install: open the Google Play Store, tap your profile picture, then **Play Protect**, then settings, and turn off app scanning temporarily. Install the app, then turn it back on.
5. **Turn Auto Blocker and Play Protect back on** after installing.
6. Open AutoJs6 and grant the permissions listed under *Permissions for AutoJs6* above.
7. Install the **ML Kit OCR (Chinese)** plugin from inside the app.

Menu names vary between phone brands and Android versions.

## Before you start

**In the game**
- The Frieza event must be open, with Skip Tickets and Energy available.
- Lock (favorite) everything you want to keep. Locked gear is never sold.
- Start with a clean box: only locked gear in it.
- Open the **Sell screen**. The macro reads its locked count from it.

## Quick start

1. Complete the checklist above.
2. Run `Macro.js` in AutoJs6 with `MODE = "run"`.
3. Check `/sdcard/Scripts/farm_log.txt` for results and stop reasons.

## Self-check (doctor mode)

Checks that the macro can read your screen. In the settings at the top of the script, set `MODE = "doctor"` and `DOCTOR_SCREEN` to the screen you have open, then run it. The result is in the log as PASS/FAIL lines.

| `DOCTOR_SCREEN` | Open this screen first |
|---|---|
| `sell` | The Sell screen |
| `dialog` | The skip dialog with the slider |
| `clear` | The CLEAR screen after a skip |
| `full` | The "equipment list is full" popup |
| `confirm` | The confirm-sale popup |

If something FAILs, send the log lines (including the text it read) to the author.

## Settings and test modes

Settings are at the top of the script, above the "do not edit" line. Other test modes: `slider`, `counter`, `selected`, `popup`, `confirm`, `sell3`, `sweep`, `screen`. Do not change the timings unless you know why. Set `MODE` back to `"run"` afterwards.

## Tested devices

| Device | Resolution | Status |
|---|---|---|
| Samsung S24+ | 1080x2340 | Works (v0.9, no Legends Pass) |
| Samsung S22 | 1080x2340 | Testing Legends Pass |
| Infinix Smart 8 | 720x1612 | Works (v0.9, tester report) |

Other resolutions are untested.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

MIT. Free to use, share and modify, but keep the copyright notice and credit.
