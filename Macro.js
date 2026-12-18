var VERSION = "0.8";

// ===== SETTINGS =====
var MODE = "run";   // "counter", "selected", "popup", "confirm", "sell3", "sweep", "screen", or "run"
var USE_AUTO_SELECT = true;
var LOCKED_COUNT = 0;      // 0 = auto-detect (start on the Sell screen with ONLY locked gear)
var MAX_SWEEP_PASSES = 15;
var PER_PASS = 20;

var STALL_MINUTES = 5;     // stop if nothing progresses for this long
var VIBRATE_ON_STOP = true;
var KEEP_AWAKE_HOURS = 12;
var LOG_FILE = "/sdcard/Scripts/farm_log.txt";

var TAP_WAIT = 60;
var TAP_WAIT_SLOW = 150;
var WAIT_RESET = 300;
var WAIT_BEFORE_SELL = 300;
var WAIT_POPUP_SETTLE = 150;
var WAIT_SETTLE = 300;
var WAIT_AUTO = 1200;
var WAIT_AUTO_OK = 1000;

var COLS = [110, 320, 530, 740, 950];
var ROWS = [1245, 1455, 1665, 1875];

var CX = 880, CY = 1100, CW = 180, CH = 60;   // box counter  (e.g. 356/450)
var SX = 200, SY = 395, SW = 130, SH = 60;    // "selected" counter (e.g. 20/50)
var PX = 350, PY = 1530, PW = 380, PH = 100;  // OK button area of popups
var BX = 60, BY = 740, BW = 960, BH = 300;    // popup text area
var QX = 30, QY = 620, QW = 1020, QH = 420;   // confirm-sale popup area

var cycles = 0;
var doneCycles = 0;
var popupMisses = 0;
var boxMax = 0;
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
    var clip = images.clip(img, x, y, w, h);
    var out = ocr(clip);
    clip.recycle();
    return String(out);
}

// reads "count/max". The box max is read from the screen (450, 555, 850...)
function readCountOnce() {
    var m = readRegion(CX, CY, CW, CH).match(/(\d+)\s*\/\s*(\d+)/);
    if (!m) { return -1; }
    var max = parseInt(m[2], 10);
    var count = parseInt(m[1].slice(-m[2].length), 10);   // drop junk digits from a lock icon
    if (isNaN(count) || isNaN(max) || max < 100 || count > max + 400) { return -1; }
    boxMax = max;
    return count;
}

function readCount() {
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
        click(73, 2202);
        sleep(1500);
        return true;
    }
    return false;
}

function startSkip() {
    click(289, 2031);
    sleep(1000);
    if (fullPopupVisible()) { return "full"; }
    click(534, 1458);
    sleep(700);
    click(757, 1976);
    sleep(1000);
    click(759, 1584);
    return "started";
}

function confirmPopupVisible() {
    return /recovered|once sold/i.test(readRegion(QX, QY, QW, QH));
}

function sellAndConfirm() {
    click(546, 2192);              // Sell
    var start = Date.now();
    var seen = false;
    while (Date.now() - start < 4000) {
        if (confirmPopupVisible()) { seen = true; break; }
        sleep(80);
    }
    if (!seen) { warn("Confirm popup not detected, tapping anyway"); }
    sleep(WAIT_POPUP_SETTLE);
    click(793, 1981);              // Confirm Sell
}

function selectCells(n, tapWait) {
    click(940, 922);               // Reset selection
    sleep(WAIT_RESET);
    var tapped = 0;
    for (var r = 0; r < ROWS.length; r++) {
        for (var c = 0; c < COLS.length; c++) {
            if (tapped < n) {
                click(COLS[c], ROWS[r]);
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
    click(891, 1056);              // Auto Select
    sleep(WAIT_AUTO);
    click(738, 1975);              // OK on the selection settings
    sleep(WAIT_AUTO_OK);
    if (popupVisible()) {
        click(540, 1577);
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
    while (count > LOCKED_COUNT && passes < MAX_SWEEP_PASSES) {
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

// ===== START =====
auto.waitFor();
if (!requestScreenCapture(false)) { toast("No screen capture permission"); exit(); }
sleep(1000);
try { files.createWithDirs(LOG_FILE); } catch (e) {}
try { device.keepScreenOn(KEEP_AWAKE_HOURS * 3600 * 1000); } catch (e) { console.warn("keepScreenOn not available"); }

if (MODE != "run") {
    toast("Open the right screen (Sell screen, or the event page for popup). Starting in 8 seconds...");
    sleep(8000);
    if (MODE == "counter") {
        var cnt = readCount();
        logFile("Counter reads: " + cnt + " (box max " + boxMax + ")");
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
        click(546, 2192);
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
    click(73, 2202);
    sleep(2000);
}

logFile("=== START v" + VERSION + " | locked " + LOCKED_COUNT + " | box max " + boxMax + " ===");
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
        var waited = waitForFullPopup(45000, false);
        if (waited < 0) {
            popupMisses++;
            warn("Full popup not seen within 45s (" + popupMisses + " in a row)");
            var sm = describeScreen();
            logFile("Screen at miss: " + sm.guess + " | text: " + sm.text);
            if (popupMisses >= 2) { fail("Full popup never appeared, 2 cycles in a row"); }
        } else {
            popupMisses = 0;
            progress();
            sleep(500);
        }
    }
    click(759, 1584);
    if (!waitForSellScreen(10000)) { fail("Sell screen did not load"); }
    progress();

    var t1 = Date.now();
    sweepAll();
    var t2 = Date.now();

    sleep(1000);
    click(73, 2202);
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