// Pixel-art SVG helpers shared by the sky and farm layers.

// Collects axis-aligned pixel rects and merges them into one <path> per fill class,
// written with relative moves to keep data URIs small.
// Relative stepped edge from (x0, y0) through pts [xEnd, y].
const vSteps = (x0, y0, pts) => { let d = "", x = x0, y = y0, run = x0; for (const [xe, v] of pts) { if (v !== y) { if (run !== x) d += `h${run - x}`; d += `v${v - y}`; x = run; y = v; } run = xe; } return d + (run !== x ? `h${run - x}` : ""); };
export class Px {
  m = new Map();
  #get(c) { let a = this.m.get(c); if (!a) this.m.set(c, (a = { rects: new Map(), raw: [] })); return a; }
  r(c, x, y, w = 1, h = 1) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w > 0 && h > 0) this.#get(c).rects.set(`${x},${y},${w},${h}`, [x, y, w, h]);
    return this;
  }
  // Raw path data under a class.
  d(c, d) { this.#get(c).raw.push(d); return this; }
  // Stepped silhouette from y = f(x) down to `bottom`, between x0 and x1.
  hill(c, f, { step = 2, bottom = 360, x0 = 0, x1 = 640 } = {}) {
    const pts = [];
    for (let x = x0; x < x1; x += step) pts.push([Math.min(x + step, x1), Math.round(f(x))]);
    return this.d(c, `M${x0} ${bottom}${vSteps(x0, bottom, pts)}V${bottom}z`);
  }
  // Stepped band between y = top(x) and y = bot(x).
  band(c, x0, x1, top, bot, step = 4) {
    const up = [], down = [];
    for (let x = x0; x < x1; x += step) up.push([Math.min(x + step, x1), Math.round(top(x))]);
    for (let x = x1; x > x0; x -= step) down.push([Math.max(x - step, x0), Math.round(bot(x - step))]);
    const y0 = Math.round(top(x0));
    return this.d(c, `M${x0} ${y0}${vSteps(x0, y0, up)}V${down[0][1]}${vSteps(x1, down[0][1], down)}z`);
  }
  // Pixel disc centered on (cx, cy).
  disc(c, cx, cy, r, step = 1) {
    for (let dy = -r; dy <= r; dy += step) {
      const h = Math.floor(Math.sqrt(r * r - (dy + (step - 1) / 2) ** 2) + 0.35);
      this.r(c, cx - h, cy + dy, 2 * h + 1, Math.min(step, r - dy + 1));
    }
    return this;
  }
  // Pixel ellipse, rows of height `step`.
  ellipse(c, cx, cy, rx, ry, step = 1) {
    for (let dy = -ry; dy < ry; dy += step) {
      const t = (dy + step / 2) / ry;
      const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
      this.r(c, cx - h, cy + dy, 2 * h, step);
    }
    return this;
  }
  // Dotted pixel line.
  line(c, x0, y0, x1, y1, gap = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i += gap) this.r(c, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n);
    return this;
  }
  get size() { return this.m.size; }
  // One filled path per class, plus 1px rows and columns as stroked lines (half the bytes).
  // Needs LINE_CSS, and palette rules from paint().
  svg() {
    return [...this.m].map(([c, { rects, raw }]) => {
      const all = [...rects.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      // Stroked 1px lines sit on pixel centers: rows start half a pixel down, columns half a pixel
      // right. Only the first move is absolute, so that one offset shifts the whole path.
      const rel = (list, draw) => {
        let d = "", px = 0, py = 0;
        const [ox, oy] = draw === row ? [0, 0.5] : draw === col ? [0.5, 0] : [0, 0];
        list.forEach(([x, y, w, h], i) => {
          const [dx, dy] = [x - px, y - py];
          d += (i ? `m${dx}${dy < 0 ? "" : " "}${dy}` : `M${x + ox} ${y + oy}`) + draw(w, h);
          [px, py] = draw === row ? [x + w, y] : draw === col ? [x, y + h] : [x, y];
        });
        return d;
      };
      const row = (w) => `h${w}`, col = (w, h) => `v${h}`, box = (w, h) => `h${w}v${h}h-${w}z`;
      const rows = all.filter((q) => q[3] === 1), cols = all.filter((q) => q[2] === 1 && q[3] > 1), boxes = all.filter((q) => q[3] > 1 && q[2] > 1);
      let out = raw.length || boxes.length ? `<path class='${c}' d='${raw.join("")}${rel(boxes, box)}'/>` : "";
      if (rows.length) out += `<path class='${c} l' d='${rel(rows, row)}'/>`;
      if (cols.length) out += `<path class='${c} l' d='${rel(cols, col)}'/>`;
      return out;
    }).join("");
  }
}

// Every animation in the scene loops, so the loop is set once here instead of on each element.
export const LINE_CSS = "[class]{fill:currentColor;stroke:currentColor}path{stroke-width:0}.l{fill:none;stroke-width:1}g{animation-iteration-count:infinite!important}";
// A palette rule. LINE_CSS turns `color` into both the fill of boxes and the stroke of pixel lines.
export const paint = (c, color, extra = "") => `.${c}{color:${color}${extra}}`;

// Deterministic PRNG so scenery is stable between ticks.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb) => "#" + rgb.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => lerp(v, y[i], t))); };

// Greys and darkens a color for overcast and stormy weather. g: 0 clear → 1 storm.
export function dull(c, g) {
  if (!g) return c;
  const [r, gg, b] = hex(c);
  const l = 0.3 * r + 0.59 * gg + 0.11 * b;
  return toHex([r, gg, b].map((v) => lerp(v, l, 0.6 * g) * (1 - 0.2 * g)));
}

// Relights a daylight palette color for the time of day and weather.
// night: 0 day → 1 deep night. warm: 0 → 1 golden hour. gloom: see dull().
export function relight(c, { night, warm, gloom = 0 }) {
  let [r, g, b] = hex(c);
  const l = 0.3 * r + 0.59 * g + 0.11 * b;
  const ds = night * 0.35;
  [r, g, b] = [r, g, b].map((v) => lerp(v, l, ds));
  r *= lerp(1, 0.25, night) * (1 + 0.2 * warm);
  g *= lerp(1, 0.3, night) * (1 - 0.04 * warm);
  b *= lerp(1, 0.47, night) * (1 - 0.3 * warm);
  return dull(toHex([r + 5 * night, g + 9 * night, b + 22 * night]), gloom);
}

// relight() as one feColorMatrix (all of its steps are linear), for the baked scenery PNG.
// Returns the 20 values of a 4×5 matrix in sRGB 0–1 units.
export function relightMatrix({ night, warm, gloom = 0 }) {
  const w = [0.3, 0.59, 0.11];
  const mixToLum = (k) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 - k : 0) + k * w[j]));
  const mul = (a, b) => a.map((row) => [0, 1, 2].map((j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
  const gain = [lerp(1, 0.25, night) * (1 + 0.2 * warm), lerp(1, 0.3, night) * (1 - 0.04 * warm), lerp(1, 0.47, night) * (1 - 0.3 * warm)];
  const A = mul([0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? gain[i] : 0))), mixToLum(night * 0.35));
  const D = mixToLum(0.6 * gloom).map((row) => row.map((v) => v * (1 - 0.2 * gloom)));
  const M = mul(D, A);
  const off = [5, 9, 22].map((v) => (v * night) / 255);
  const o = D.map((row) => row.reduce((s, v, k) => s + v * off[k], 0));
  const f = (v) => +v.toFixed(4);
  return [...M.flatMap((row, i) => [...row.map(f), 0, f(o[i])]), 0, 0, 0, 1, 0].join(" ");
}

// SVG text → CSS-safe data URI (no backslashes or double quotes allowed in theme CSS).
export const dataUri = (svg) =>
  `url("data:image/svg+xml,${svg.replace(/\s*\n\s*/g, "").replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23")}")`;

// All animation steps land on this grid so the whole scene repaints at most 4×/s.
export const FPS = 4;

// Wall-clock-synced animation: duration `d` seconds (should divide 86400), `n` frames,
// phase offset `off`. Returns an inline style string.
export function anim(T, name, d, { off = 0, steps = name === "fl" ? 1 : d * FPS, timing, dir = "" } = {}) {
  const delay = -(Math.round((((T + off) % d) + d) % d * FPS) / FPS);
  const tf = timing ?? `steps(${Math.max(1, Math.round(steps))})`;
  return `animation:${name} ${d}s ${tf} ${delay}s ${dir}`.trim(); // LINE_CSS makes every <g> loop
}
