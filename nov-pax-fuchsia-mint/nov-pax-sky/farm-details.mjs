// Static details share the farm's palette and go into the scenery PNG.
import { rng } from "./px.mjs";

export const MILL = { x: 422, y: 224 };
export const LOCK = { x: 476, y: 270 };
export const IRRIGATION = {
  west: [[247, 307], [218, 307], [205, 314], [79, 314], [68, 326], [33, 326]],
  east: [[363, 253], [411, 253], [427, 270], [476, 270], [490, 279], [548, 279], [558, 292], [602, 292]],
};

export function solarAwnings(city, towers) {
  towers.forEach(([x, w, top], i) => {
    if (i === 4) return; // keep the Nov Pax spire's color bands clear
    const tier = top + 23 + (i % 3) * 4;
    city.r("cn", x - 2, tier + 3, w + 4, 2)
      .r("pv", x - 2, tier, w + 4, 3).r("pvh", x - 2, tier, w + 3, 1);
    for (let j = x; j < x + w; j += 4) {
      city.r("cn", j, tier + 1, 1, 2);
      city.r("lv", j, tier - 1, 2, 1);
    }
    if (w > 12) {
      city.r("cuf", x + w - 3, top - 3, 2, 4).r("cu", x + w - 4, top - 3, 4, 1);
      city.r("lv", x + 2, top - 2, w - 7, 2);
    }
  });
}

export function gutters(house) {
  house.r("cud", 256, 211, 65, 2).r("cu", 256, 211, 65, 1)
    .r("cud", 257, 213, 2, 14).r("cu", 257, 214, 1, 12)
    .r("cn", 246, 224, 11, 13).r("pv", 247, 225, 8, 10)
    .r("pvh", 247, 226, 2, 8).r("cu", 246, 224, 11, 2)
    .r("cuf", 247, 225, 9, 1).r("cuf", 246, 230, 10, 1)
    .r("cud", 252, 235, 4, 1).r("stream", 252, 237, 1, 2)
    .r("cn", 244, 238, 15, 2).r("w3", 243, 238, 16, 1);
}

// Draw the stepped banks before adding the reflective top strip.
function channel(p, points) {
  const strips = [];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1], [a, b] = points[i];
    const distance = Math.abs(a - x);
    for (let j = 0; j < distance; j += 2) {
      const step = Math.min(2, distance - j);
      const left = a > x ? x + j : x - j - step;
      const level = Math.round(y + (b - y) * j / distance);
      strips.push([left, level, step]);
    }
  }
  for (const [x, y, w] of strips) p.r("cn", x, y - 2, w, 7);
  for (const [x, y, w] of strips) p.r("deep", x, y, w, 4).r("stream", x, y, w, 2);
}

export function waterworks(p) {
  channel(p, IRRIGATION.west);
  channel(p, IRRIGATION.east);
  const { x, y } = MILL;
  // Spillway, waterwheel frame and turbine housing.
  p.r("cn", 400, 221, 10, 11).r("cud", 401, 220, 13, 2)
    .r("deep", 403, 222, 12, 9).r("stream", 404, 224, 11, 4)
    .r("wh", 403, 227, 9, 1).r("stream", 406, 231, 12, 2)
    .r("cn", x - 10, y + 7, 25, 5).r("w3", x - 10, y + 7, 25, 1)
    .r("hw2", x + 7, y - 15, 16, 22).r("hw", x + 8, y - 14, 10, 19)
    .r("pv", x + 5, y - 16, 20, 4).r("pvh", x + 7, y - 17, 17, 1)
    .r("cud", x + 8, y - 12, 13, 1).r("pv", x + 16, y - 7, 3, 8)
    .r("cn", x - 9, y - 7, 2, 16).r("cu", x - 9, y - 8, 2, 3)
    .r("cn", x + 7, y - 7, 2, 16).r("cu", x + 7, y - 8, 2, 3);
  // Raised lock gate. The amber approval sprite fills the opening when closed.
  const { x: lx, y: ly } = LOCK;
  p.r("cn", lx - 9, ly - 1, 18, 7).r("deep", lx - 6, ly, 12, 4)
    .r("w2", lx - 8, ly - 11, 2, 17).r("w2", lx + 6, ly - 11, 2, 17)
    .r("cu", lx - 8, ly - 11, 16, 2).r("cuf", lx - 7, ly - 10, 14, 1)
    .r("cud", lx - 6, ly - 7, 12, 3).r("cu", lx - 5, ly - 6, 10, 1)
    .r("w3", lx - 11, ly + 5, 22, 1);
}

export function pollinatorStrips(p) {
  const rand = rng(902);
  const blooms = ["flm", "fly", "flc", "flp"];
  for (const [left, right, y] of [[66, 184, 296], [408, 575, 295], [424, 590, 339], [74, 167, 336]]) {
    for (let x = left; x < right; x += 2 + Math.floor(rand() * 4)) {
      const base = y + Math.floor(rand() * 5), height = 2 + Math.floor(rand() * 3);
      p.r("lv", x, base - height, 1, height + 1).r("g4", x + 1, base - 1);
      const color = blooms[Math.floor(rand() * blooms.length)];
      p.r(color, x - 1, base - height, 3, 1).r(color, x, base - height - 1);
      if (x % 3 === 0) p.r("wt", x, base - height);
    }
  }
}
