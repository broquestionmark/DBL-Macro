/*
 * DBL-Macro - Dragon Ball Legends AFK farm macro (AutoJs6 + ML Kit OCR)
 * Made by "Bro?" (Discord: broquestionmark)
 * https://github.com/broquestionmark/DBL-Macro
 * MIT License: free to use, share and modify. Keep this credit.
 * Use at your own risk. Macros may break the game's rules.
 */

var VERSION = "0.9";
var CREDIT = "DBL-Macro v" + VERSION + " by Bro? (Discord: broquestionmark)";

// ===== SETTINGS (safe to edit) =====
var MODE = "run";            // "run" or a test mode: "doctor", "slider", "counter", "selected", "popup", "confirm", "sell3", "sweep", "screen"
var DOCTOR_SCREEN = "sell";  // for MODE "doctor": "sell", "dialog", "clear", "full" or "confirm"
var USE_AUTO_SELECT = true;
var LOCKED_COUNT = 0;        // 0 = auto-detect (start on the Sell screen with ONLY locked gear)
var COUNTER_PAIRS = 0;       // 0 = auto-detect, 1 = no Legends Pass, 2 = Legends Pass
var SKIP_TIMEOUT_SECONDS = 150;  // max wait for a skip batch to finish or the full popup to show
var STALL_MINUTES = 5;       // stop if nothing progresses for this long
var VIBRATE_ON_STOP = true;
var KEEP_AWAKE_HOURS = 12;
var LOG_FILE = "/sdcard/Scripts/farm_log.txt";

// ====================================================
// DO NOT EDIT BELOW THIS LINE
// ====================================================

var MAX_SWEEP_PASSES = 15;   // minimum; the real limit grows with the junk amount
var PER_PASS = 20;
var MAX_CONTINUES = 40;      // max "Continue Skipping" presses in one cycle
var SLIDER_TARGET = 100;
var SKIP_WAIT_MS = SKIP_TIMEOUT_SECONDS * 1000;

var TAP_WAIT = 60;
var TAP_WAIT_SLOW = 150;
var WAIT_RESET = 300;
var WAIT_BEFORE_SELL = 300;
var WAIT_POPUP_SETTLE = 150;
var WAIT_SETTLE = 300;
var WAIT_AUTO = 1200;
var WAIT_AUTO_OK = 1000;

// All coordinates are for 1080x2340 and get scaled by scaleX/scaleY
var BASE_W = 1080, BASE_H = 2340;
var SCALE_X = 1, SCALE_Y = 1, SCREEN_W = 1080, SCREEN_H = 2340;

var COLS = [110, 320, 530, 740, 950];
var ROWS = [1245, 1455, 1665, 1875];

var CX = 680, CY = 1095, CW = 380, CH = 70;   // box counter strip (normal + Legends Pass)
var SX = 200, SY = 395, SW = 130, SH = 60;    // "selected" counter (e.g. 20/50)
var PX = 350, PY = 1530, PW = 380, PH = 100;  // OK button area of popups
var BX = 60, BY = 740, BW = 960, BH = 300;    // popup text area
var QX = 30, QY = 620, QW = 1020, QH = 420;   // confirm-sale popup area
var NX = 315, NY = 1515, NW = 450, NH = 60;   // number in the skip dialog
var KX = 60, KY = 1990, KW = 960, KH = 110;   // buttons on the CLEAR screen

var cycles = 0;
var doneCycles = 0;
var popupMisses = 0;
var boxMax = 0;
var pairsExpected = COUNTER_PAIRS;
var sliderWarned = false;
var docFails = 0;
var runStart = Date.now();
var lastProgress = Date.now();

// ===== LOGGING =====
function pad(n) { return n < 10 ? "0" + n : "" + n; }

function stamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " +
           pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
}

function logFile(line) {
    console.log(line);
    try { files.append(LOG_FILE, stamp() + "  " + line + "\n"); } catch (e) {}
}

function warn(line) {
    console.warn(line);
    try { files.append(LOG_FILE, stamp() + "  WARN " + line + "\n"); } catch (e) {}
}

// ===== SCALING =====
function scaleX(v) { return Math.round(v * SCALE_X); }
function scaleY(v) { return Math.round(v * SCALE_Y); }
function tapAt(x, y) { click(scaleX(x), scaleY(y)); }

function initScale() {
    var w = 0, h = 0;
    try {
        var shot = captureScreen();
        w = shot.getWidth();
        h = shot.getHeight();
    } catch (e) {}
    if (!(w > 0 && h > 0)) {
        try { w = device.width; h = device.height; } catch (e2) {}
    }
    if (!(w > 0 && h > 0)) {
        warn("Could not read the screen size, assuming 1080x2340");
        return;
    }
    var lo = Math.min(w, h), hi = Math.max(w, h);
    SCREEN_W = lo;
    SCREEN_H = hi;
    SCALE_X = lo / BASE_W;
    SCALE_Y = hi / BASE_H;
    if (lo != BASE_W || hi != BASE_H) {
        warn("Screen is " + lo + "x" + hi + ", not 1080x2340. Scaling is best effort and untested.");
    }
}

// ===== SCREEN READING =====
// reads the whole screen and guesses what is blocking the macro
function describeScreen() {
    try {
        var img = captureScreen();
        var text = String(ocr(img)).replace(/\s+/g, " ");
        var guess = "unknown";
        if (/connect|network|communication|timed out|retry/i.test(text)) { guess = "connection / communication error"; }
        else if (/maintenance/i.test(text)) { guess = "maintenance"; }
        else if (/not enough|insufficient|lack/i.test(text)) { guess = "not enough tickets or energy?"; }
        else if (/login|bonus|reward|daily/i.test(text)) { guess = "login / daily reward popup"; }
        else if (/LEGENDS/i.test(text)) { guess = "Legends Pass page"; }
        else if (/unneeded|is full/i.test(text)) { guess = "equipment list full popup"; }
        return { guess: guess, text: text.slice(0, 300) };
    } catch (e) {
        return { guess: "could not read screen", text: "" };
    }
}

function fail(msg) {
    var s = describeScreen();
    var mins = Math.floor((Date.now() - runStart) / 60000);
    logFile("STOPPED: " + msg);
    logFile("Screen looked like: " + s.guess + " | text: " + s.text);
    logFile("SUMMARY: v" + VERSION + ", " + doneCycles + " cycles done, " + mins + " min");
    toast("STOPPED: " + msg);
    if (VIBRATE_ON_STOP) { try { device.vibrate(1000); } catch (e) {} }
    try { device.cancelKeepingAwake(); } catch (e) {}
    exit();
}

// ===== WATCHDOG =====
function progress() { lastProgress = Date.now(); }

function checkStall() {
    if (Date.now() - lastProgress > STALL_MINUTES * 60000) {
        fail("No progress for " + STALL_MINUTES + " minutes");
    }
}

// ===== HELPERS =====
function readRegion(x, y, w, h) {
    var img = captureScreen();
    var clip = images.clip(img, scaleX(x), scaleY(y), scaleX(w), scaleY(h));
    var out = ocr(clip);
    clip.recycle();
    return String(out);
}

// one screenshot, several regions. list = [[x, y, w, h], ...]
function readRegions(list) {
    var img = captureScreen();
    var out = [];
    for (var i = 0; i < list.length; i++) {
        var r = list[i];
        var clip = images.clip(img, scaleX(r[0]), scaleY(r[1]), scaleX(r[2]), scaleY(r[3]));
        out.push(String(ocr(clip)));
        clip.recycle();
    }
    return out;
}

// finds every "count/max" pair in a text. Drops junk digits from a lock icon.
function parsePairs(text) {
    var re = /(\d+)\s*\/\s*(\d+)/g;
    var res = [];
    var m;
    while ((m = re.exec(text)) !== null) {
        var max = parseInt(m[2], 10);
        var count = parseInt(m[1].slice(-m[2].length), 10);
        if (isNaN(count) || isNaN(max) || max < 100 || max > 3000 || count > max + 400) { continue; }
        res.push({ count: count, max: max });
    }
    return res;
}

// reads the counters (normal box + Legends Pass if present). Returns the TOTAL used.
function readCountOnce() {
    var pairs = parsePairs(readRegion(CX, CY, CW, CH));
    if (pairs.length === 0) { return -1; }
    if (pairsExpected > 0 && pairs.length < pairsExpected) { return -1; }
    var used = pairsExpected > 0 ? pairsExpected : Math.min(pairs.length, 2);
    var total = 0, maxSum = 0;
    for (var i = 0; i < used; i++) {
        total += pairs[i].count;
        maxSum += pairs[i].max;
    }
    boxMax = maxSum;
    return total;
}

// decides once whether there is 1 counter or 2 (Legends Pass)
function detectPairs() {
    var best = 0;
    for (var i = 0; i < 3; i++) {
        var n = Math.min(parsePairs(readRegion(CX, CY, CW, CH)).length, 2);
        if (n > best) { best = n; }
        if (best >= 2) { break; }
        sleep(400);
    }
    if (best > 0) {
        pairsExpected = best;
        logFile("Counters found: " + best + (best == 2 ? " (Legends Pass)" : ""));
    }
}

function readCount() {
    if (pairsExpected === 0) { detectPairs(); }
    var tries = 0;
    var c = readCountOnce();
    while (c < 0 && tries < 5) {
        sleep(1000);
        c = readCountOnce();
        tries++;
    }
    return c;
}

function waitCountBelow(prev, maxMs) {
    var start = Date.now();
    var c = readCountOnce();
    while (!(c >= 0 && c < prev) && Date.now() - start < maxMs) {
        sleep(200);
        c = readCountOnce();
    }
    if (c >= 0 && c < prev) { sleep(WAIT_SETTLE); }
    return c;
}

function readSelectedOnce() {
    var m = readRegion(SX, SY, SW, SH).match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) { return -1; }
    var v = parseInt(m[1], 10);
    if (isNaN(v) || v > 50) { return -1; }
    return v;
}

function readSelected() {
    var v = readSelectedOnce();
    if (v < 0) { sleep(300); v = readSelectedOnce(); }
    return v;
}

function popupVisible() {
    return /\bOK\b/i.test(readRegion(PX, PY, PW, PH));
}

function fullPopupVisible() {
    return /unneeded|is full/i.test(readRegion(BX, BY, BW, BH));
}

function waitForFullPopup(maxMs, verbose) {
    var start = Date.now();
    while (Date.now() - start < maxMs) {
        var t = readRegion(BX, BY, BW, BH);
        if (verbose) { console.log(Math.floor((Date.now() - start) / 1000) + "s: " + t); }
        if (/unneeded|is full/i.test(t)) { return Date.now() - start; }
        sleep(700);
    }
    return -1;
}

function waitForSellScreen(maxMs) {
    var start = Date.now();
    while (Date.now() - start < maxMs) {
        if (readCountOnce() >= 0) { return true; }
        sleep(500);
    }
    return false;
}

function escapeLegendsPass() {
    if (/LEGENDS/i.test(readRegion(30, 225, 620, 70))) {
        warn("Legends Pass page opened by mistake, going back");
        tapAt(73, 2202);
        sleep(1500);
        return true;
    }
    return false;
}

// ===== SKIPPING =====
// number shown in the skip dialog (1-100), or -1 if unreadable
function readSliderValue() {
    var m = readRegion(NX, NY, NW, NH).match(/\d+/);
    if (!m) { return -1; }
    var v = parseInt(m[0], 10);
    if (isNaN(v) || v < 1 || v > 100) { return -1; }
    return v;
}

// tap the right end of the slider, then press > until the number reads 100
function setSliderToMax() {
    tapAt(810, 1456);
    sleep(400);
    var v = readSliderValue();
    if (v < 0) { sleep(400); v = readSliderValue(); }
    var taps = 0;
    while (v >= 0 && v < SLIDER_TARGET && taps < 30) {
        tapAt(827, 1545);
        sleep(300);
        taps++;
        var nv = readSliderValue();
        if (nv === v) {
            sleep(300);
            nv = readSliderValue();
            if (nv === v) {
                if (!sliderWarned) {
                    warn("Slider stuck at " + v + " (not enough tickets or energy for " + SLIDER_TARGET + "?)");
                    sliderWarned = true;
                }
                break;
            }
        }
        v = nv;
    }
    if (v < 0) {
        if (!sliderWarned) {
            warn("Could not read the slider number, continuing anyway");
            sliderWarned = true;
        }
    } else {
        console.log("Slider at " + v);
    }
    sleep(300);
}

// Yes on the skip dialog, then Confirm Usage
function confirmSkipDialog() {
    tapAt(757, 1976);
    sleep(1000);
    tapAt(759, 1584);
}

function startSkip() {
    tapAt(289, 2031);
    sleep(1000);
    if (fullPopupVisible()) { return "full"; }
    setSliderToMax();
    confirmSkipDialog();
    return "started";
}

// waits for the full popup ("full"), the CLEAR screen ("clear") or nothing ("timeout")
function waitForSkipEnd(maxMs) {
    var start = Date.now();
    while (Date.now() - start < maxMs) {
        var t = readRegions([[BX, BY, BW, BH], [KX, KY, KW, KH]]);
        if (/unneeded|is full/i.test(t[0])) { return "full"; }
        if (/continue\s*skipping/i.test(t[1])) { return "clear"; }
        sleep(700);
    }
    return "timeout";
}

// keeps skipping until the full popup shows. true = popup seen, false = timed out
function skipUntilFull() {
    var continues = 0;
    while (true) {
        var r = waitForSkipEnd(SKIP_WAIT_MS);
        if (r == "full") { return true; }
        if (r == "timeout") { return false; }
        continues++;
        progress();
        if (continues > MAX_CONTINUES) {
            fail("Skip ended " + MAX_CONTINUES + " times without the full popup");
        }
        console.log("Skip ended without popup, continuing (" + continues + ")");
        sleep(700);              // the buttons fade in
        tapAt(315, 2045);        // Continue Skipping
        sleep(1000);
        confirmSkipDialog();
    }
}

// ===== SELLING =====
function confirmPopupVisible() {
    return /recovered|once sold/i.test(readRegion(QX, QY, QW, QH));
}

function sellAndConfirm() {
    tapAt(546, 2192);              // Sell
    var start = Date.now();
    var seen = false;
    while (Date.now() - start < 4000) {
        if (confirmPopupVisible()) { seen = true; break; }
        sleep(80);
    }
    if (!seen) { warn("Confirm popup not detected, tapping anyway"); }
    sleep(WAIT_POPUP_SETTLE);
    tapAt(793, 1981);              // Confirm Sell
}

function selectCells(n, tapWait) {
    tapAt(940, 922);               // Reset selection
    sleep(WAIT_RESET);
    var tapped = 0;
    for (var r = 0; r < ROWS.length; r++) {
        for (var c = 0; c < COLS.length; c++) {
            if (tapped < n) {
                tapAt(COLS[c], ROWS[r]);
                sleep(tapWait);
                tapped++;
            }
        }
    }
    sleep(WAIT_BEFORE_SELL);
}

function sweepOnce(n) {
    selectCells(n, TAP_WAIT);
    var sel = readSelected();
    if (sel >= 0 && sel < n) {
        warn("Only " + sel + " of " + n + " selected, redoing slower");
        selectCells(n, TAP_WAIT_SLOW);
    }
    sellAndConfirm();
}

function autoPass() {
    tapAt(891, 1056);              // Auto Select
    sleep(WAIT_AUTO);
    tapAt(738, 1975);              // OK on the selection settings
    sleep(WAIT_AUTO_OK);
    if (popupVisible()) {
        tapAt(540, 1577);
        sleep(600);
        return "none";
    }
    var sel = readSelected();
    if (sel <= 0) { return "none"; }
    console.log("Auto Select picked " + sel);
    sellAndConfirm();
    return "sold";
}

function sweepAll() {
    if (LOCKED_COUNT <= 0) { fail("LOCKED_COUNT not set"); }
    var count = readCount();
    if (count < 0) { fail("Could not read the equipment counter. Not on the Sell screen?"); }
    var autoOk = USE_AUTO_SELECT;
    var passes = 0;
    // the pass limit grows with the junk amount (835 junk needs many passes)
    var limit = Math.max(MAX_SWEEP_PASSES, Math.ceil((count - LOCKED_COUNT) / PER_PASS) + 5);
    while (count > LOCKED_COUNT && passes < limit) {
        checkStall();
        var junk = count - LOCKED_COUNT;
        var n = Math.min(PER_PASS, junk);
        var acted = false;
        if (autoOk) {
            if (autoPass() == "sold") {
                acted = true;
            } else {
                autoOk = false;
                console.log("Auto Select found nothing, switching to taps");
            }
        }
        if (!acted) { sweepOnce(n); }
        passes++;
        var after = waitCountBelow(count, 5000);
        if (after < 0 || after >= count) { sleep(2000); after = readCount(); }
        var retries = 0;
        while (after >= count && retries < 2) {
            retries++;
            warn("Pass did not sell. Retry " + retries);
            sweepOnce(n);
            after = waitCountBelow(count, 5000);
        }
        if (after < 0 || after >= count) {
            fail("Sweep stalled. Before " + count + ", after " + after);
        }
        count = after;
        progress();
    }
}

// ===== DOCTOR (self-check) =====
function dPass(name, detail) { logFile("PASS  " + name + (detail ? "  (" + detail + ")" : "")); }
function dFail(name, detail) { docFails++; logFile("FAIL  " + name + (detail ? "  (" + detail + ")" : "")); }
function dInfo(name, detail) { logFile("INFO  " + name + (detail ? "  (" + detail + ")" : "")); }
function dCheck(name, ok, detail) { if (ok) { dPass(name, detail); } else { dFail(name, detail); } }
function clean(t) { return String(t).replace(/\s+/g, " ").slice(0, 80); }

function runDoctor() {
    docFails = 0;
    logFile("--- DOCTOR v" + VERSION + " | screen: " + DOCTOR_SCREEN + " ---");
    dInfo("Screen", SCREEN_W + "x" + SCREEN_H + ", scale " + SCALE_X.toFixed(3) + " / " + SCALE_Y.toFixed(3));
    if (SCREEN_W != BASE_W || SCREEN_H != BASE_H) {
        dInfo("Resolution", "not 1080x2340, scaling is best effort and untested");
    }

    var ocrOk = false, ocrErr = "";
    try { ocr(captureScreen()); ocrOk = true; } catch (e) { ocrErr = String(e); }
    dCheck("OCR engine", ocrOk, ocrErr);
    dCheck("Log file", files.exists(LOG_FILE), LOG_FILE);

    if (DOCTOR_SCREEN == "sell") {
        var text = readRegion(CX, CY, CW, CH);
        var pairs = parsePairs(text);
        dCheck("Box counter", pairs.length >= 1, "read '" + clean(text) + "'");
        if (pairs.length >= 1) {
            var parts = [];
            var total = 0;
            for (var i = 0; i < Math.min(pairs.length, 2); i++) {
                parts.push(pairs[i].count + "/" + pairs[i].max);
                total += pairs[i].count;
            }
            dInfo("Counters", parts.join("  +  ") + "  = total " + total);
        }
        if (COUNTER_PAIRS > 0) {
            dCheck("Counter pairs match setting", pairs.length >= COUNTER_PAIRS, "setting " + COUNTER_PAIRS + ", found " + pairs.length);
        } else {
            dInfo("Legends Pass", pairs.length >= 2 ? "detected (2 counters)" : "not detected (1 counter)");
        }
        var sel = readSelectedOnce();
        dCheck("Selected counter", sel >= 0, "reads " + sel);
    } else if (DOCTOR_SCREEN == "dialog") {
        var v = readSliderValue();
        dCheck("Skip dialog number", v >= 0, "reads " + v + ", text '" + clean(readRegion(NX, NY, NW, NH)) + "'");
    } else if (DOCTOR_SCREEN == "clear") {
        var kt = readRegion(KX, KY, KW, KH);
        dCheck("Continue Skipping text", /continue\s*skipping/i.test(kt), "read '" + clean(kt) + "'");
    } else if (DOCTOR_SCREEN == "full") {
        var bt = readRegion(BX, BY, BW, BH);
        dCheck("Full popup text", /unneeded|is full/i.test(bt), "read '" + clean(bt) + "'");
    } else if (DOCTOR_SCREEN == "confirm") {
        var qt = readRegion(QX, QY, QW, QH);
        dCheck("Confirm sale popup", /recovered|once sold/i.test(qt), "read '" + clean(qt) + "'");
    } else {
        dFail("DOCTOR_SCREEN", "unknown value '" + DOCTOR_SCREEN + "'");
    }

    var summary = docFails === 0 ? "ALL PASSED" : docFails + " FAILED";
    logFile("--- DOCTOR RESULT: " + summary + " ---");
    toast("Doctor: " + summary);
}

// ===== START =====
auto.waitFor();
if (!requestScreenCapture(false)) { toast("No screen capture permission"); exit(); }
sleep(1000);
try { files.createWithDirs(LOG_FILE); } catch (e) {}
try { device.keepScreenOn(KEEP_AWAKE_HOURS * 3600 * 1000); } catch (e) { console.warn("keepScreenOn not available"); }
toast(CREDIT);
initScale();
logFile("=== " + CREDIT + " | mode " + MODE + " | screen " + SCREEN_W + "x" + SCREEN_H + " ===");

if (MODE != "run") {
    toast("Open the right screen (Sell screen, skip dialog, popup...). Starting in 8 seconds...");
    sleep(8000);
    if (MODE == "doctor") {
        runDoctor();
    } else if (MODE == "slider") {
        // open the skip dialog first
        var s0 = readSliderValue();
        setSliderToMax();
        var s1 = readSliderValue();
        logFile("Slider test: before " + s0 + ", after " + s1);
        toast("Slider: " + s0 + " -> " + s1);
    } else if (MODE == "counter") {
        var cnt = readCount();
        logFile("Counter reads: " + cnt + " (box max " + boxMax + ", counters " + pairsExpected + ")");
        toast("Counter reads: " + cnt + " / " + boxMax);
    } else if (MODE == "selected") {
        var s = readSelected();
        var p = popupVisible();
        console.log("Selected: " + s + ", popup: " + p);
        toast("Selected: " + s + ", popup: " + p);
    } else if (MODE == "popup") {
        var st0 = startSkip();
        console.log("startSkip: " + st0);
        if (st0 != "full") {
            var el = waitForFullPopup(45000, true);
            console.log("Popup detected after " + el + " ms");
            toast("Popup after " + el + " ms");
        }
    } else if (MODE == "confirm") {
        tapAt(546, 2192);
        var t0c = Date.now();
        var seenAt = -1;
        for (var i = 0; i < 20; i++) {
            if (seenAt < 0 && confirmPopupVisible()) { seenAt = Date.now() - t0c; }
            sleep(150);
        }
        console.log("Confirm popup first seen at " + seenAt + " ms");
        toast("Confirm popup first seen at " + seenAt + " ms");
    } else if (MODE == "sell3") {
        sweepOnce(3);
    } else if (MODE == "sweep") {
        sweepAll();
    } else if (MODE == "screen") {
        // tests the stall report: open ANY screen (a popup, the Legends page...) and run this
        var sc = describeScreen();
        logFile("Screen test -> " + sc.guess + " | text: " + sc.text);
        toast("Screen looks like: " + sc.guess);
    }
    toast("Test finished");
    exit();
}

toast("Starting in 5 seconds...");
sleep(5000);

if (LOCKED_COUNT <= 0) {
    var c0 = readCount();
    if (c0 < 0) { fail("Auto-detect failed. Start on the Sell screen, or set LOCKED_COUNT."); }
    LOCKED_COUNT = c0;
    toast("Locked count: " + LOCKED_COUNT);
    tapAt(73, 2202);
    sleep(2000);
}

logFile("=== START v" + VERSION + " | locked " + LOCKED_COUNT + " | box max " + boxMax + " | counters " + pairsExpected + " ===");
progress();

while (true) {
    cycles++;
    checkStall();
    var t0 = Date.now();

    escapeLegendsPass();
    var st = startSkip();
    if (st == "full") {
        console.log("Box already full, going straight to sell");
        sleep(300);
        popupMisses = 0;
    } else {
        var ended = skipUntilFull();
        if (!ended) {
            popupMisses++;
            warn("Full popup not seen within " + SKIP_TIMEOUT_SECONDS + "s (" + popupMisses + " in a row)");
            var sm = describeScreen();
            logFile("Screen at miss: " + sm.guess + " | text: " + sm.text);
            if (popupMisses >= 2) { fail("Full popup never appeared, 2 cycles in a row"); }
        } else {
            popupMisses = 0;
            progress();
            sleep(500);
        }
    }
    tapAt(759, 1584);
    if (!waitForSellScreen(10000)) { fail("Sell screen did not load"); }
    progress();

    var t1 = Date.now();
    sweepAll();
    var t2 = Date.now();

    sleep(1000);
    tapAt(73, 2202);
    sleep(2000);

    doneCycles++;
    progress();
    var total = Math.floor((Date.now() - t0) / 1000);
    var selling = Math.floor((t2 - t1) / 1000);
    var skipping = Math.floor((t1 - t0) / 1000);
    var mins = Math.floor((Date.now() - runStart) / 60000);
    logFile("Cycle " + doneCycles + ": " + total + "s total, " + skipping + "s skipping, " + selling + "s selling | running " + mins + " min");
    toast("Cycle " + doneCycles + ": " + total + "s total, " + selling + "s selling");
}