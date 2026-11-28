// Rasterizes the static scenery and sprite sheet with headless Edge or Chrome.
// The pixel art is baked again when the season or drawing changes.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

// NOVPAX_BROWSER picks a specific Chromium-based browser; otherwise the usual installs are tried.
const BROWSERS = [
  process.env.NOVPAX_BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
].filter(Boolean);

export async function bake(svg, png, stampFile, [width, height] = [1920, 1080]) {
  const hash = createHash("sha1").update(svg).digest("hex");
  if (existsSync(png) && existsSync(stampFile) && readFileSync(stampFile, "utf8") === hash) return false;
  const browser = BROWSERS.find(existsSync);
  if (!browser) throw new Error("bake needs Edge or Chrome to rasterize the scenery");
  const work = mkdtempSync(join(tmpdir(), "nov-pax-bake-"));
  try {
    const page = join(work, "static.html");
    const shot = join(work, "static.png");
    writeFileSync(page, `<!doctype html><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
    execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
      `--user-data-dir=${join(work, "profile")}`, "--default-background-color=00000000",
      `--window-size=${width},${height}`, "--virtual-time-budget=4000", "--run-all-compositor-stages-before-draw",
      `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: "ignore", timeout: 60000 });

    // Edge may return before its renderer finishes writing the PNG.
    const deadline = Date.now() + 12000;
    let image;
    do {
      image = existsSync(shot) ? readFileSync(shot) : null;
      if (image?.subarray(-8, -4).toString() === "IEND") break;
      await delay(100);
    } while (Date.now() < deadline);
    if (image?.subarray(-8, -4).toString() !== "IEND" ||
        image.readUInt32BE(16) !== width || image.readUInt32BE(20) !== height) {
      throw new Error("The browser did not finish rendering the scenery PNG");
    }
    writeFileSync(`${png}.tmp`, image);
    renameSync(`${png}.tmp`, png);
    writeFileSync(stampFile, hash);
    return true;
  } finally {
    await rm(work, { recursive: true, force: true, maxRetries: 4 }).catch(() => {});
  }
}
