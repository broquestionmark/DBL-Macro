# Changelog

Newest first. The version in `Macro.js` (`VERSION`) is the source of truth.
Versions 0.1-0.5 were alpha (Macrorify). From 0.6 the macro is beta (AutoJs6).

## [0.9] - 2026-12-18

Pre-release. Tested on the S24+ only (no Legends Pass).

- Skip loop: the slider is set to 100 (read by OCR) before each skip
- "Continue Skipping" is pressed when a skip ends without the full-box popup (not yet seen in a real run)
- Legends Pass support: reads both counters and uses their sum (not yet tested, waiting for a tester)
- Sweep pass limit scales with the amount of junk
- Self-check mode: `MODE = "doctor"` gives PASS/FAIL for each OCR region
- New `slider` test mode
- Coordinates and OCR regions scale to the screen size (best effort, only 1080x2340 tested)
- Settings block at the top, credit toast and log line on start

## [0.8] - 2026-12-18

First public release.

- OCR counter (box max is read from the screen)
- Auto Select with a tap fallback for selling
- Popup polling instead of fixed waits
- Watchdog: stops after 5 minutes without progress
- Log file with stop reason and screen OCR
- Keeps the screen on for 12 hours, vibrates on stop
- Test modes: run, counter, selected, screen, popup, confirm, sell3, sweep

## [0.7] - 2026-12-16

- Auto Select first, taps only as a fallback
- Checks the "selected" counter and redoes a slow selection when taps were dropped
- Fixed confirm-popup detection (selling was waiting 4 s every sale)

## [0.6] - 2026-12-16

First AutoJs6 version.

- ML Kit OCR reads the box counter
- Takes only the last digits of the counter (a lock icon once read as "7356/450")
- Popup polling instead of fixed waits
- Backs out of the Legends Pass page if a tap lands there

## [0.5] - 2026-12-16

- Cycle timings (total, skipping, selling) in the output
- Retry logic when a sell round does not lower the counter
- Found Macrorify's 5-minute limit on script macros (free tier), which led to the move to AutoJs6

## [0.4] - 2026-12-16

- Counter-based selling with a locked count
- Test modes sell3 and sweep
- Accepts box counts above the max (for example 472/450)
- Removed blind taps that hit "What Is Equipment?"

## [0.3] - 2026-12-16

- Coordinate-based taps instead of image detection
- Taps grid cells to sell pieces that Auto Select skips (first slot red or yellow)

## [0.2] - 2026-12-15

- Macrorify EMScript (code) version. Image detection failed ("Cannot find the template")

## [0.1] - 2026-12-15

- First Macrorify macro: skip, sell with Auto Select, go back
