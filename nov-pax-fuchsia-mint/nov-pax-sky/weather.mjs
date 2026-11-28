// Real weather for the sky clock. Current conditions come from Open-Meteo (free, no key) and
// are cached in weather.json for 10 minutes, so the 2-minute ticks call the API ~6 times an hour.
// If the API is unreachable, the last reading is used for up to 3 hours, then clear skies.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { Px, rng, anim, clamp, mix, relight, paint } from "./px.mjs";

const FRESH = 10 * 60e3, STALE = 3 * 3600e3;
const CLEAR = { code: 0, cover: 20, precip: 0, wind: 8, windFrom: 90, temp: null };

export async function readWeather(dir, lat, lng) {
  const file = join(dir, "weather.json");
  const cached = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  const here = cached?.lat === lat && cached?.lng === lng;
  if (here && Date.now() - cached.at < FRESH) return cached;
  try {
    const q = "weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m,temperature_2m";
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=${q}&wind_speed_unit=mph&temperature_unit=fahrenheit`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`open-meteo ${res.status}`);
    const { current: c } = await res.json();
    const w = { at: Date.now(), lat, lng, code: c.weather_code, cover: c.cloud_cover, precip: c.precipitation, wind: c.wind_speed_10m, windFrom: c.wind_direction_10m, temp: c.temperature_2m };
    writeFileSync(file, JSON.stringify(w));
    return w;
  } catch {
    return here && Date.now() - cached.at < STALE ? cached : CLEAR;
  }
}

// WMO weather code → what the scene draws. rain/snow are 0–3 intensity.
const RAIN = { 51: 1, 53: 1, 55: 2, 56: 1, 57: 2, 61: 1, 63: 2, 65: 3, 66: 1, 67: 3, 80: 1, 81: 2, 82: 3 };
const SNOW = { 71: 1, 73: 2, 75: 3, 77: 1, 85: 1, 86: 3 };
export function weatherFx(w) {
  const c = w.code ?? 0;
  const storm = c >= 95;
  const rain = storm ? 3 : RAIN[c] ?? 0;
  const snow = SNOW[c] ?? 0;
  const fog = c === 45 || c === 48;
  const cover = Math.max(w.cover ?? 0, rain || snow ? 85 : 0, fog ? 80 : 0);
  const gloom = clamp(clamp((cover - 50) / 50) * 0.4 + rain * 0.12 + snow * 0.06 + (storm ? 0.15 : 0) + (fog ? 0.25 : 0));
  const wind = w.wind ?? 8;
  // The view faces south, so wind out of the east carries things left → right.
  return { code: c, cover, rain, snow, storm, fog, gloom, wind, east: Math.sin(((w.windFrom ?? 90) * Math.PI) / 180) >= 0, temp: w.temp };
}

// Behind the farm: an overcast deck that thickens with cloud cover, and lightning in storms.
export function weatherBack(ctx) {
  const { env, L, add, T } = ctx;
  const { wx } = env;
  const deck = clamp((wx.cover - 70) / 30);
  const base = 8 + deck * 34;
  if (deck > 0) {
    const edge = (x) => base + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9 + 1);
    L().band("cb", 0, 640, () => 0, (x) => edge(x) + 7).band("cs", 0, 640, () => 0, (x) => edge(x) + 2).band("cl", 0, 640, () => 0, (x) => base - 8 + 4 * Math.sin(x / 31 + 2));
  }
  ctx.kf = (ctx.kf ?? "") + "@keyframes lf{0%,100%{opacity:0}87.5%{opacity:1}89.58%{opacity:0}91.67%{opacity:1}93.75%{opacity:0}}";
  if (!wx.storm) return;
  const r = rng(env.seed + Math.floor(T / 120));
  const p = new Px();
  let x = 60 + r() * 520, y = base + 6;
  while (y < 178) {
    const h = 3 + ((r() * 5) | 0);
    p.r("xs", x, y, 1, h);
    if (r() < 0.2) p.line("xs", x, y + h, x + (r() < 0.5 ? -8 : 8), y + h + 10);
    y += h;
    x += (r() < 0.5 ? -1 : 1) * (1 + ((r() * 2) | 0));
  }
  add(`<g style='${anim(T, "lf", 12, { timing: "steps(1)" })}'>${p.svg()}</g>`);
}

// In front of everything: rain or snow sheets slanted by the wind, splashes, fog, flashes.
export function weatherFront(ctx) {
  const { env, add, T } = ctx;
  const { wx } = env;
  const soft = (c) => mix(relight(c, env), c, 0.3);
  const tile = (id, cls, n, len, seed) => {
    const r = rng(seed), p = new Px();
    for (let i = 0; i < n; i++) p.r(cls, (r() * 48) | 0, (r() * (48 - len)) | 0, 1, len);
    ctx.defs.push(`<pattern id='${id}' width='48' height='48' patternUnits='userSpaceOnUse'>${p.svg()}</pattern>`);
  };
  const sheet = (id, d, slant, op) => add(`<g opacity='${op}' transform='skewX(${slant.toFixed(1)})'><g style='${anim(T, "wf", d)}'><path fill='url(#${id})' d='M-220-48h1080v408H-220z'/></g></g>`);
  const lean = (wx.east ? 1 : -1) * clamp(wx.wind * 0.9, 4, 24);
  let css = "@keyframes wf{to{transform:translateY(48px)}}" + paint("zr", soft("#dbe6f2")) + paint("zs", soft("#fbfbff")) + paint("zf", soft("#e4e9ee"));
  if (wx.rain) {
    tile("R1", "zr", [0, 8, 14, 22][wx.rain], 3, 11);
    tile("R2", "zr", [0, 5, 9, 14][wx.rain], 5, 12);
    sheet("R1", 1, lean, 0.3);
    sheet("R2", 0.5, lean, [0, 0.45, 0.6, 0.7][wx.rain]);
    const r = rng(env.seed);
    const sp = Array.from({ length: 4 }, () => new Px());
    for (let i = 0; i < 8 * wx.rain; i++) { const x = (r() * 640) | 0, y = (250 + r() * 106) | 0; sp[i % 4].r("zr", x - 1, y).r("zr", x + 1, y).r("zr", x, y - 1); }
    sp.forEach((p, k) => add(`<g style='${anim(T, "fl", 1, { off: k * 0.25 })}'>${p.svg()}</g>`));
  }
  if (wx.snow) {
    tile("S1", "zs", [0, 8, 14, 22][wx.snow], 1, 13);
    tile("S2", "zs", [0, 5, 9, 14][wx.snow], 1, 14);
    sheet("S1", 12, lean / 2, 0.6);
    sheet("S2", 6, lean / 2, 0.9);
  }
  if (wx.fog) for (const [y, h, o] of [[0, 360, 0.18], [120, 110, 0.3], [150, 60, 0.3], [166, 34, 0.3], [190, 170, 0.22], [236, 124, 0.12]]) add(`<g opacity='${o}'>${new Px().r("zf", 0, y, 640, h).svg()}</g>`);
  if (wx.storm) add(`<g opacity='.3'><g style='${anim(T, "lf", 12, { timing: "steps(1)" })}'><path class='xs' d='M0 0h640v360H0z'/></g></g>`);
  ctx.kf += css;
}
