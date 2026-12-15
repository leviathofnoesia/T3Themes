// Sky layer: banded pixel sky, real sun, real moon (phase + lit limb toward the sun),
// and the real star field for this place and minute. Drawn under the farm layer.
import { STARS, FIGURES, horizontal } from "./astro.mjs";
import { Px, rng, clamp, mix, dull, anim, paint, LINE_CSS } from "./px.mjs";

export const W = 640, H = 360, HZ = 184;
const deg = Math.PI / 180;

// Screen position for alt/az (radians, az from south toward west). The view faces south.
// Altitude is stretched near the horizon so distant hills only hide the first few degrees;
// rise and set still happen at the real moment (alt 0 sits on the horizon line).
export const project = (alt, az) => [320 + (az / deg / 120) * 320, alt > 0 ? HZ - (HZ - 6) * (alt / deg / 90) ** 0.45 : HZ - alt / deg * 4];

// [sun altitude°, zenith, middle, horizon]
const SKY = [
  [-90, "#060a1c", "#0a1330", "#121c40"],
  [-15, "#070c22", "#0e1838", "#18244c"],
  [-9, "#121a44", "#262f6a", "#4a4884"],
  [-5, "#24326d", "#6856ad", "#ee849e"],
  [-1.5, "#3d54a0", "#b17bc6", "#ff996d"],
  [2, "#5476bb", "#ae9bd0", "#ffc4a0"],
  [7, "#5e8ecf", "#a8c2e6", "#f6dcc6"],
  [15, "#458edb", "#83cbec", "#ffedcd"],
  [90, "#327cce", "#74c9ee", "#ffebc5"],
];

export function skyColors(alt) {
  let i = SKY.findIndex((s) => s[0] > alt);
  if (i <= 0) i = i === 0 ? 1 : SKY.length - 1;
  const [a, b] = [SKY[i - 1], SKY[i]];
  const t = clamp((alt - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((k) => mix(a[k], b[k], t));
}

const TINT = { Betelgeuse: "w", Aldebaran: "w", Antares: "w", Arcturus: "w", Pollux: "w", Rigel: "b", Vega: "b", Sirius: "b", Spica: "b", Regulus: "b" };

// Annual meteor showers: [name, month (0-11), peak day, ZHR, radiant RA hours, Dec°, half-width days].
const SHOWERS = [
  ["Quadrantids", 0, 3, 110, 15.3, 49, 0.6], ["Lyrids", 3, 22, 18, 18.1, 34, 1], ["Eta Aquariids", 4, 6, 50, 22.5, -1, 3],
  ["Perseids", 7, 12, 100, 3.2, 58, 2.5], ["Orionids", 9, 21, 20, 6.3, 16, 2.5], ["Leonids", 10, 17, 15, 10.2, 22, 1],
  ["Geminids", 11, 14, 150, 7.5, 33, 1], ["Ursids", 11, 22, 10, 14.5, 75, 0.7],
];
// The shower in season at `date` with its current hourly rate, or null.
export function showerAt(date) {
  let best = null;
  for (const [name, mo, day, zhr, ra, dec, wd] of SHOWERS)
    for (const y of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
      const days = (date - new Date(y, mo, day, 12)) / 86400000;
      const rate = zhr * Math.exp(-((days / wd) ** 2));
      if (rate > 3 && (!best || rate > best.rate)) best = { name, rate, ra, dec };
    }
  return best;
}

// eclipse: { solar, lunar } 0–1 from tick.mjs (how much of the sun is covered, how deep the moon is in the umbra).
export function skySvg({ date, lat, lng, sunPos, moonPos, T, wx, eclipse = { solar: 0, lunar: 0 } }) {
  // A total eclipse darkens the sky as if the sun had set.
  const sunAlt = sunPos.alt / deg - 14 * eclipse.solar ** 4;
  const kfs = [];
  const [top, mid, hor] = skyColors(sunAlt).map((c) => dull(c, clamp(wx.gloom * 1.5)));
  // How much of the sun, moon and stars the cloud cover hides.
  const veil = clamp((wx.cover - 55) / 45);
  const px = new Px();
  const css = [];
  const defs = [];
  const fx = [];

  // Banded sky with dithered seams, thinner bands toward the horizon.
  const N = 12;
  let y = 0;
  const bands = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const c = u < 0.62 ? mix(top, mid, u / 0.62) : mix(mid, hor, (u - 0.62) / 0.38);
    const h = Math.round(26 - i * 1.6);
    bands.push([y, h, c]);
    y += h;
  }
  bands[N - 1][1] += 220 - y;
  // A single checker mask dithers every seam between sky bands.
  defs.push("<pattern id='dots' width='4' height='2' patternUnits='userSpaceOnUse'><path fill='white' d='M0 0h1v1H0zM2 1h1v1H2z'/></pattern><mask id='fade'><path fill='url(#dots)' d='M0 0h640v220H0z'/></mask>");
  const seams = new Px();
  bands.forEach(([by, bh, c], i) => {
    css.push(paint(`b${i}`, c));
    px.r(`b${i}`, 0, by, W, bh);
    if (i > 0) seams.r(`b${i}`, 0, by - 2, W, 2);
  });
  fx.push(`<g mask='url(#fade)'>${seams.svg()}</g>`);

  const [sx, sy] = project(sunPos.alt, sunPos.az);
  const [mx, my] = project(moonPos.alt, moonPos.az);

  // Twilight glow hugging the horizon around the sun's azimuth.
  const glow = clamp(1 - Math.abs(sunAlt - 1) / 11) * (1 - wx.gloom);
  if (glow > 0.02) {
    css.push(paint("gw", "#ffb08c", `;opacity:${(0.13 * glow).toFixed(3)}`));
    for (let k = 0; k < 4; k++) fx.push(new Px().ellipse("gw", sx, HZ + 6, 150 - k * 32, 46 - k * 9, 2).svg());
  }

  // Stars, washed out by twilight and moonlight.
  const dark = clamp((-sunAlt - 2) / 14);
  const moonUp = moonPos.alt > 0 ? moonPos.fraction : 0;
  const lim = -1.6 + dark * 7.2 - moonUp * 1.4 - (wx.cover / 100) * 5;
  const stars = [...STARS.map(([n, ra, dec, mag]) => ({ n, ra: ra * 15 * deg, dec: dec * deg, mag }))];
  const r = rng(1117);
  for (let i = 0; i < 260; i++) stars.push({ ra: r() * 2 * Math.PI, dec: Math.asin(2 * r() - 1), mag: 3.4 + r() * 2 });
  const at = new Map();
  const tw = [];
  for (const s of stars) {
    const p = horizontal(s.ra, s.dec, date, lat, lng);
    if (p.alt < 1 * deg) continue;
    const [x, y] = project(p.alt, p.az);
    if (s.n) at.set(s.n, [x, y]);
    const a = clamp((lim - s.mag) / 1.6);
    if (a < 0.1 || x < -2 || x > W + 2 || y < 0) continue;
    const q = Math.ceil(a * 4);
    const c = `s${TINT[s.n] ?? ""}${q}`;
    if (s.mag < 1.6 && q >= 3) {
      const g = new Px().r(c, x, y).r(`s${TINT[s.n] ?? ""}1`, x - 1, y).r(`s${TINT[s.n] ?? ""}1`, x + 1, y).r(`s${TINT[s.n] ?? ""}1`, x, y - 1).r(`s${TINT[s.n] ?? ""}1`, x, y + 1);
      tw.push(`<g style='${anim(T, "tw", 3 + (tw.length % 4), { off: tw.length * 1.25, steps: 4 * (3 + (tw.length % 4)) })}'>${g.svg()}</g>`);
    } else px.r(c, x, y);
  }
  for (const [k, c] of [["", "#f4f2ff"], ["w", "#ffd9b0"], ["b", "#d4e2ff"]])
    for (let q = 1; q <= 4; q++) css.push(paint(`s${k}${q}`, c, `;opacity:${q / 4}`));
  const fig = (dark * 0.2 - moonUp * 0.06) * (1 - wx.cover / 100);
  if (fig > 0.03) {
    css.push(paint("cf", "#b9c4ff", `;opacity:${fig.toFixed(3)}`));
    for (const [a, b] of FIGURES) {
      const [p, q] = [at.get(a), at.get(b)];
      if (!p || !q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 120) continue;
      const n = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]));
      for (let i = 3; i < n - 2; i += 3) px.r("cf", p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n);
    }
  }
  // Meteors: an occasional sporadic one, and more near a real shower's peak, flying away from its radiant.
  if (dark > 0.6) {
    const shower = showerAt(date);
    const p = shower && horizontal(shower.ra * 15 * deg, shower.dec * deg, date, lat, lng);
    const radiant = p && p.alt > 5 * deg ? project(p.alt, p.az) : null;
    const n = radiant ? 1 + Math.round(clamp(shower.rate / 25, 0, 5)) : 1;
    const mr = rng(Math.floor(date / 86400000) * 7 + 3);
    for (let i = 0; i < n; i++) {
      const P = i ? 31 + i * 13 : 240, x0 = 60 + mr() * 520, y0 = 14 + mr() * 80;
      let [dx, dy] = radiant ? [x0 - radiant[0], y0 - radiant[1]] : [-1, 0.45];
      const len = Math.hypot(dx, dy) || 1;
      [dx, dy] = [dx / len, dy / len];
      const s = new Px();
      for (let k = 0; k < 7; k++) s.r(k < 2 ? "s4" : k < 4 ? "s3" : "s2", x0 - dx * k * 2.5, y0 - dy * k * 2.5, 2, 1);
      const on = +(100 - (1.4 / P) * 100).toFixed(2);
      kfs.push(`@keyframes m${i}{0%,${on}%{opacity:0;transform:none}${(on + 0.1).toFixed(2)}%{opacity:1}100%{opacity:0;transform:translate(${Math.round(dx * 50)}px,${Math.round(dy * 50)}px)}}`);
      tw.push(`<g style='${anim(T, `m${i}`, P, { off: mr() * P, steps: P * 4 })}'>${s.svg()}</g>`);
    }
  }

  // Sun.
  if (sunPos.alt / deg > -2) {
    const hi = clamp(sunAlt / 14);
    css.push(paint("su", mix("#ffe0ae", "#fffbe8", hi)) + paint("sr", mix("#ff9f6e", "#ffe6a0", hi)) + paint("sg", mix("#ffb08c", "#fff1c4", hi)));
    css.push(`.sg1{opacity:.1}.sg2{opacity:.16}.sg3{opacity:.28}`);
    const rings = [15, 11, 8].map((rr, i) => new Px().disc(`sg sg${i + 1}`, sx, sy, rr).svg()).join("");
    const core = new Px().disc("sr", sx, sy, 6).disc("su", sx - 1, sy - 1, 4).svg();
    const rays = (o) => {
      const p = new Px();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 2 * Math.PI + o;
        p.r("sr", sx + Math.cos(a) * 9, sy + Math.sin(a) * 9).r("sg", sx + Math.cos(a) * 11, sy + Math.sin(a) * 11);
      }
      return p.svg();
    };
    const raysOn = sunAlt > 3 && wx.cover < 70 && !eclipse.solar ? `<g style='${anim(T, "fl", 2)}'>${rays(0)}</g><g style='${anim(T, "fl", 2, { off: 1 })}'>${rays(Math.PI / 8)}</g>` : "";
    // Solar eclipse: the real moon slides over the sun (0.27° of sky ≈ the 6px sun radius).
    let bite = "";
    if (eclipse.solar) {
      css.push(paint("ec", "#1a1830") + paint("co", "#f8f4ff", ";opacity:.45"));
      const k = 6 / 0.267, ox = (((moonPos.az - sunPos.az) / deg) * Math.cos(sunPos.alt)) * k, oy = (-(moonPos.alt - sunPos.alt) / deg) * k;
      bite = (eclipse.solar > 0.97 ? new Px().disc("co", sx, sy, 10).svg() : "") + new Px().disc("ec", sx + ox, sy + oy, 6).svg();
    }
    fx.push(`<g opacity='${(1 - 0.85 * veil).toFixed(2)}'>${rings}${raysOn}${core}${bite}</g>`);
  }

  // Moon: lit limb faces the sun, terminator from the real illuminated fraction.
  if (moonPos.alt > -1 * deg) {
    // Harvest moon: the full moon nearest the September equinox rises big and orange.
    const equinox = new Date(date.getFullYear(), 8, 22);
    const harvest = moonPos.fraction > 0.95 && Math.abs(date - equinox) < 15 * 86400000;
    const R = harvest ? 8 : 6;
    // Low moons warm toward orange through the thick air near the horizon.
    const warmth = clamp(1 - moonPos.alt / deg / 12) * 0.6 + (harvest ? 0.3 : 0);
    const v = [sx - mx, sy - my];
    const len = Math.hypot(...v) || 1;
    const [ux, uy] = [v[0] / len, v[1] / len];
    const m = new Px();
    const mr = rng(42);
    const mare = new Set(Array.from({ length: 9 }, () => `${Math.round(mr() * 8 - 4)},${Math.round(mr() * 8 - 4)}`));
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R + 2) continue;
        const [nx, ny] = [dx / R, dy / R];
        const xp = nx * ux + ny * uy;
        const yp = -nx * uy + ny * ux;
        const lit = xp > Math.sqrt(Math.max(0, 1 - yp * yp)) * (1 - 2 * moonPos.fraction);
        m.r(lit ? (mare.has(`${dx},${dy}`) ? "mm" : "ml") : "md", mx + dx, my + dy);
      }
    const night = dark;
    css.push(paint("ml", mix("#f4efdc", "#ffbe7a", clamp(warmth))) + paint("mm", mix("#d3cdb8", "#e09a5c", clamp(warmth))) + paint("md", "#2b355e", `;opacity:${(0.75 * night).toFixed(2)}`) + paint("mh", "#cfd9ff") + ".h1{opacity:.05}.h2{opacity:.08}");
    const halo = night > 0.3 ? new Px().disc("mh h1", mx, my, R + 7).svg() + new Px().disc("mh h2", mx, my, R + 3).svg() : "";
    // Lunar eclipse: Earth's shadow turns the moon blood red.
    const blood = eclipse.lunar ? (css.push(paint("mb", "#b5482f", `;opacity:${(0.85 * eclipse.lunar).toFixed(2)}`)), new Px().disc("mb", mx, my, R).svg()) : "";
    fx.push(`<g opacity='${((0.55 + 0.45 * night) * (1 - 0.8 * veil)).toFixed(2)}'>${halo}${m.svg()}${blood}</g>`);
  }

  const style = `${css.join("")}${LINE_CSS}@keyframes tw{50%{opacity:.4}}@keyframes fl{50%{opacity:0}}${kfs.join("")}@media(prefers-reduced-motion:reduce){g{animation:none!important}}`;
  return {
    svg: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMax slice' shape-rendering='crispEdges'><style>${style}</style><defs>${defs.join("")}</defs>${px.svg()}${fx.join("")}${tw.join("")}</svg>`,
    sun: [sx, sy],
    moon: [mx, my],
    colors: { top, mid, hor },
  };
}
