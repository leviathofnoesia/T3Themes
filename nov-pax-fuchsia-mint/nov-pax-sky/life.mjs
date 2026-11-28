// People, animals and traffic for the farm layer. Day crew and night crew swap with the sun.
import { Px, rng, anim, clamp, FPS } from "./px.mjs";

const RB = ["L", "P", "T", "S", "G", "K"];

// Keyframed route: pts are [x, y, facing(1|-1), holdSeconds?]. Every step lands on the FPS grid.
export function track(ctx, name, d, pts) {
  const dist = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const holds = pts.reduce((s, p) => s + (p[3] ?? 0), 0);
  const k = Math.max(0, d - holds) / (dist.reduce((s, v) => s + v, 0) || 1);
  const q = (s) => Math.max(1 / FPS, Math.round(s * FPS) / FPS);
  // The individual translate/scale properties compose like translate(…) scaleX(…), in fewer bytes.
  const at = (p) => `translate:${Math.round(p[0])}px ${Math.round(p[1])}px;scale:${p[2]} 1`;
  const frames = [];
  let t = 0;
  pts.forEach((p, i) => {
    const move = i < dist.length ? q(dist[i] * k) : 0;
    if (p[3]) { frames.push([t, at(p), 1]); t += q(p[3]); }
    frames.push([t, at(p), Math.max(1, Math.round(move * FPS))]);
    t += move;
  });
  ctx.kf = (ctx.kf ?? "") + `@keyframes ${name}{${frames.map(([s, v, n]) => `${+((s / t) * 100).toFixed(2)}%{${v};animation-timing-function:steps(${n})}`).join("")}}`;
  return (inner, off = 0) => `<g style='${anim(ctx.T, name, t, { off, timing: "linear" })}'>${inner}</g>`;
}

// A 5×10 person, feet at (x, y), facing right. legs: 0 stand, 1 stride, -1 none.
export function person(p, x, y, { s = "s1", h = "r1", c = "K", l = "pt", hat } = {}, legs = 0) {
  const t = y - 10;
  p.r(h, x - 1, t, 3, 1).r(s, x - 1, t + 1, 3, 3).r(h, x - 2, t + 1, 1, 2).r(c, x - 2, t + 4, 5, 3).r(s, x - 2, t + 7).r(s, x + 2, t + 7).r(l, x - 1, t + 7, 3, 1);
  if (legs === 0) p.r(l, x - 1, t + 8, 1, 2).r(l, x + 1, t + 8, 1, 2);
  if (legs === 1) p.r(l, x - 2, t + 8, 1, 2).r(l, x + 2, t + 8, 1, 2);
  if (hat) p.r(hat, x - 3, t, 7, 1).r(hat, x - 1, t - 1, 3, 1);
  return p;
}

// Walking sprite at the origin with alternating legs.
export function walker(ctx, look, extra = (p) => p) {
  const l = look.l ?? "pt";
  return extra(person(new Px(), 0, 0, look, -1)).svg() +
    `<g style='${anim(ctx.T, "fl", 0.5)}'>${new Px().r(l, -1, -2, 1, 2).r(l, 1, -2, 1, 2).svg()}</g>` +
    `<g style='${anim(ctx.T, "fl", 0.5, { off: 0.25 })}'>${new Px().r(l, -2, -2, 1, 2).r(l, 2, -2, 1, 2).svg()}</g>`;
}

const pathPts = (g, ys) => ys.map((y) => [g.path(y)[0], y]);

export function skyLife(ctx) {
  const { add, env, T } = ctx;
  const { wx } = env;
  const r = rng(env.seed);
  // Clouds: a new sky every day. How many follows the real cloud cover; speed and direction follow the wind.
  for (let i = 0; i < 3; i++) {
    const w = [44, 64, 34][i] + r() * 14;
    const c = new Px().ellipse("cs", 0, 0, w / 2, Math.max(4, Math.round(w / 9 / 2) * 2), 2);
    const puffs = Array.from({ length: 3 }, (_, k) => [-w / 4 + (k * w) / 4 + (r() - 0.5) * 6, w / 7 + r() * (w / 10)]);
    for (const [cx, rr] of puffs) c.disc("cs", Math.round(cx), Math.round(-rr * 0.5), Math.round(rr), 2);
    for (const [cx, rr] of puffs) c.disc("cl", Math.round(cx - 1), Math.round(-rr * 0.5 - 2), Math.round(rr - 1), 2);
    c.r("cb", -w / 2 + 4, Math.max(3, w / 9) - 1, w - 8, 1);
    ctx.defs.push(`<g id='c${i}'>${c.svg()}</g>`);
  }
  const n = Math.round((wx.cover / 100) * 9);
  const pace = clamp(10 / Math.max(wx.wind, 1), 0.4, 2);
  for (let i = 0; i < 9; i++) {
    const y = 22 + r() * 82, P = Math.round(([2880, 3600, 4320][i % 3] * pace) / 60) * 60, off = r();
    const flip = r() < 0.5 ? " transform='scale(-1 1)'" : "";
    if (i < n) add(`<g transform='translate(0 ${y.toFixed(0)})'><g style='${anim(T, "dr", P, { off: off * P, steps: P / 4, dir: wx.east ? "" : "reverse" })}'><use href='#c${i % 3}'${flip}/></g></g>`);
  }
  // Rainbow airship.
  const a = new Px();
  for (let dy = -5; dy < 5; dy++) { const h = Math.round(16 * Math.sqrt(1 - ((dy + 0.5) / 5) ** 2)); a.r(RB[Math.floor(((dy + 5) / 10) * 6)], -h, dy, 2 * h, 1); }
  a.r("tp", -19, -4, 3, 3).r("tp", -19, 1, 3, 3).r("wt", -4, 6, 9, 3).r("tw", -2, 7, 1, 1).r("tw", 1, 7, 1, 1).r("gy", -1, 5, 1, 1).r("gy", 3, 5, 1, 1);
  const lights = `<g opacity='${env.li.toFixed(2)}'>${new Px().r("xw", -2, 7).r("xw", 1, 7).r("xP", 15, 0).svg()}</g>`;
  add(`<g transform='translate(0 56)'><g style='${anim(T, "dr", 1800, { off: 700, steps: 900 })}'>${a.svg()}${lights}</g></g>`);
  if (!env.day) return;
  // A flock heading west → east (grounded by storms), and the kite over the flower field when it's breezy and dry.
  if (!wx.storm && wx.rain < 2) {
    const fly = track(ctx, "bd", 300, [[-60, 84, 1], [700, 46, 1, 210]]);
    const wings = (up) => { const p = new Px(); for (const [x, y] of [[0, 0], [-6, -3], [-12, -6], [-6, 3], [-12, 6]]) up ? p.r("dk", x - 2, y - 1).r("dk", x - 1, y).r("dk", x, y).r("dk", x + 1, y - 1) : p.r("dk", x - 2, y + 1).r("dk", x - 1, y).r("dk", x, y).r("dk", x + 1, y + 1); return p.svg(); };
    add(fly(`<g style='${anim(T, "fl", 1, { steps: 1 })}'>${wings(1)}</g><g style='${anim(T, "fl", 1, { off: 0.5, steps: 1 })}'>${wings(0)}</g>`));
  }
  if (wx.rain || wx.snow || wx.wind < 4) return;
  const k = new Px();
  [[0, -4, 1], [-1, -3, 3], [-2, -2, 5], [-3, -1, 7], [-2, 0, 5], [-1, 1, 3], [0, 2, 1]].forEach(([x, y, w], i) => k.r(i < 3 ? "L" : i === 3 ? "P" : "T", x, y, w, 1));
  k.r("wt", 0, -3, 1, 5);
  const tail = (o) => { const p = new Px(); RB.forEach((c, i) => p.r(c, -1 - i * 2 + ((i + o) % 2), 3 + i * 2)); return p.svg(); };
  ctx.kf = (ctx.kf ?? "") + "@keyframes kb{50%{transform:translate(4px,-5px)}}";
  add(`<g transform='translate(196 92)'><g style='${anim(T, "kb", 6, { steps: 12 })}'>${k.svg()}<g style='${anim(T, "fl", 1, { steps: 1 })}'>${tail(0)}</g><g style='${anim(T, "fl", 1, { off: 0.5, steps: 1 })}'>${tail(1)}</g></g></g>`);
  ctx.front(new Px().line("wt", 153, 210, 194, 97, 3).svg());
}

skyLife.train = (ctx) => {
  const t = new Px();
  for (let c = 0; c < 3; c++) {
    const x = -c * 36;
    t.r("wt", x - 33, -6, 34, 5);
    RB.forEach((col, i) => t.r(col, x - 33 + i * 5.6, -2, 6, 1));
    for (let w = x - 30; w < x - 2; w += 4) t.r("tw", w, -5, 2, 1);
  }
  t.r("wt", 1, -5, 2, 4).r("wt", 3, -4, 2, 3).r("tw", 2, -5, 2, 1);
  const win = new Px();
  for (let c = 0; c < 3; c++) for (let w = -c * 36 - 30; w < -c * 36 - 2; w += 4) win.r("xw", w, -5, 2, 1);
  const run = track(ctx, "tr", 90, [[-20, 188, 1], [760, 188, 1, 68]]);
  ctx.add(run(t.svg() + `<g opacity='${ctx.env.li.toFixed(2)}'>${win.svg()}</g>`));
};

export const dayLife = {
  mid(ctx) {
    const { add, env, ground: g, T } = ctx;
    if (!env.day) return;
    // Kite flyer standing in the rainbow field.
    add(person(new Px(), 150, 220, { s: "s2", h: "r1", c: "K", l: "pt" }).r("s2", 152, 211).svg());
    // Path walker: from the door down to the gate and back.
    const down = pathPts(g, [239, 262, 284, 310, 352]).map(([x, y]) => [x, y, 1]);
    const up = [...down].reverse().map(([x, y]) => [x, y, -1]);
    down.at(-1)[3] = 6; up.at(-1)[3] = 12;
    add(track(ctx, "wk", 180, [...down, ...up])(walker(ctx, { s: "s2", h: "r2", c: "T", l: "pt" })));
    // Chickens pecking by the house.
    for (const [x, y, i] of [[242, 252, 0], [252, 256, 1]]) {
      add(new Px().r("wt", x - 2, y - 3, 4, 3).r("wt", x - 3, y - 4, 1, 2).r("or", x - 1, y).r("or", x + 1, y).svg());
      add(`<g style='${anim(T, "fl", 2 + i, { steps: 1 })}'>${new Px().r("wt", x + 2, y - 5, 2, 2).r("rd", x + 2, y - 6).r("yl", x + 4, y - 4).svg()}</g>`);
      add(`<g style='${anim(T, "fl", 2 + i, { off: (2 + i) / 2, steps: 1 })}'>${new Px().r("wt", x + 2, y - 2, 2, 2).r("yl", x + 4, y - 1).svg()}</g>`);
    }
    // Bees around the hives: one shared loop, each bee placed and phased on its own.
    const buzz = track(ctx, "be", 4, [[0, 0, 1], [4, -2, 1], [1, -5, -1], [-3, -2, -1], [0, 0, 1]]);
    const bee = new Px().r("yl", 0, 0, 2, 1).r("dk", 1, 0).svg();
    for (let i = 0; i < 4; i++) add(`<g transform='translate(${446 + i * 9} ${244 - (i % 2) * 4})'>${buzz(bee, i)}</g>`);
  },
  fore(ctx) {
    const { add, env, T } = ctx;
    if (!env.day) return;
    // Gardener with a hoe.
    add(person(new Px(), 128, 317, { s: "s3", h: "r1", c: "G", l: "p2", hat: "r3" }).svg());
    add(`<g style='${anim(T, "fl", 1, { steps: 1 })}'>${new Px().line("w3", 130, 311, 134, 304).r("gy", 134, 303, 2, 1).svg()}</g>`);
    add(`<g style='${anim(T, "fl", 1, { off: 0.5, steps: 1 })}'>${new Px().line("w3", 130, 312, 135, 316).r("gy", 135, 317, 2, 1).svg()}</g>`);
    // Waterer with a dripping can.
    add(person(new Px(), 472, 321, { s: "s1", h: "r4", c: "L", l: "pt" }).r("gy", 475, 314, 4, 3).r("gy", 479, 314, 2, 1).svg());
    ctx.kf = (ctx.kf ?? "") + "@keyframes dp{to{transform:translateY(5px)}}";
    add(`<g style='${anim(T, "dp", 1, { steps: 4 })}'>${new Px().r("wa2", 481, 315).r("wa2", 482, 318).svg()}</g>`);
    // Harvester carrying a basket along the lower lane.
    const basket = (p) => p.r("w3", 2, -6, 4, 3).r("rd", 2, -7).r("or", 4, -7).r("G", 3, -7);
    add(track(ctx, "hv", 120, [[70, 340, 1], [204, 340, 1, 4], [204, 340, -1], [70, 340, -1, 4]])(walker(ctx, { s: "s1", h: "r3", c: "K", l: "pt" }, basket)));
    // Kid on the swing under the big tree.
    ctx.kf += "@keyframes sw{from{transform:rotate(-16deg)}to{transform:rotate(16deg)}}";
    const kid = new Px().r("w3", -4, 0, 1, 36).r("w3", 4, 0, 1, 36).r("w1", -5, 36, 11, 2).r("r2", -1, 26, 3, 1).r("r2", -2, 27, 1, 2).r("s2", -1, 27, 3, 3).r("P", -2, 30, 4, 5).r("s2", -3, 31).r("s2", 3, 31).r("pt", 1, 35, 4, 1).r("dk", 5, 35);
    add(`<g transform='translate(40 212)'><g style='${anim(T, "sw", 1.5, { steps: 6, dir: "alternate" })}'>${kid.svg()}</g></g>`);
    // Rover tending the flower bed.
    const rover = new Px().r("gy", -4, -5, 8, 3).r("sp", -3, -7, 6, 2).r("dk", -4, -2, 2, 2).r("dk", 2, -2, 2, 2).r("L", 3, -5);
    add(track(ctx, "rv", 90, [[424, 344, 1], [588, 344, 1, 6], [588, 344, -1], [424, 344, -1, 6]])(rover.svg()));
    // Butterflies: one shared wandering route, each placed over its own patch and phased apart.
    const r = rng(99);
    const pts = Array.from({ length: 6 }, () => [r() * 100, r() * 26]);
    pts.push(pts[0]);
    const flutter = track(ctx, "bf", 24, pts.map((p, j) => [...p, (pts[j + 1]?.[0] ?? pts[1][0]) >= p[0] ? 1 : -1]));
    [["L", 200, 248], ["K", 460, 296], ["T", 80, 206]].forEach(([c, x0, y0], i) => {
      const open = new Px().r(c, -2, -1, 2, 2).r(c, 1, -1, 2, 2).r("dk", 0, -1, 1, 2).svg();
      const shut = new Px().r(c, -1, -2, 1, 2).r(c, 1, -2, 1, 2).r("dk", 0, -1, 1, 2).svg();
      add(`<g transform='translate(${x0} ${y0})'>${flutter(`<g style='${anim(T, "fl", 0.5, { steps: 1 })}'>${open}</g><g style='${anim(T, "fl", 0.5, { off: 0.25, steps: 1 })}'>${shut}</g>`, i * 7)}</g>`);
    });
  },
};

export function nightLife(ctx) {
  const { add, env, ground: g, T } = ctx;
  if (!env.nightLife) return;
  // Rain and snow put out the campfire and send the fireflies and stargazer home.
  const wet = env.wx.rain || env.wx.snow;
  // Campfire circle.
  if (!wet) {
  add(`<g opacity='.14'>${new Px().disc("xg", 178, 280, 13).svg()}</g><g opacity='.22'>${new Px().disc("xg", 178, 281, 7).svg()}</g>`);
  for (const [x, y, f] of [[166, 288, 1], [190, 288, -1], [178, 294, 1]]) {
    const p = person(new Px(), 0, 0, { s: "s2", h: "r1", c: RB[(x / 6) % 6 | 0], l: "pt" }, -1).r("xf", 2, -6);
    add(`<g transform='translate(${x} ${y}) scale(${f} 1)'>${p.svg()}</g>`);
  }
  add(`<g style='${anim(T, "fl", 0.5, { steps: 1 })}'>${new Px().r("xf", 175, 278, 6, 5).r("xF", 177, 276, 3, 5).r("xf", 178, 273, 1, 3).svg()}</g>`);
  add(`<g style='${anim(T, "fl", 0.5, { off: 0.25, steps: 1 })}'>${new Px().r("xf", 174, 279, 7, 4).r("xF", 176, 277, 3, 4).r("xf", 176, 274, 1, 3).r("xf", 180, 275, 1, 2).svg()}</g>`);
  }
  // Lantern walker on the path.
  const down = pathPts(g, [239, 262, 292, 330, 352]).map(([x, y]) => [x, y, 1]);
  const up = [...down].reverse().map(([x, y]) => [x, y, -1]);
  down.at(-1)[3] = 10; up.at(-1)[3] = 20;
  const lantern = (p) => p.r("xF", 3, -6, 2, 2);
  add(track(ctx, "lw", 240, [...down, ...up])(walker(ctx, { s: "s1", h: "r4", c: "P", l: "pt" }, lantern) + `<g opacity='.18'>${new Px().disc("xg", 4, -5, 6).svg()}</g>`, 30));
  if (wet) return;
  // Stargazer with a telescope on the ridge.
  const sy = Math.round(g.mid(588)) + 4;
  add(`<g transform='translate(588 ${sy}) scale(-1 1)'>${person(new Px(), 0, 0, { s: "s3", h: "r2", c: "T", l: "pt" }).svg()}</g>`);
  add(new Px().line("gy", 580, sy - 9, 574, sy - 15).line("gy", 581, sy - 9, 575, sy - 15).line("gy", 578, sy - 8, 576, sy).line("gy", 578, sy - 8, 581, sy).svg());
  // Fireflies.
  const r = rng(5);
  for (let i = 0; i < 6; i++) {
    const p = new Px(), halo = new Px();
    for (let k = 0; k < 6; k++) { const x = 20 + r() * 600, y = 200 + r() * 150; p.r("xy", x, y); halo.r("xy", x - 1, y - 1, 3, 3); }
    const drift = track(ctx, `ff${i}`, 12, [[0, 0, 1], [3, -2, 1], [5, 1, 1], [1, 3, 1], [0, 0, 1]]);
    add(drift(`<g style='${anim(T, "fl", 2 + (i % 3), { off: i * 0.75, steps: 1 })}'>${p.svg()}<g opacity='.25'>${halo.svg()}</g></g>`, i * 2));
  }
}
