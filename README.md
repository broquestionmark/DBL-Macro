# DBL-Macro

Android AFK macro for **Dragon Ball Legends** that farms the Frieza stage event for guild points. Built with AutoJs6 and OCR.

Made by **Bro?** (Discord: `broquestionmark`)

## What it does

- Skips stages until the "equipment list is full" popup appears
- Sells junk gear automatically (Auto Select, with a tap fallback)
- Never sells locked (favorited) gear
- Stops itself if it gets stuck, logs why, and vibrates
- Keeps the screen on for up to 12 hours

## Requirements

- Android phone, 1080x2340 screen, 3-button navigation, game in English
- **AutoJs6 v6.8.1**: [download from the release page](https://github.com/SuperMonster003/AutoJs6/releases/tag/v6.8.1). Pick the `arm64-v8a` APK (works on most modern phones). Other versions are untested.
- **ML Kit OCR plugin**: installed from inside AutoJs6 (the one named "ML Kit OCR (Chinese)"). Download it in the app before the first run.
- Accessibility and screen-capture permissions for AutoJs6

## Quick start

1. Start with a clean equipment box: only locked gear in it.
2. Open the Sell screen.
3. Run `Macro.js` in AutoJs6 (`MODE = "run"`).
4. Check `/sdcard/Scripts/farm_log.txt` for results and stop reasons.

## Settings and test modes

Settings are at the top of the script. Test modes (`counter`, `selected`, `screen`, `popup`, `confirm`, `sell3`, `sweep`) check one part at a time. Do not change the timings unless you know why.

## Tested devices

| Device | Resolution | Status |
|---|---|---|
| Samsung S24+ | 1080x2340 | Works (v0.8) |
| Samsung S22 | 1080x2340 | Being tested |

Other resolutions are untested. Coordinates may need adjusting.

## Disclaimer

Automating the game may violate its terms of service and could lead to action against your account. Use at your own risk. This project is not affiliated with Bandai Namco.

## License

MIT. Free to use, share and modify, but keep the copyright notice and credit.
