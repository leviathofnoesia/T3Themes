import { airshipFrame } from "./airship.mjs";
// The "working" indicator in the chat timeline: a pixel kraken typing on a laptop (64×48 grid,
// shown at 2×). tick.mjs ships it as --np-kraken; chrome.css draws it under the working timer.
import { Px, paint, LINE_CSS } from "./px.mjs";

const C = {
  o: "#24163d", k1: "#c79be0", k2: "#9a73c4", k3: "#efd0fa", kg: "#dcd6ff", sp: "#a983d0",
  e: "#fff9f0", p: "#1b1233", bl: "#ff9fb4", lid: "#232a52", lb: "#3a4482", lo: "#11142a", kb: "#5a65a8", kf: "#38407c",
  L: "#d0a3da", P: "#7d8fd8", T: "#6fb4c4", S: "#7cb8a7", G: "#8fbf8a", K: "#ffbe98",
  m2: "#d98f6b", cf: "#6b3e2a", st: "#ffffff", g2: "#5c9c56", y1: "#ffe28a", y2: "#fff4c2", gy: "#8a90a8", gb: "#c9d2ea",
};

// Pixels keyed by position; later writes paint over earlier ones.
class Sprite {
  px = new Map();
  set(x, y, c) { this.px.set(`${x},${y}`, [x, y, c]); return this; }
  row(y, x0, x1, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); return this; }
  box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) this.row(y, x0, x1, c); return this; }
  // A 2px tentacle through pts, shaded along its underside, ending in colored tip pixels.
  tube(pts, tip, tipPx) {
    const cells = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
      for (let k = 0; k <= n; k++) cells.push([Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n)]);
    }
    for (const [x, y] of cells) this.box(x, y + 1, x + 1, y + 2, "k2");
    for (const [x, y] of cells) this.box(x, y, x + 1, y + 1, "k1");
    for (const [x, y] of tipPx) this.set(x, y, tip);
    return this;
  }
  // Same-color pixels become row runs, and equal runs on consecutive rows become boxes.
  svg() {
    const p = new Px(), cols = new Map();
    for (const [x, y, c] of this.px.values()) { if (!cols.has(c)) cols.set(c, new Set()); cols.get(c).add(`${x},${y}`); }
    for (const [c, set] of cols) {
      const boxes = [], open = new Map();
      for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) {
        if (!set.has(`${x},${y}`) || set.has(`${x - 1},${y}`)) continue;
        let e = x;
        while (set.has(`${e + 1},${y}`)) e++;
        const k = `${x},${e}`, o = open.get(k);
        if (o && o[3] === y - 1) o[3] = y;
        else { const n = [x, e, y, y]; open.set(k, n); boxes.push(n); }
      }
      for (const [a, b, y0, y1] of boxes) p.r(c, a, y0, b - a + 1, y1 - y0 + 1);
    }
    return p.svg();
  }
}

const g = (cls, inner, outline) => `<g class='${cls}'${outline ? " filter='url(#o)'" : ""}>${inner}</g>`;
// Right-hand parts mirror the left around the laptop's center column.
const mirror = (pts) => pts.map(([x, y]) => [63 - x, y]);
const mirrorPx = (pts) => pts.map(([x, y]) => [64 - x, y]);

// Typing tentacles reach around the lid; "up" lifts the tip off the keys.
const TYPE = {
  down: [[[18, 21], [16, 24], [15, 28], [15, 31], [16, 33], [18, 34]], [[20, 36], [21, 36]]],
  up: [[[18, 21], [16, 24], [15, 28], [15, 31], [16, 32]], [[18, 32], [18, 31]]],
};
const typing = (leftUp) => {
  const [l, r] = leftUp ? [TYPE.up, TYPE.down] : [TYPE.down, TYPE.up];
  return new Sprite().tube(l[0], "L", l[1]).tube(mirror(r[0]), "K", mirrorPx(r[1])).svg();
};

// The kraken is baked into the theme's PNG as a strip of FRAMES stills (FRAME_SECONDS apart), and
// CSS steps through them. frame(i) draws one still: every moving part is picked from the clock
// instead of animated, so the bake can photograph it.
export const KRAKEN_FRAMES = 16, KRAKEN_SECONDS = 4;
const STILL = (() => {
  const s = new Sprite();
    // Curls under the laptop, rainbow tips.
    const curl = [[22, 39], [21, 41], [19, 42]], curlTip = [[17, 42], [18, 42], [17, 43], [18, 43]];
    s.tube(curl, "T", curlTip).tube(mirror(curl), "K", mirrorPx(curlTip)).tube([[31, 39], [31, 41], [32, 42]], "S", [[34, 42], [35, 42], [34, 43], [35, 43]]);
    // Mantle, shine, shade, screen glow, spots.
    [[3, 28, 36], [4, 25, 39], [5, 24, 40], [6, 23, 41], [7, 22, 42]].forEach(([y, a, b]) => s.row(y, a, b, "k1"));
    s.box(21, 8, 43, 23, "k1");
    [[4, 26, 28], [5, 25, 26], [6, 24, 24], [7, 23, 23], [8, 22, 22], [9, 22, 22]].forEach(([y, a, b]) => s.row(y, a, b, "k3"));
    [[4, 39, 39], [5, 39, 40], [6, 40, 41], [7, 41, 42]].forEach(([y, a, b]) => s.row(y, a, b, "k2"));
    s.box(42, 8, 43, 21, "k2").row(21, 23, 41, "kg").row(20, 26, 38, "kg");
    for (const [x, y] of [[29, 7], [30, 7], [30, 8], [35, 6], [36, 6], [39, 10], [39, 11], [38, 11], [24, 11], [24, 12]]) s.set(x, y, "sp");
    // Arms: a mug of coffee on the left, an idea bulb on the right.
    const arm = [[20, 15], [18, 16], [16, 16], [14, 15], [13, 13], [12, 11]], armTip = [[11, 9], [11, 10], [12, 10]];
    s.tube(arm, "L", armTip).tube(mirror(arm), "G", mirrorPx(armTip));
    s.row(6, 6, 10, "m2").row(7, 7, 9, "cf").box(6, 8, 10, 11, "K").box(10, 7, 10, 11, "m2").set(6, 7, "m2").box(5, 8, 5, 9, "m2");
    s.row(2, 51, 53, "gb").box(50, 3, 54, 4, "gb").row(5, 51, 53, "gb").set(51, 3, "e").row(6, 51, 53, "gy").box(52, 7, 52, 8, "gy");
    // Eyes with dark rims, blush, a small smile.
    for (const dx of [0, 12]) {
      s.row(11, 25 + dx, 27 + dx, "o").row(12, 24 + dx, 28 + dx, "o").box(23 + dx, 13, 29 + dx, 16, "o").row(17, 24 + dx, 28 + dx, "o").row(18, 25 + dx, 27 + dx, "o");
      s.row(12, 25 + dx, 27 + dx, "e").box(24 + dx, 13, 28 + dx, 16, "e").row(17, 25 + dx, 27 + dx, "e");
    }
    s.row(19, 24, 25, "bl").row(19, 39, 40, "bl");
    for (const [x, y] of [[30, 19], [31, 20], [32, 20], [33, 20], [34, 19]]) s.set(x, y, "o");
    // Laptop seen from behind: lid with the leaf logo, keyboard deck in front.
    s.box(18, 21, 46, 37, "lo").box(19, 22, 45, 36, "lid").row(22, 20, 44, "lb");
    s.box(14, 36, 50, 40, "lo").row(37, 15, 49, "kb").box(15, 38, 49, 39, "kf");
    s.set(32, 26, "lg").row(27, 31, 33, "lg").box(30, 28, 34, 29, "lg").row(30, 31, 33, "lg").box(32, 31, 32, 32, "lg");
    return s.svg();
})();

export function krakenFrame(i) {
  const t = (i * KRAKEN_SECONDS) / KRAKEN_FRAMES;
  const pupils = new Px(), lids = new Px();
  for (const dx of [0, 12]) { pupils.r("p", 26 + dx, 14, 2, 3).r("e", 26 + dx, 14); lids.r("k1", 24 + dx, 12, 5, 6).r("o", 24 + dx, 15, 5, 1); }
  const sprout = (tilt) => new Sprite().box(32, 1, 32, 2, "g2").row(0, tilt ? 31 : 30, tilt ? 34 : 31, "G").set(tilt ? 30 : 31, 1, "G").set(tilt ? 34 : 33, tilt ? 0 : 1, "G").svg();
  const lit = new Px().r("y1", 51, 2, 3, 1).r("y1", 50, 3, 5, 2).r("y2", 51, 3, 2, 1).r("y1", 51, 5, 3, 1);
  for (const [x, y] of [[52, 0], [48, 2], [56, 2], [47, 5], [57, 5]]) lit.r("y1", x, y);
  const steam = (k) => new Px().r("st", 7 + k, 4).r("st", 8 - k, 3).r("st", 7 + k, 2).r("st", 9 + k, 1).svg();
  const look = t < 1.5 ? 0 : t < 2.5 ? -1 : t < 3.5 ? 1 : 0;
  const logo = ["L", "P", "T", "S", "G", "K"][Math.floor((i * 6) / KRAKEN_FRAMES)];
  const css = Object.entries(C).map(([k, v]) => paint(k, v)).join("") + LINE_CSS + `.lg{color:${C[logo]}}.st{opacity:.75}`;
  const filter = "<filter id='o' x='-5%' y='-5%' width='110%' height='110%'><feMorphology in='SourceAlpha' operator='dilate' radius='1' result='d'/><feFlood flood-color='#24163d'/><feComposite in2='d' operator='in'/><feMerge><feMergeNode/><feMergeNode in='SourceGraphic'/></feMerge></filter>";
  return `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='48' viewBox='0 0 64 48' shape-rendering='crispEdges'><style>${css}</style><defs>${filter}</defs>` +
    g("", STILL, true) + (t >= 2.75 && t < 3.5 ? lit.svg() : "") + steam(t % 1 < 0.5 ? 0 : 1) +
    g("", sprout(t % 2 < 1 ? 0 : 1), true) + `<g transform='translate(${look} 0)'>${pupils.svg()}</g>` + (t >= 3.75 ? lids.svg() : "") +
    g("", typing(i % 2 === 1), true) + "</svg>";
}

// The baked sheet: the 640×360 scene with the kraken stills in two rows of 8 below it, all at 3×.
export const SHEET = { width: 640, height: 360 + 2 * 48, scale: 3 };
export function sheetSvg(scene) {
  const img = (svg, x, y, w, h) => `<image href='data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27")}' x='${x}' y='${y}' width='${w}' height='${h}'/>`;
  const ship = Array.from({ length: 4 }, (_, i) => img(airshipFrame(i), 512 + (i % 2) * 64, 360 + Math.floor(i / 2) * 48, 64, 48)).join("");
  const stills = Array.from({ length: KRAKEN_FRAMES }, (_, i) => img(krakenFrame(i), (i % 8) * 64, 360 + Math.floor(i / 8) * 48, 64, 48)).join("");
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${SHEET.width * SHEET.scale}' height='${SHEET.height * SHEET.scale}' viewBox='0 0 ${SHEET.width} ${SHEET.height}'>${img(scene, 0, 0, 640, 360)}${stills}${ship}</svg>`;
}
// Steps the working indicator (chrome.css, 192×144 at 3×) through the stills in the sheet.
export const krakenCss = () => `@keyframes npKr{${Array.from({ length: KRAKEN_FRAMES }, (_, i) => `${+((i * 100) / KRAKEN_FRAMES).toFixed(2)}%{background-position:-${(i % 8) * 192}px -${1080 + Math.floor(i / 8) * 144}px}`).join("")}}@media(prefers-reduced-motion:reduce){[data-timeline-row-kind=working] span::after,[data-timeline-row-kind=work-live]>div::after{animation:none!important}}`;
