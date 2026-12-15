// Working threads send villagers out to the farm. Status scenes are independent of the live sky.
import { Px, anim, paint, relight, LINE_CSS, dataUri } from "./px.mjs";
import { track, person } from "./life.mjs";
import { statusArt, festivalArt } from "./scene-status.mjs";

const COLORS = {
  s1: "#f3cba9", s2: "#c98e66", s3: "#8a5a3f", r1: "#3a2a24", r2: "#b8643a", r3: "#efd9a0", r4: "#5a3a7a", pt: "#3f4c6d",
  L: "#d0a3da", P: "#7d8fd8", T: "#6fb4c4", S: "#7cb8a7", G: "#8fbf8a", K: "#ffbe98",
  w1: "#a5744f", w2: "#7a5238", w3: "#c99c6c", gy: "#a9b1ba", rd: "#e46a5a", or: "#f39a4c", yl: "#ffd25e", g3: "#5f9c5a", wa2: "#86c2dc", wt: "#fbf6ee", dk: "#2d3535",
  sc: "#3b3550", sc2: "#524a6c", bz: "#c79a3a",
};
const GLOW = { xF: "#ffe28a", xg: "#ffc970" };
// CSS can't nest :has(), so running threads are counted as the rows right after the Working
// shelf header (that shelf holds exactly the running threads), and done threads aren't counted.
const AFTER_WORKING = (n) => "[data-testid=sidebar-working-header]" + " + li[data-thread-item]".repeat(n);

const svgDoc = (body, env, kf) => {
  const used = new Set([...body.matchAll(/class='([^']+)'/g)].flatMap((m) => m[1].split(" ")));
  const css = [...used].map((c) => (COLORS[c] ? paint(c, relight(COLORS[c], env)) : GLOW[c] ? paint(c, GLOW[c]) : "")).join("") + LINE_CSS;
  const anims = new Set([...body.matchAll(/animation:([\w-]+) /g)].map((m) => m[1]));
  const keep = [...`@keyframes fl{50%{opacity:0}}${kf}`.matchAll(/@keyframes ([\w-]+)\{(?:[^{}]|\{[^{}]*\})*\}/g)].filter((m) => anims.has(m[1])).map((m) => m[0]).join("");
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360' preserveAspectRatio='xMidYMax slice' shape-rendering='crispEdges'><style>${css}${keep}@media(prefers-reduced-motion:reduce){g{animation:none!important}}</style>${body}</svg>`;
};
const flip = (T, d, a, b, off = 0) => `<g style='${anim(T, "fl", d, { off, steps: 1 })}'>${a}</g><g style='${anim(T, "fl", d, { off: off + d / 2, steps: 1 })}'>${b}</g>`;

// Agent villagers are drawn at 2× around their feet (x, y) so they read as the stars of the scene.
const big = (x, y, inner) => `<g transform='translate(${x} ${y}) scale(2) translate(${-x} ${-y})'>${inner}</g>`;
const bigAt0 = (inner) => `<g transform='scale(2)'>${inner}</g>`;

// A villager working one spot: two poses swapping, plus a lantern after dark.
function worker(env, x, y, look, a, b, d = 1) {
  const p0 = person(new Px(), x, y, look);
  const lamp = env.li > 0.3 ? `<g opacity='${env.li.toFixed(2)}'>${new Px().r("xF", x + 3, y - 5, 2, 2).svg()}<g opacity='.25'>${new Px().disc("xg", x + 4, y - 4, 5).svg()}</g></g>` : "";
  return big(x, y, p0.svg() + flip(env.T, d, a.svg(), b.svg()) + lamp);
}

export function agentLayers(env) {
  const { T } = env;
  const ctx = { T, kf: "" };
  const v = [];
  // 1 watering the bean bed
  v.push(worker(env, 150, 298, { s: "s1", h: "r1", c: "L", l: "pt", hat: "yl" }, new Px().r("gy", 152, 291, 4, 3).r("wa2", 157, 293), new Px().r("gy", 152, 292, 4, 3).r("wa2", 157, 295).r("wa2", 158, 297)));
  // 2 picking apples in the orchard
  v.push(worker(env, 330, 228, { s: "s2", h: "r2", c: "P", l: "pt", hat: "rd" }, new Px().r("s2", 331, 216, 1, 3).r("rd", 331, 215), new Px().r("s2", 329, 217, 1, 2).r("w3", 333, 222, 3, 2).r("rd", 334, 221)));
  // 3 smoking the beehives
  v.push(worker(env, 432, 268, { s: "s3", h: "r3", c: "wt", l: "pt", hat: "wt" }, new Px().r("gy", 435, 262, 2, 3).r("wt", 436, 259).r("wt", 437, 257), new Px().r("gy", 435, 262, 2, 3).r("wt", 437, 258).r("wt", 438, 255)));
  // 4 hauling seedlings along the path
  const path = [[318, 262, 1], [336, 300, 1], [350, 340, 1, 3], [336, 300, -1], [318, 262, -1, 3]];
  v.push(track(ctx, "vw", 40, path)(bigAt0(person(new Px(), 0, 0, { s: "s2", h: "r1", c: "S", l: "pt" }, 1).r("w3", 2, -6, 5, 2).r("G", 2, -8, 1, 2).r("G", 4, -8, 1, 2).r("G", 6, -8, 1, 2).svg())));

  return { villagers: v.map(body => dataUri(svgDoc(body, env, ctx.kf))) };
}

// Match the sidebar status labels and gate the festival on a successful idle workspace.
export function agentCss(a, front, fixed) {
  const wrapper = "[data-slot=sidebar-wrapper]", sidebar = "[data-slot=sidebar]";
  const has = selector => `:has(${sidebar} ${selector})`;
  const state = name => `[aria-label*=", ${name},"]`;
  const input = `:is(${state("Input")},${state("Request")})`;
  const approval = state("Approval");
  const failure = state("Failed");
  const active = `:is([data-testid=sidebar-working-header],${state("Working")},${state("Running")})`;
  const allClear = `${has(state("Done"))}:not(${has(`:is(${active},${input},${approval},${failure})`)})`;
  const villagers = a.villagers.map((_,i) => `v${i}`);
  const names = ["failure","approval","input","rings","wheel","crown","march","house","panes","head","tail",...villagers];
  const position = name => name === "march" ? "var(--ag-march-pos,center bottom)" : "center bottom";
  const layer = name => `var(--ag-paint-${name},var(--ag-${name},none)) ${position(name)}/cover no-repeat`;
  const declaration = (name,image) => `--ag-${name}:${image};`;

  // Background SVGs can be reused by the browser between status changes. Drive the sequence
  // on the wrapper's pseudo-element so every new all-clear starts at the first frame.
  const clear = "linear-gradient(transparent,transparent)";
  const blend = (name,amount) => `--ag-paint-${name}:-webkit-cross-fade(var(--ag-${name}),${clear},${amount});`;
  const fade = (name,start,duration) =>
    blend(name,`clamp(0%,calc((${start+duration} - var(--ag-time))*${Math.round(100/duration)}%),100%)`);
  const pixel = "max(.15625vw,.277778vh)";
  const parade = `--ag-walk:clamp(0,calc((var(--ag-time) - 1.2)/4),1);--ag-march-pos:calc(50% + (var(--ag-walk) - 1)*54*${pixel}) calc(100% + (var(--ag-walk) - 1)*16*${pixel});`;
  const sequence = [
    fade("head",0,.75), fade("tail",.6,1.05), fade("house",.85,.9),
    fade("panes",1.45,.85), fade("march",1.15,.8), fade("crown",2.2,1.65), parade,
  ].join("");

  return [
    `${wrapper}{${declaration("wheel",statusArt.wheel)}}`,
    `${wrapper}${has(failure)}{--ag-wheel:none;${declaration("failure",statusArt.failure)}}`,
    `${wrapper}${has(input)}{${declaration("input",statusArt.input)}}`,
    `${wrapper}${has(approval)}{${declaration("approval",statusArt.approval)}}`,
    `${wrapper}${allClear}{${Object.entries(festivalArt).map(([name,image]) => declaration(name,image)).join("")}}`,
    // The collapsed Working shelf still sends the first villager to the fields.
    `${wrapper}${has(active)}{${declaration("v0",a.villagers[0])}}`,
    ...a.villagers.slice(1).map((image,i) => `${wrapper}${has(AFTER_WORKING(i+2))}{${declaration(villagers[i+1],image)}}`),
    `${wrapper}::after{${fixed};background:${names.map(layer).join(",")},${front}}`,
    `@property --ag-time{syntax:"<number>";inherits:false;initial-value:6}
    @property --ag-ring{syntax:"<percentage>";inherits:false;initial-value:100%}
    @supports(background-image:-webkit-cross-fade(${clear},${clear},0%)){
      @keyframes npFestival{from{--ag-time:0}to{--ag-time:6}}
      @keyframes npRing{0%,50%,100%{--ag-ring:100%}16.67%,66.67%{--ag-ring:10%}33.33%,83.33%{--ag-ring:64%}}
      ${wrapper}${allClear}::after{animation:npFestival 6s steps(24) both;${sequence}}
      ${wrapper}${has(input)}::after{animation:npRing 1.5s steps(1) both;${declaration("rings",statusArt.rings)}${blend("rings","var(--ag-ring)")}}
      @media(prefers-reduced-motion:reduce){${wrapper}::after{animation:none!important}}
    }`,
  ].join("").replace(/\s*\n\s*/g," ");
}
