import { airshipCss } from "./airship.mjs";
// Sky clock for the "Nov Pax · Fuchsia Mint" T3 Code theme (the Solarpunk Live scene in the Fuchsia Mint look).
// Each run computes the real sun, moon and stars for this minute, redraws the sky and farm
// layers, and rewrites the theme file. T3's server watches the themes folder and pushes the
// change to open windows live. The "Nov Pax Sky Clock" scheduled task runs it every 2 minutes
// through run-hidden.vbs (no console flash). Without the task the sky freezes at the last run.
//
//   node tick.mjs                  update the theme now
//   node tick.mjs --at 2026-11-17T21:30:00-05:00 --html out.html   render another time to a preview page
//     (also --wx '{"code":95}' for other weather, --lat 32.78 --lng -96.8 for another place)
//
// Install (PowerShell):
//   $a = New-ScheduledTaskAction -Execute wscript.exe -Argument "`"$env:USERPROFILE\.t3\userdata\nov-pax-sky\run-hidden.vbs`""
//   $t = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 2)
//   $s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew
//   Register-ScheduledTask -TaskName 'Nov Pax Sky Clock' -Action $a -Trigger $t -Settings $s
// Remove:
//   Unregister-ScheduledTask -TaskName 'Nov Pax Sky Clock' -Confirm:$false
//
// Location comes from config.json beside this file: { "lat": 40.71, "lng": -74.01 }.
// Weather is the real current conditions there (weather.mjs, cached in weather.json).
//
// Files: sky.mjs (sky, stars, meteor showers, eclipses), farm.mjs (scenery split into baked /
// back / front layers), bake.mjs (scenery → themes/<id>.png via headless Edge, once per season),
// life.mjs + critters.mjs (people and animals), weather.mjs, agents.mjs (scenes that react to
// thread state through CSS), kraken.mjs (working indicator), chrome.css + sidebar.css (app UI).
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sun, moon } from "./astro.mjs";
import { skySvg } from "./sky.mjs";
import { farmLayers } from "./farm.mjs";
import { bake } from "./bake.mjs";
import { withLight } from "./light.mjs";
import { glassCss } from "./glass.mjs";
import { clamp, dataUri, relightMatrix } from "./px.mjs";
import { readWeather, weatherFx } from "./weather.mjs";
import { sheetSvg, krakenCss, SHEET } from "./kraken.mjs";
import { agentLayers, agentCss } from "./agents.mjs";

const THEME_ID = "nov-pax-fuchsia-mint";
const dir = dirname(fileURLToPath(import.meta.url));
const themesDir = join(dir, "..", "themes");
const themeFile = join(themesDir, `${THEME_ID}.json`);
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const config = { lat: 40.71, lng: -74.01, ...(existsSync(join(dir, "config.json")) ? JSON.parse(readFileSync(join(dir, "config.json"), "utf8")) : {}) };
// --lat/--lng preview the sky from somewhere else.
if (arg("--lat")) Object.assign(config, { lat: +arg("--lat"), lng: +arg("--lng") });

const now = arg("--at") ? new Date(arg("--at")) : new Date();
const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
const T = (now - midnight) / 1000;
const sunPos = sun(now, config.lat, config.lng);
const moonPos = moon(now, config.lat, config.lng);
// Eclipses from the real geometry: how much of the sun the moon covers from here (both ~0.27° in
// radius), and how deep the moon sits in Earth's umbra (~0.75° radius) opposite the sun.
const D = 180 / Math.PI;
const sep = Math.acos(Math.min(1, Math.sin(sunPos.alt) * Math.sin(moonPos.alt) + Math.cos(sunPos.alt) * Math.cos(moonPos.alt) * Math.cos(sunPos.az - moonPos.az))) * D;
const eclipse = {
  solar: sunPos.alt > -0.02 ? clamp((0.53 - sep) / 0.53) : 0,
  lunar: moonPos.alt > -0.02 ? clamp((1.02 - (180 - moonPos.elong * D)) / 0.55) : 0,
};
// A total solar eclipse brings dusk to the farm too.
const alt = sunPos.alt * D - 14 * eclipse.solar ** 4;
// --wx '{"code":95,"cover":100,"wind":20}' previews other weather (WMO codes).
const wx = weatherFx(arg("--wx") ? JSON.parse(arg("--wx")) : await readWeather(dir, config.lat, config.lng));

const env = {
  T,
  wx,
  gloom: wx.gloom,
  sunAlt: alt,
  night: clamp((2 - alt) / 12),
  warm: clamp(1 - Math.abs(alt - 3) / 9) * (1 - wx.gloom),
  li: Math.max(clamp((4 - alt) / 8), clamp((wx.gloom - 0.3) * 1.2)), // lights come on in dark storms
  day: alt > -3,
  nightLife: alt <= -3,
  month: now.getMonth(),
  seed: now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate(),
};

// Scene, back to front: sky + back layer (::before of the wrapper), the baked scenery PNG relit by
// a color matrix (::before of the sidebar, which sits between them in paint order), front layer (::after).
const sky = skySvg({ date: now, lat: config.lat, lng: config.lng, sunPos, moonPos, T, wx, eclipse });
const farm = farmLayers(env);
// Previews bake beside the preview page so they never replace the live PNG.
const pngFile = arg("--html") ? `${arg("--html")}.png` : join(themesDir, `${THEME_ID}.png`);
const baked = await bake(sheetSvg(farm.static), pngFile, arg("--html") ? `${arg("--html")}.baked` : join(dir, "baked.txt"), [SHEET.width * SHEET.scale, SHEET.height * SHEET.scale]);
const layer = (v) => `var(${v}) center bottom/cover no-repeat`;
const relit = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg'><filter id='r' color-interpolation-filters='sRGB'><feColorMatrix values='${relightMatrix(env)}'/></filter></svg>`)}#r")`;
const fixed = "content:'';position:fixed;inset:0;z-index:-1;pointer-events:none";
// The baked PNG is the 640×360 scene with the kraken strip below it. Cover the viewport with the scene
// part only: width as `cover` would give it, then shift up so the scene's bottom meets the viewport's.
const SCENE_W = "max(100vw,177.778vh)", SCENE_Y = `calc(100vh - ${SCENE_W} * .5625)`;
// sidebar.css and agents.css are kept readable; strip comments and indentation before they ship.
const minify = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "").replace(/\s*([{};])\s*/g, "$1");
const build = (front) => readFileSync(join(dir, "chrome.css"), "utf8") + minify(readFileSync(join(dir, "sidebar.css"), "utf8")) + glassCss() +
  `/*np-scene*/:root{--np-sky:${dataUri(sky.svg)};--np-back:${dataUri(farm.back)};--np-front:${dataUri(front)}}` + krakenCss() + airshipCss("[data-slot=sidebar]::after", env) +
  `[data-slot=sidebar-wrapper]::before{${fixed};background:${layer("--np-back")},${layer("--np-sky")},${sky.colors.top}}` +
  `[data-slot=sidebar]::before{${fixed};background:var(--theme-background-image) center ${SCENE_Y}/${SCENE_W} auto no-repeat;image-rendering:pixelated;filter:${relit}}` +
  agentCss(agentLayers(env), layer("--np-front"), fixed) + "/*np-scene-end*/";
let css = build(farm.front);
const fmt = (r) => ((r * 180) / Math.PI).toFixed(1);
const summary = `${now.toISOString()} sun ${fmt(sunPos.alt)}°/${fmt(sunPos.az)}° moon ${fmt(moonPos.alt)}° ${(moonPos.fraction * 100).toFixed(0)}% lit · wx code ${wx.code} cloud ${wx.cover}% wind ${wx.wind}mph${wx.temp != null ? ` ${wx.temp}°F` : ""} · css ${css.length}${baked ? " · baked scenery" : ""}`;

if (arg("--html")) {
  // Preview page: the same three layers on plain elements, reading the baked PNG from the themes folder.
  // --freeze pauses every animation inside the layers, so two renders can be compared pixel for pixel.
  if (process.argv.includes("--freeze")) for (const k of ["back", "front"]) farm[k] = farm[k].replace("<style>", "<style>*{animation-play-state:paused!important}");
  if (process.argv.includes("--freeze")) sky.svg = sky.svg.replace("<style>", "<style>*{animation-play-state:paused!important}");
  const out = arg("--html"), name = out.split(/[\\/]/).pop();
  const png = `file:///${pngFile.replaceAll("\\", "/")}`;
  writeFileSync(`${out}.css`, `html,body{margin:0;height:100%}i{position:fixed;inset:0}` +
    `.a{background:${dataUri(farm.back)} center bottom/cover no-repeat,${dataUri(sky.svg)} center bottom/cover no-repeat,${sky.colors.top}}` +
    `.b{background:url("${png}") center ${SCENE_Y}/${SCENE_W} auto no-repeat;image-rendering:pixelated;filter:${relit}}` +
    `body{--theme-background-image:url("${png}")}` + airshipCss("b::after", env, 0) +
    `.c{background:${dataUri(farm.front)} center bottom/cover no-repeat}`);
  writeFileSync(out, `<!doctype html><meta charset=utf-8><link rel=stylesheet href="${name}.css"><i class=a></i><i class=b></i><b></b><i class=c></i>`);
  console.log(summary);
} else {
  // light.mjs adds the light palette last, so it sees every UI color the dark theme ended up with.
  const views = readFileSync(join(dir, "views.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, " ");
  const themeOf = (css) => withLight({ ...JSON.parse(readFileSync(join(dir, "base.json"), "utf8")), css: css + views });
  let theme = themeOf(css);
  // Busy scenes can crowd T3's 100k cap. Those keep as many critters as fit, dropping from the end.
  for (let n = 20; theme.css.length > 99000 && n >= 0; n -= 2) theme = themeOf(build(farmLayers({ ...env, critters: n }).front));
  if (theme.css.length > 100000) throw new Error(`theme css is ${theme.css.length} chars; the limit is 100000`);
  const current = existsSync(themeFile) ? readFileSync(themeFile, "utf8") : "";
  const next = JSON.stringify(theme);
  if (current !== next) {
    writeFileSync(`${themeFile}.tick`, next);
    renameSync(`${themeFile}.tick`, themeFile);
  }
  console.log(`${summary} · theme ${theme.css.length}`);
}
