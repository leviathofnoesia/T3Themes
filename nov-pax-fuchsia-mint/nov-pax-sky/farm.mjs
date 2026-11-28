// Farm layers: the solarpunk valley in three parts.
//   static  scenery that never moves, in daylight colors. bake.mjs rasterizes it to the theme's PNG
//           background once per season; tick.mjs relights the PNG with a color-matrix filter.
//   back    behind the scenery: overcast deck, lightning, clouds, airship, birds.
//   front   everything that moves or glows: people, animals, train, rotors, lights, weather.
// Sky areas stay transparent so the sky layer shows through.
import { Px, rng, relight, anim, paint, mix, clamp, LINE_CSS } from "./px.mjs";
import { dayLife, nightLife, skyLife } from "./life.mjs";
import { weatherBack, weatherFront } from "./weather.mjs";
import { critters } from "./critters.mjs";
import { solarAwnings, gutters, waterworks, pollinatorStrips } from "./farm-details.mjs";

const SEASON = [
  // [months, leaf light, leaf mid, leaf dark, accent]
  [[2, 3, 4], "#8cc673", "#6aa95e", "#4c8a4c", "#e7b3ef"],
  [[5, 6, 7], "#79b866", "#5c9c56", "#417c45", "#ffbe98"],
  [[8, 9, 10], "#f2b15e", "#d9813f", "#a85a34", "#ffd25e"],
  [[11, 0, 1], "#b9c6c4", "#93a39e", "#6f7f7a", "#ffffff"],
];
export const seasonOf = (month) => SEASON.findIndex(([m]) => m.includes(month));

const PAL = {
  cn: "#294945", deep: "#287888", stream: "#5cd5c2", pv: "#24526c", pvh: "#7de5cd", lv: "#6bb657",
  cud: "#8f533b", cu: "#dc894f", cuf: "#f9b87c", flm: "#f585ba", fly: "#ffdf72", flc: "#82e4ce", flp: "#c399f4",
  cl: "#f7f2ea", cs: "#d9dcea", cb: "#bcc3da",
  m1: "#97a3cb", m2: "#8290bd", ms: "#eceef8",
  t1: "#e0e5f1", t2: "#b6bfd9", tg: "#7ab690", tg2: "#5f9d7c", tw: "#7581a8",
  h1: "#90b5a4", h2: "#7ba694", tk: "#edf0f6", tp: "#aab3cc",
  g1: "#9bd481", g2: "#75bb72", g3: "#569e68", g4: "#438758", g5: "#326b4c", g6: "#27573e",
  e2: "#5e3f30", sd: "#e5d0a0", sd2: "#cdb487",
  w1: "#a5744f", w2: "#7a5238", w3: "#c99c6c",
  hw: "#f6ecd8", hw2: "#dccdb0", rf: "#5c9a5c", rf2: "#7fbb6c", sp: "#36518f", sp2: "#8098da",
  gl: "#c6e8ef", gf: "#f4fbf8", wa: "#5b9cc4", wa2: "#86c2dc", wh: "#e8f8fb",
  L: "#d0a3da", P: "#7d8fd8", T: "#6fb4c4", S: "#7cb8a7", G: "#8fbf8a", K: "#ffbe98",
  yl: "#ffd25e", br: "#7a4d2a", rd: "#e46a5a", or: "#f39a4c", wt: "#fbf6ee", gy: "#a9b1ba", dk: "#2d3535",
  s1: "#f3cba9", s2: "#c98e66", s3: "#8a5a3f", r1: "#3a2a24", r2: "#b8643a", r3: "#efd9a0", r4: "#5a3a7a", pt: "#3f4c6d", p2: "#5d6b5b",
  fx: "#e98b4a", fw: "#fff1e0", ow: "#8a6a52", ow2: "#c9ab86", cat: "#4a4458", fr: "#7fbf6a", sn: "#c9d2ea",
};
// Emissive colors ignore the night relight.
const GLOW = { xw: "#ffd98e", xg: "#ffc970", xl: "#eab8f4", xf: "#ff9a4a", xF: "#ffe28a", xy: "#eaff9c", xP: "#a9b8ff", xT: "#93e4f0", xK: "#ffd2b4", xs: "#fff4d0", xo: "#ffe9a8" };
export const RAINBOW = ["L", "P", "T", "S", "G", "K"];

const PEAKS = [[36, 36], [140, 24], [246, 48], [350, 28], [466, 42], [604, 34]];
export const ground = {
  mtn: (x) => Math.min(176, ...PEAKS.map(([p, h]) => 174 - h + Math.abs(x - p) * 0.62)),
  far: (x) => 177 + 5 * Math.sin(x / 41) + 3 * Math.sin(x / 17 + 2),
  mid: (x) => 198 + 8 * Math.sin(x / 63 + 0.4) + 4 * Math.sin(x / 21 + 1.3),
  near: (x) => 241 + 5 * Math.sin(x / 50 + 2),
  fore: (x) => 279 + 3 * Math.sin(x / 40),
  river: (y) => [470 - (y - 192) * 1.9 + 14 * Math.sin((y - 192) / 18), 2 + (y - 192) * 0.15],
  path: (y) => [292 + (y - 238) * 0.52 + 6 * Math.sin((y - 238) / 20), 3 + (y - 238) * 0.13],
};

const BASE_KF = "@keyframes fl{50%{opacity:0}}@keyframes spin{to{transform:rotate(120deg)}}@keyframes sway{50%{transform:rotate(6deg)}}@keyframes dr{from{transform:translateX(-140px)}to{transform:translateX(780px)}}";

// One layer as an SVG document. Only the palette classes and keyframes it uses are included.
function layerSvg(items, defs, kf, colors) {
  const body = `<defs>${defs.join("")}</defs>${items.map((o) => (typeof o === "string" ? o : o.svg())).join("")}`;
  const used = new Set([...body.matchAll(/class='([^']+)'/g)].flatMap((m) => m[1].split(" ")));
  const css = [...used].filter((c) => colors[c]).map((c) => paint(c, colors[c])).join("") + LINE_CSS +
    ".pw{fill:url(#w)}.pg{fill:url(#v)}.pl{fill:url(#l)}.pz{fill:url(#z)}.pw,.pg,.pl,.pz{stroke:none}" +
    (used.has("gs") ? `.gs{fill:none;stroke:${colors.gf};stroke-width:1}` : "");
  const anims = new Set([...body.matchAll(/animation:([\w-]+) /g)].map((m) => m[1]));
  const keep = [...kf.matchAll(/@keyframes ([\w-]+)\{(?:[^{}]|\{[^{}]*\})*\}/g)].filter((m) => anims.has(m[1])).map((m) => m[0]).join("");
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360' preserveAspectRatio='xMidYMax slice' shape-rendering='crispEdges'><style>${css}${keep}${keep ? "@media(prefers-reduced-motion:reduce){g{animation:none!important}}" : ""}</style>${body}</svg>`;
}

export function farmLayers(env) {
  const { T, li, month } = env;
  const sinks = { s: [], b: [], f: [] }, defs = { s: [], b: [], f: [] };
  const ctx = { env, ground, T, kf: "" };
  // Route L()/add() to one layer at a time; front() and glow() always go to the front.
  const to = (k) => { ctx.out = sinks[k]; ctx.defs = defs[k]; };
  ctx.L = () => { const p = new Px(); ctx.out.push(p); return p; };
  ctx.add = (s) => ctx.out.push(s);
  ctx.front = (s) => sinks.f.push(s);
  ctx.glow = (inner) => sinks.f.push(`<g opacity='${li.toFixed(2)}'>${inner}</g>`);
  const { L, add, front: F, glow } = ctx;
  const season = SEASON[seasonOf(month)];
  const storm = clamp(env.wx.gloom * 1.4); // rain clouds go slate grey
  const pal = { ...PAL, c1: season[1], c2: season[2], c3: season[3], c4: season[4] };
  const r = rng(7);

  to("b");
  weatherBack(ctx); // overcast deck, lightning
  skyLife(ctx); // clouds, airship, birds, kite
  to("s");

  // Mountains with snow caps and shaded east faces.
  const m = L().hill("m1", ground.mtn, { bottom: 210 });
  m.hill("m2", (x) => (x > PEAKS.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a))[0] ? ground.mtn(x) : 210), { bottom: 210 });
  for (const [p, h] of PEAKS) if (h > 33) for (let dy = 0; dy < 6; dy++) { const w = dy / 0.62; m.r("ms", p - w, 174 - h + dy, 2 * w + 1 - (dy > 4 ? r() * 3 : 0), 1); }

  // Garden city: towers wrapped in terraces, one rainbow spire, one tree tower.
  const city = L();
  const lit = new Px();
  const litCells = [];
  for (let cy = 2; cy < 21; cy += 7) for (let cx = 0; cx < 15; cx += 3) if (r() < 0.6) litCells.push(`<path class='${r() < 0.15 ? RAINBOW_GLOW(r) : "xw"}' d='M${cx} ${cy}h1v2h-1z'/>`);
  defs.s.push(
    "<pattern id='w' width='3' height='7' patternUnits='userSpaceOnUse'><path class='tw' d='M0 2h1v2H0z'/></pattern>",
    "<pattern id='v' width='5' height='7' patternUnits='userSpaceOnUse'><path class='tg' d='M0 5h5v2H0z'/><path class='tg2' d='M1 0h1v1H1zM3 0h1v2H3z'/></pattern>",
    "<pattern id='z' width='11' height='7' patternUnits='userSpaceOnUse'><path class='wt' d='M2 1h1v1H2zM8 4h1v1H8zM5 6h1v1H5z'/></pattern>",
  );
  defs.f.push(`<pattern id='l' width='15' height='21' patternUnits='userSpaceOnUse'>${litCells.join("")}</pattern>`);
  const TOWERS = [[512, 9, 136], [522, 15, 114], [538, 10, 122], [550, 9, 98], [561, 14, 116], [577, 10, 128], [589, 18, 108], [609, 9, 124], [620, 13, 112], [634, 10, 132]];
  for (const [x, w, top] of TOWERS) {
    city.r("t1", x, top, w, 190 - top).r("t1", x + 1, top - 1, w - 2, 1).r("t2", x + w - Math.max(2, w >> 2), top, Math.max(2, w >> 2), 190 - top);
    city.r("pw", x + 2, top + 2, w - 4, 184 - top).r("pg", x - 1, top + 3, w + 2, 184 - top);
    lit.r("pl", x + 2, top + 2, w - 4, 184 - top);
  }
  solarAwnings(city, TOWERS);
  city.r("t1", 537, 130, 14, 3).r("tg", 537, 129, 14, 1); // sky bridge
  RAINBOW.forEach((c, i) => city.r(c, 550, 98 + i * 2, 9, 2));
  city.r("tk", 553, 72, 3, 26).r("tp", 555, 72, 1, 26);
  const tipGlow = `<g style='${anim(T, "fl", 2)}'>${new Px().r("xK", 553, 70, 3, 2).svg()}</g>`;
  for (const [cx, cy, rr, c] of [[598, 104, 11, "c3"], [594, 100, 8, "c2"], [591, 97, 4, "c1"]]) city.disc(c, cx, cy, rr);
  for (let k = 0; k < 14; k++) city.r("c4", 589 + r() * 18, 96 + r() * 14);
  glow(lit.svg() + tipGlow);

  // Wind turbines on the far ridge; two rotor sizes drawn once and reused.
  const tur = L();
  for (const [id, len] of [["r0", 16], ["r1", 10]]) {
    const b = new Px();
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3;
      for (let s = 2; s < len; s++) b.r("tk", Math.cos(a) * s, Math.sin(a) * s, s < 6 ? 2 : 1, s < 6 ? 2 : 1);
    }
    defs.f.push(`<g id='${id}'>${b.svg()}</g>`);
  }
  for (const [x, hgt, i] of [[52, 46, 0], [96, 52, 1], [140, 44, 2], [184, 32, 3], [214, 28, 4]]) {
    const base = ground.far(x) + 3;
    tur.r("tk", x, base - hgt, 2, hgt).r("tp", x + 1, base - hgt, 1, hgt).r("tk", x - 1, base - hgt - 2, 4, 3);
    F(`<g transform='translate(${x + 1} ${base - hgt - 1})'><g style='${anim(T, "spin", 4, { off: i * 0.75 })}'><use href='#r${hgt > 40 ? 0 : 1}'/></g></g>`);
  }

  // Far hills, then the maglev viaduct and its train.
  L().hill("h1", ground.far, { bottom: 230 }).hill("h2", (x) => ground.far(x) + 2, { bottom: 230 });
  const via = L().r("tk", 0, 188, 640, 3).r("tp", 0, 191, 640, 1);
  for (let x = 10; x < 640; x += 48) via.r("tp", x, 191, 3, 16);
  to("f");
  skyLife.train(ctx);
  to("s");

  // Mid hills with the rainbow flower fields.
  const mid = L().hill("g1", ground.mid, { bottom: 260 }).hill("g2", (x) => ground.mid(x) + 2, { bottom: 260 });
  RAINBOW.forEach((c, k) => {
    const t = (x) => ground.mid(x) + 6 + k * 5 + k * k * 0.3;
    mid.band(c, 14 + k * 4, 236 - k * 3, t, (x) => t(x) + 3 + k * 0.5);
    mid.band(RAINBOW[5 - k], 408 - k * 3, 640, (x) => t(x) - 4, (x) => t(x) - 1 + k * 0.5);
  });
  add(`<g opacity='.5'>${new Px().hill("pz", (x) => ground.mid(x) + 4, { bottom: 250 }).svg()}</g>`);
  const orch = L();
  for (let x = 252; x < 404; x += 17) { const y = ground.mid(x) + 1; orch.r("w2", x, y - 3, 1, 5).disc("c3", x, y - 6, 4).disc("c2", x - 1, y - 7, 3).r("c4", x + 1, y - 6).r("c4", x - 2, y - 4); }

  // Near meadow, foreground ground, path, river, bridge.
  const g = L().hill("g2", ground.near, { bottom: 300 }).hill("g3", (x) => ground.near(x) + 1, { bottom: 300 });
  g.hill("g4", ground.fore, { bottom: 340 }).hill("g5", (x) => 331 + 2 * Math.sin(x / 30), { bottom: 352 }).r("g6", 0, 350, 640, 10);
  const path = L();
  for (let y = 238; y < 360; y += 2) { const [c, w] = ground.path(y); path.r("sd", c - w, y, 2 * w, 2).r("sd2", c + w - 1, y, 1, 2); }
  const river = L();
  const shim = [new Px(), new Px()];
  river.ellipse("wa", 416, 231, 12, 3).r("wa2", 408, 229, 6, 1);
  for (let y = 230; y < 360; y += 2) {
    const [c, w] = ground.river(y);
    river.r("wa", c - w / 2, y, w, 2).r("wa2", c - w / 2, y, 1, 2);
    if (y % 6 === 0 && (y < 270 || y > 284)) shim[(y / 6) % 2].r("wh", c - w / 2 + r() * w * 0.8, y, Math.max(1, w / 6), 1);
  }
  shim.forEach((s, i) => F(`<g style='${anim(T, "fl", 3, { off: i * 1.5 })}'>${s.svg()}</g>`));
  const br = L().r("w3", 296, 274, 30, 7);
  for (let x = 298; x < 326; x += 3) br.r("w1", x, 274, 1, 7);
  br.r("w2", 296, 272, 30, 1).r("w2", 296, 271, 1, 3).r("w2", 325, 271, 1, 3).r("w2", 296, 281, 30, 1);

  waterworks(L());

  // Solar array.
  const sol = L();
  const glint = new Px();
  for (let k = 0; k < 3; k++) for (let j = 0; j < 7; j++) {
    const x = 112 - k * 4 + j * 15, y = 244 + k * 7;
    sol.r("gy", x + 2, y + 5, 1, 2).r("gy", x + 10, y + 5, 1, 2).r("sp", x, y, 13, 5).r("sp2", x, y, 13, 1).r("sp2", x + 6, y, 1, 5);
    glint.r("wh", x + 2 + k, y + 1, 2, 1);
  }
  F(`<g style='${anim(T, "fl", 6)}'>${glint.svg()}</g>`);

  // Farmhouse with a living roof and solar shingles.
  const h = L().r("gy", 256, 236, 68, 3).r("hw", 260, 212, 60, 25).r("hw2", 314, 212, 6, 25).r("hw2", 260, 212, 60, 2);
  for (let i = 0; i < 14; i++) h.r(i < 2 ? "rf2" : i > 9 ? "sp" : "rf", 266 - i * 0.9, 198 + i, 48 + i * 1.8, 1);
  for (let x = 258; x < 322; x += 4) h.r("sp2", x, 208, 1, 4);
  for (let i = 0; i < 16; i++) h.r(RAINBOW[i % 6], 267 + r() * 44, 199 + r() * 8);
  h.r("w1", 260, 212, 1, 25).r("w1", 319, 212, 1, 25).r("w1", 260, 224, 60, 1);
  h.disc("L", 272, 221, 4).disc("gl", 272, 221, 3).r("K", 286, 227, 9, 10).r("K", 287, 226, 7, 1).r("yl", 293, 232);
  h.r("w1", 301, 216, 14, 10).r("gl", 302, 217, 12, 8).r("w1", 308, 217, 1, 8).r("w1", 302, 221, 12, 1);
  h.r("w2", 300, 226, 16, 2);
  for (let x = 301; x < 316; x += 2) h.r(RAINBOW[x % 6], x, 225);
  h.r("gy", 306, 188, 1, 11).r("w2", 324, 228, 6, 10).r("gy", 324, 230, 6, 1).r("gy", 324, 235, 6, 1).r("gy", 297, 223, 2, 2);
  F(`<g style='${anim(T, "fl", 1)}'>${new Px().r("tk", 303, 188, 7, 1).r("tk", 304, 191, 5, 1).svg()}</g>`);
  glow(new Px().disc("xw", 272, 221, 3).r("xw", 302, 217, 6, 4).r("xw", 309, 222, 5, 3).r("xs", 297, 223, 2, 2).svg() +
    `<g opacity='.2'>${new Px().disc("xg", 297, 224, 6).svg()}</g>`);

  gutters(h);

  // Geodesic greenhouse: soil and plants are baked; the lilac grow light, glass and frame
  // sit in the front layer so the light stays under the glass.
  const gh = L();
  const R = 30, gx = 368, gy = 238;
  for (let dy = -R; dy <= 0; dy++) gh.r("g5", gx - Math.sqrt(R * R - dy * dy), gy + dy, 2 * Math.sqrt(R * R - dy * dy), 1);
  for (let i = 0; i < 18; i++) { const x = gx - 24 + r() * 48; gh.disc(i % 2 ? "g2" : "g1", x, gy - 3 - r() * 8, 2 + (r() * 3) | 0); }
  for (let i = 0; i < 14; i++) gh.r(["rd", "yl", "L", "K"][i % 4], gx - 22 + r() * 44, gy - 4 - r() * 12);
  const grow = new Px();
  for (let dy = -26; dy < 0; dy += 2) grow.r("xl", gx - Math.sqrt(26 * 26 - dy * dy), gy + dy, 2 * Math.sqrt(26 * 26 - dy * dy), 2);
  F(`<g opacity='${(0.2 + 0.65 * li).toFixed(2)}'>${grow.svg()}</g>`);
  const glass = new Px();
  for (let dy = -R; dy <= 0; dy++) glass.r("gl", gx - Math.sqrt(R * R - dy * dy), gy + dy, 2 * Math.sqrt(R * R - dy * dy), 1);
  F(`<g opacity='.42'>${glass.svg()}</g>`);
  const fr = new Px();
  for (let dy = -R; dy <= 0; dy++) {
    const w = Math.sqrt(R * R - dy * dy);
    fr.r("gf", gx - w, gy + dy).r("gf", gx + w - 1, gy + dy);
    if (dy % 7 === 0) fr.r("gf", gx - w, gy + dy, 2 * w, 1);
  }
  F(`<path class='gs' d='${[-0.66, -0.33, 0, 0.33, 0.66].map((k) => "M" + Array.from({ length: 11 }, (_, i) => { const dy = -R + i * 3; return `${Math.round(gx + k * Math.sqrt(R * R - dy * dy))} ${gy + dy}`; }).join("L")).join("")}'/>`);
  fr.r("gf", gx - 3, gy - R - 2, 6, 2).r("gy", gx - R - 2, gy, 2 * R + 4, 2);
  for (let i = 0; i < 7; i++) fr.r("wt", gx - 18 + i * 2, gy - 22 + i);
  F(fr.svg());

  // Rainbow beehives.
  const hv = L();
  for (let i = 0; i < 4; i++) {
    const x = 440 + i * 10;
    hv.r("w2", x, 262, 8, 2);
    for (let j = 0; j < 3; j++) hv.r(RAINBOW[(i * 3 + j) % 6], x, 259 - j * 3, 8, 3);
    hv.r("wt", x - 1, 251, 10, 2);
  }

  // Big tree with a swing, fallen leaves in autumn.
  const tr = L().r("w2", 12, 196, 10, 98).r("w1", 13, 200, 2, 90).r("w2", 22, 210, 24, 3).r("w2", 8, 290, 18, 4);
  for (const [cx, cy, rr] of [[18, 172, 26], [42, 188, 17], [2, 194, 15], [24, 202, 12]]) tr.disc("c3", cx, cy, rr, 2);
  for (const [cx, cy, rr] of [[15, 168, 21], [39, 184, 13], [0, 190, 11]]) tr.disc("c2", cx, cy, rr, 2);
  for (const [cx, cy, rr] of [[10, 162, 10], [35, 180, 6]]) tr.disc("c1", cx, cy, rr);
  for (let i = 0; i < 40; i++) tr.r("c4", -6 + r() * 64, 152 + r() * 44);
  if (month >= 8 && month <= 10) for (let i = 0; i < 30; i++) tr.r(i % 2 ? "c1" : "c2", r() * 80, 288 + r() * 12);

  // Firepit, fence, bunting gate, path lanterns.
  const fp = L().r("gy", 172, 284, 12, 2).r("dk", 174, 283, 8, 1);
  for (let x = 0; x < 58; x += 8) fp.r("w3", x, 276, 2, 12);
  for (let x = 600; x < 640; x += 8) fp.r("w3", x, 282, 2, 12);
  fp.r("w3", 0, 279, 58, 1).r("w3", 0, 284, 58, 1).r("w3", 600, 285, 40, 1).r("w3", 600, 290, 40, 1);
  fp.r("w1", 236, 262, 2, 38).r("w1", 386, 262, 2, 38);
  const bulbs = new Px();
  for (let x = 238; x < 386; x += 2) {
    const u = (x - 238) / 148, y = 263 + 14 * 4 * u * (1 - u);
    fp.r("w2", x, y);
    if ((x - 238) % 10 === 4) { const c = RAINBOW[((x - 238) / 10) % 6 | 0]; fp.r(c, x - 2, y + 1, 5, 1).r(c, x - 1, y + 2, 3, 2).r(c, x, y + 4); }
    if ((x - 238) % 10 === 8) bulbs.r("xF", x, y + 1);
  }
  const lamps = new Px();
  for (const y of [258, 300, 336]) { const [c, w] = ground.path(y); fp.r("w2", c - w - 4, y - 8, 1, 9).r("gy", c - w - 5, y - 10, 3, 2); lamps.r("xF", c - w - 5, y - 10, 3, 2); }
  glow(`<g style='${anim(T, "fl", 3)}'>${bulbs.svg()}</g>` + lamps.svg() + `<g opacity='.16'>${[258, 300, 336].map((y) => new Px().disc("xg", ground.path(y)[0] - ground.path(y)[1] - 4, y - 9, 6).svg()).join("")}</g>`);

  // Sunflowers, swaying.
  for (let i = 0; i < 6; i++) {
    const x = 206 + i * 6, base = 298, hgt = 22 + (i % 3) * 4;
    const s = new Px().r("g4", 0, -hgt, 1, hgt).r("g3", -2, -hgt / 2, 2, 1).r("g3", 1, -hgt / 2 + 3, 2, 1).disc("yl", 0, -hgt - 2, 3).r("br", -1, -hgt - 3, 2, 2);
    F(`<g transform='translate(${x} ${base})'><g style='${anim(T, "sway", 4, { off: i * 0.5, steps: 8 })}'>${s.svg()}</g></g>`);
  }

  // Raised beds.
  const bd = L();
  for (const [x, y, w, kind] of [[58, 300, 138, 0], [70, 318, 138, 1], [404, 304, 186, 2], [418, 324, 186, 3]]) {
    bd.r("w1", x, y, w, 12).r("w2", x, y + 10, w, 2).r("e2", x + 2, y + 2, w - 4, 7);
    for (let cx = x + 4; cx < x + w - 4; cx += kind === 2 ? 12 : 7) {
      if (kind === 0) bd.r(cx % 3 ? "g1" : "P", cx, y - 1, 4, 3).r("g2", cx + 1, y + 1, 2, 2);
      if (kind === 1) bd.r("g2", cx, y - 3, 1, 4).r("g2", cx + 2, y - 2, 1, 3).r("or", cx, y + 2, 3, 1);
      if (kind === 2) { bd.r("w3", cx, y - 10, 1, 12).r("g3", cx - 2, y - 8, 5, 8); for (let k = 0; k < 3; k++) bd.r("rd", cx - 2 + r() * 5, y - 8 + r() * 7); }
      if (kind === 3) bd.r("g3", cx, y - 3, 1, 4).r(RAINBOW[(cx >> 2) % 6], cx - 1, y - 5, 3, 2);
    }
  }

  pollinatorStrips(L());

  // Foreground grass and wildflowers.
  const fg = L();
  for (let i = 0; i < 45; i++) { const x = r() * 640, y = 344 + r() * 14; fg.r("g4", x, y, 1, 3).r("g4", x + 2, y + 1, 1, 2).r("g3", x + 1, y - 1, 1, 4); }
  for (let i = 0; i < 40; i++) fg.r(RAINBOW[i % 6], r() * 640, 340 + r() * 18);

  to("f");
  dayLife.mid(ctx);
  dayLife.fore(ctx);
  nightLife(ctx);
  // Critters arrive one add() at a time. env.critters caps how many, so a scene that would pass T3's
  // size cap drops the last few instead of all of them (undefined = all).
  { let n = 0; const add = ctx.add; ctx.add = (s) => (env.critters == null || n++ < env.critters) && add(s); critters(ctx); ctx.add = add; }
  weatherFront(ctx); // rain, snow, fog, lightning flash

  const lit_ = { ...Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, relight(v, env)])), ...GLOW };
  const clouds = { cl: relight(mix(PAL.cl, "#8e95a4", storm), env), cs: relight(mix(PAL.cs, "#767e8f", storm), env), cb: relight(mix(PAL.cb, "#5d6476", storm), env) };
  const kf = BASE_KF + ctx.kf;
  return {
    static: layerSvg(sinks.s, defs.s, "", { ...pal, ...GLOW }),
    back: layerSvg(sinks.b, defs.b, kf, { ...lit_, ...clouds }),
    front: layerSvg(sinks.f, defs.f, kf, lit_),
  };
}

const RAINBOW_GLOW = (r) => ["xP", "xT", "xK", "xl"][(r() * 4) | 0];
