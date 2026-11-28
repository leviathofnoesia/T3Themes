// Small lives in the valley that follow the real clock, season and weather. Front layer.
// env: sunAlt (degrees), month, wx (weatherFx), day / nightLife flags.
import { Px, anim, clamp } from "./px.mjs";
import { track, person } from "./life.mjs";

// Two-frame flip between sprites a and b, every d seconds, on the wall clock.
const flip = (T, d, a, b, off = 0) => `<g style='${anim(T, "fl", d, { off, steps: 1 })}'>${a}</g><g style='${anim(T, "fl", d, { off: off + d / 2, steps: 1 })}'>${b}</g>`;

export function critters(ctx) {
  const { add, env, ground: g, T } = ctx;
  const { wx, sunAlt, month } = env;
  const wet = wx.rain || wx.snow;
  const dry = !wet;

  // Windsock on the east fence: points downwind and lifts with the real wind speed.
  {
    const lift = clamp(wx.wind / 16);
    const dir = wx.east ? 1 : -1;
    const sock = (wob) => {
      const a = ((1 - lift) * 75 + wob) * (Math.PI / 180);
      const p = new Px();
      for (let i = 0; i < 9; i++) p.r(i % 4 < 2 ? "K" : "wt", 616 + dir * Math.cos(a) * i, 262 + Math.sin(a) * i, 2, i < 5 ? 2 : 1);
      return p.svg();
    };
    add(new Px().r("gy", 615, 261, 1, 24).svg() + flip(T, wx.wind > 10 ? 0.5 : 1, sock(-6), sock(6)));
  }

  // Laundry by the house, swinging with the wind. Dry days only.
  if (env.day && dry) {
    add(new Px().r("w2", 240, 218, 1, 18).r("w2", 256, 218, 1, 18).r("wt", 241, 219, 15, 1).svg());
    const shirts = (sw) => { const p = new Px(); [["K", 242], ["P", 247], ["S", 252]].forEach(([c, x], i) => p.r(c, x + (i % 2 ? sw : -sw), 220, 3, 4).r(c, x - 1 + (i % 2 ? sw : -sw), 220, 5, 1)); return p.svg(); };
    add(flip(T, wx.wind > 8 ? 0.5 : 1.5, shirts(0), shirts(1)));
  }

  // Ducks paddling down the river and back. Daytime, not in heavy rain.
  if (env.day && wx.rain < 2 && !wx.storm) {
    const pts = [286, 300, 316, 332, 344].map((y) => [g.river(y)[0], y, -1]);
    const route = [...pts, ...[...pts].reverse().map(([x, y]) => [x, y, 1])];
    route[pts.length - 1][3] = 6;
    const swim = track(ctx, "dk", 80, route);
    const mama = new Px().r("wt", -2, -2, 5, 2).r("wt", -3, -3).r("S", 2, -4, 2, 2).r("yl", 4, -3).r("wh", -4, 0, 2, 1).svg();
    const kid = new Px().r("yl", -1, -2, 3, 2).r("yl", 1, -3).r("or", 2, -2).svg();
    add(swim(mama, 0) + swim(kid, -2.5) + swim(kid, -4.5));
  }

  // A fox crossing the meadow at dawn and dusk; it stops to sniff halfway.
  if (sunAlt > -10 && sunAlt < 7 && dry) {
    const trot = track(ctx, "fx", 70, [[660, 294, -1], [430, 296, -1, 6], [430, 296, 1], [660, 294, 1, 18]]);
    const fox = (legs) => {
      const p = new Px().r("fx", -3, -5, 7, 3).r("fx", 3, -7, 3, 3).r("dk", 3, -8).r("dk", 5, -8).r("fw", 6, -5, 1, 1).r("dk", 6, -6).r("fx", -7, -6, 4, 2).r("fw", -8, -6, 2, 2).r("fw", -1, -3, 3, 1);
      return (legs ? p.r("dk", -3, -2, 1, 2).r("dk", 2, -2, 1, 2) : p.r("dk", -2, -2, 1, 2).r("dk", 1, -2, 1, 2)).svg();
    };
    add(trot(flip(T, 0.5, fox(0), fox(1))));
  }

  // Owl on the big tree's branch at night: blinks and turns its head.
  if (env.nightLife) {
    const body = new Px().r("ow", 27, 202, 6, 7).r("ow", 27, 201).r("ow", 32, 201).r("ow2", 28, 203, 4, 3).r("ow2", 28, 207, 4, 1).r("or", 29, 206, 2, 1).r("dk", 28, 209, 1, 1).r("dk", 31, 209, 1, 1);
    const eyes = (dx) => new Px().r("xo", 28 + dx, 204).r("xo", 31 + dx, 204).svg();
    ctx.kf += "@keyframes ob{0%,90%{opacity:0}92%,96%{opacity:1}}";
    add(body.svg() + flip(T, 6, eyes(0), eyes(-1)) + `<g style='${anim(T, "ob", 5, { steps: 1, timing: "steps(1)" })}'>${new Px().r("ow", 28, 204, 4, 1).svg()}</g>`);
  }

  // The farm cat: on the roof ridge on dry days, in the lit window when it's wet or dark.
  if (env.day && dry && sunAlt > 4) {
    const cat = new Px().r("cat", 281, 194, 7, 4).r("cat", 286, 192, 3, 3).r("cat", 286, 191).r("cat", 288, 191).r("yl", 287, 193).svg();
    const tail = (up) => new Px().r("cat", 279, up ? 193 : 196, 2, 1).r("cat", 278, up ? 191 : 196, 1, up ? 3 : 1).svg();
    add(cat + flip(T, 2.4, tail(0), tail(1)));
  } else {
    add(new Px().r("dk", 304, 220, 4, 4).r("dk", 304, 219).r("dk", 307, 219).r("dk", 303, 223, 1, 1).svg());
  }

  // Frogs on the pond rim at night or in the rain, croaking out of step.
  if (env.nightLife || wet) {
    const frog = (x, y, f) => new Px().r("fr", x, y, 3, 2).r("fr", x + (f > 0 ? 2 : 0), y - 1).r("dk", x + (f > 0 ? 2 : 0), y - 1).svg();
    const sac = (x, y) => new Px().r("fw", x, y + 1, 2, 2).svg();
    add(new Px().disc("g3", 413, 232, 2).disc("g3", 421, 230, 1).svg() + frog(402, 233, 1) + frog(428, 232, -1));
    add(`<g style='${anim(T, "fl", 2.5, { steps: 1 })}'>${sac(404, 233)}</g><g style='${anim(T, "fl", 3.5, { off: 1, steps: 1 })}'>${sac(427, 232)}</g>`);
  }

  // Bats over the city at dusk.
  if (sunAlt < -2 && sunAlt > -14 && dry) {
    const flap = flip(T, 0.5, new Px().r("dk", -3, -1).r("dk", -2, 0, 5, 1).r("dk", 2, -1).svg(), new Px().r("dk", -3, 1).r("dk", -2, 0, 5, 1).r("dk", 2, 1).svg());
    const loop = track(ctx, "bt", 20, [[470, 120, 1], [510, 96, 1], [540, 128, 1], [585, 92, 1], [620, 118, -1], [560, 104, -1], [500, 132, -1], [470, 120, 1]]);
    add(loop(flap, 0) + loop(flap, -7) + loop(flap, -13));
  }

  // Dragonflies darting over the pond on summer days.
  if (env.day && dry && month >= 5 && month <= 7) {
    const fly = flip(T, 0.25, new Px().r("T", -1, 0, 4, 1).r("wh", 0, -1, 1, 1).r("wh", 2, -1, 1, 1).svg(), new Px().r("T", -1, 0, 4, 1).r("wh", 0, 1, 1, 1).r("wh", 2, 1, 1, 1).svg());
    const dart = track(ctx, "df", 9, [[398, 222, 1], [414, 216, 1, 1], [432, 224, 1], [420, 228, -1, 1.5], [404, 226, -1], [398, 222, 1, 1]]);
    add(dart(fly, 0) + dart(fly, -4));
  }

  // A rabbit hopping across the meadow on dry days.
  if (env.day && dry) {
    const pts = [];
    for (let x = 560; x >= 470; x -= 15) pts.push([x, 286, -1], [x - 7, 281, -1]);
    pts.push([455, 286, -1, 5], [455, 286, 1], [560, 286, 1, 9]);
    const bun = new Px().r("wt", -2, -3, 5, 3).r("wt", 2, -5, 2, 2).r("wt", 2, -7, 1, 2).r("wt", 3, -7, 1, 2).r("dk", 3, -4).r("wt", -3, -2).svg();
    add(track(ctx, "rb", 26, pts)(bun));
  }

  // A hedgehog trundling along the lower lane at night.
  if (env.nightLife && dry) {
    const hog = (k) => new Px().r("ow", -3, -3, 6, 3).r("ow2", -2, -4, 4, 1).r("s2", 3, -2, 2, 2).r("dk", 4, -2).r("dk", -2 + k, 0).r("dk", 1 + k, 0).svg();
    add(track(ctx, "hh", 90, [[120, 348, 1], [300, 350, 1, 8], [300, 350, -1], [120, 348, -1, 8]])(flip(T, 0.5, hog(0), hog(1))));
  }

  // A snail working its way along the bean bed while it's wet.
  if (wet) {
    const snail = new Px().r("sn", -2, -2, 3, 1).r("w2", -1, -4, 3, 2).r("ow2", 0, -3).r("sn", 2, -4).r("sn", 3, -5).svg();
    add(track(ctx, "sl", 600, [[70, 300, 1], [190, 300, 1, 30], [190, 300, -1], [70, 300, -1, 30]])(snail));
  }

  // A heron fishing in the river at dawn: stands, dips its head, stands.
  if (sunAlt > -4 && sunAlt < 12 && T % 86400 < 43200 && !wx.storm) {
    const [hx, hy] = [g.river(326)[0] + 4, 326];
    const legs = new Px().r("gy", hx, hy - 6, 1, 6).r("gy", hx + 2, hy - 6, 1, 6);
    const up = new Px().r("wt", hx - 2, hy - 11, 6, 5).r("gy", hx - 3, hy - 10, 2, 3).r("wt", hx + 3, hy - 16, 1, 5).r("wt", hx + 3, hy - 17, 2, 1).r("yl", hx + 5, hy - 17, 3, 1).r("dk", hx + 4, hy - 17);
    const dip = new Px().r("wt", hx - 2, hy - 11, 6, 5).r("gy", hx - 3, hy - 10, 2, 3).r("wt", hx + 4, hy - 9, 1, 4).r("wt", hx + 4, hy - 5, 2, 1).r("yl", hx + 6, hy - 4, 2, 1).r("wh", hx + 7, hy - 2, 2, 1);
    add(legs.svg() + flip(T, 6, up.svg(), dip.svg()));
  }

  // A hummingbird at the sunflowers on summer days.
  if (env.day && dry && month >= 4 && month <= 8) {
    const hum = flip(T, 0.25, new Px().r("T", -1, 0, 3, 2).r("rd", 1, 1).r("dk", 2, 0, 2, 1).r("wh", -1, -2, 2, 2).svg(), new Px().r("T", -1, 0, 3, 2).r("rd", 1, 1).r("dk", 2, 0, 2, 1).r("wh", -1, 2, 2, 1).svg());
    add(track(ctx, "hb", 14, [[206, 268, 1, 2], [220, 262, 1, 1.5], [230, 270, -1, 2], [214, 274, -1, 1.5], [206, 268, 1]])(hum));
  }

  // A pollinator drone looping over the west flower field by day.
  if (env.day && wx.rain < 2) {
    const blink = flip(T, 1, new Px().r("xT", 0, -1).svg(), new Px().r("xK", 0, -1).svg());
    const drone = new Px().r("gy", -3, 0, 7, 2).r("tk", -1, -1, 3, 1).r("dk", -4, -1, 2, 1).r("dk", 3, -1, 2, 1).r("yl", -1, 2, 3, 1).svg();
    add(track(ctx, "pd", 36, [[40, 224, 1], [110, 214, 1, 2], [180, 226, 1], [214, 232, -1, 2], [130, 236, -1], [60, 230, -1, 2], [40, 224, 1]])(drone + blink));
  }

  // A squirrel scampering up and down the big tree.
  if (env.day && dry) {
    const sq = new Px().r("fx", -1, -3, 2, 4).r("fx", -1, -4, 1, 1).r("fx", 1, 0, 2, 3).r("dk", -1, -3).svg();
    add(track(ctx, "sq", 30, [[23, 292, 1, 6], [23, 220, 1, 5], [23, 292, 1, 8]])(`<g transform='rotate(-90)'>${sq}</g>`));
  }

  // A villager at the gate waves in the morning.
  if (sunAlt > 0 && sunAlt < 25 && dry && T % 86400 < 43200) {
    const wave = (up) => new Px().r("s1", up ? 228 : 229, up ? 280 : 283, 1, up ? 3 : 2).svg();
    add(person(new Px(), 226, 292, { s: "s1", h: "r2", c: "T", l: "pt" }).svg() + flip(T, 0.5, wave(0), wave(1)));
  }
}
