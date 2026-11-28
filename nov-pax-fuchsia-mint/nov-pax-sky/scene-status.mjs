// These image URLs stay byte-for-byte stable across clock ticks so a status reveal
// can finish even as the weather and sky behind it update.
import { Px, dataUri, paint, LINE_CSS } from "./px.mjs";
import { ground } from "./farm.mjs";
import { IRRIGATION, LOCK, MILL } from "./farm-details.mjs";
import { person } from "./life.mjs";

const PALETTE = {
  a: "#67ffd0", b: "#ffd778", r: "#ff737d", h: "#fff2bb", g: "#ffbc64",
  w: "#dfac70", d: "#72513d", n: "#263d4e", q: "#f8d7a4", s1: "#f0c199",
  s2: "#a46b58", r1: "#382b3c", r3: "#bd7954", pt: "#52687e",
  m: "#abf6d1", p: "#eea4d9", v: "#8ac9f7", f: "#ffac7d", leaf: "#7ecb7c",
};
const PIXELS = LINE_CSS.slice(0, LINE_CSS.lastIndexOf("g{"));
const motion = "@media(prefers-reduced-motion:reduce){g{animation:none!important}}";
const tint = (body, opacity) => `<g opacity='${opacity}'>${body}</g>`;
const lanternPulse = (body, seconds) => `<g style='animation:lamplight ${seconds}s steps(${seconds * 2}) infinite'>${body}</g>`;
const lamplight = "@keyframes lamplight{50%{opacity:.67}}";
const sprite = (body, kf = "") => {
  const used = new Set([...body.matchAll(/class='([^']+)'/g)].flatMap(m => m[1].split(" ")));
  const colors = [...used].filter(c => PALETTE[c]).map(c => paint(c, PALETTE[c])).join("");
  return dataUri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360' preserveAspectRatio='xMidYMax slice' shape-rendering='crispEdges'><style>${PIXELS}${colors}${kf}${motion}</style>${body}</svg>`);
};
const lozenge = (c, x, y, r) => new Px().disc(c, x, y, r, 2).svg();
const lamp = (x, y, c = "b") => `<g opacity='.19'>${lozenge(c,x,y,7)}</g>` +
  new Px().r(c, x - 2, y - 2, 5, 5).r("h", x - 1, y - 1, 3, 3).svg();

const wheel = new Px().disc("n", 0, 0, 8, 2).disc("w", 0, 0, 7, 2).disc("d", 0, 0, 5, 2)
  .r("w", -7, -1, 15, 2).r("w", -1, -7, 2, 15).r("h", -1, -1, 2, 2).svg();
const millWheel = spin => `<g transform='translate(${MILL.x} ${MILL.y})'><g${spin ? " style='animation:mill 4s steps(16) infinite'" : ""}>${wheel}</g></g>`;

function inputFlag() {
  const x = 237, y = 260;
  const flag = new Px().r("d", x - 5, y - 21, 2, 22).r("a", x - 5, y - 23, 17, 3)
    .r("a", x - 4, y - 20, 13, 3).r("a", x - 4, y - 17, 8, 2)
    .r("h", x - 4, y - 23, 5, 1).svg();
  const bell = new Px().r("b", -3, 0, 6, 6).r("b", -5, 5, 10, 2).r("h", -2, 1, 2, 3).r("d", 0, 7, 1, 2).svg();
  const wave = "<path d='M-10-1h-4v4h-3m27-4h4v4h3' fill='none' stroke='#67ffd0' style='stroke-width:2'/>";
  const flagArt = `<g opacity='.24'>${lozenge("a",x,y-11,14)}</g>` + flag;
  const chime = `<g transform='translate(${x} ${y-4})'>${bell}</g>`;
  const rings = `<g transform='translate(${x} ${y-4})'>${wave}</g>`;
  return {
    signal: sprite(flagArt + chime),
    rings: sprite(rings),
  };
}

function approvalGate() {
  const {x,y} = LOCK;
  const gate = new Px().r("d", x-6,y-6,12,11).r("b",x-6,y-2,12,2)
    .r("w",x-4,y-5,2,9).r("w",x+3,y-5,2,9).r("b",x-6,y+2,12,1)
    .r("h",x-1,y-4,3,3).r("d",x,y-3).svg();
  const ferry = new Px().r("n",x-27,y+1,11,3).r("w",x-27,y,10,1).r("q",x-26,y-2,5,2)
    .r("b",x-20,y-2,2,2).svg();
  return sprite(gate + ferry + lanternPulse(lamp(x+7,y-12) + lamp(x-7,y-12),4), lamplight);
}

function failureBeacon() {
  const {x,y} = MILL;
  const breaker = new Px().r("n", x+12,y+1,9,5).r("r",x+13,y+2,7,1)
    .r("r",x+15,y+3,3,1).r("d",x+19,y-14,1,5).svg();
  const rays = `<path d='M${x+13} ${y-18}h-4m10-6v-4m6 10h4' fill='none' stroke='#ff737d' style='stroke-width:2'/>`;
  return sprite(millWheel(false) + breaker + lanternPulse(lamp(x+19,y-16,"r") + rays,2), lamplight);
}

function rainbow() {
  const rx = 260, ry = 159;
  const colors = ["#ed9cff", "#a5b1ff", "#73def8", "#79f1d4", "#b9f391", "#ffc681"];
  let d = `M-${rx} 0`, prev = 0;
  for (let x = -rx + 5; x <= rx; x += 5) {
    const y = Math.round(-ry * Math.sqrt(1 - (x/rx) ** 2));
    d += `h5v${y-prev}`;
    prev = y;
  }
  const arcs = `<defs><linearGradient id='haze' x2='0' y2='1'><stop offset='.69' stop-color='white'/><stop offset='1' stop-color='white' stop-opacity='.08'/></linearGradient><mask id='fade'><rect x='0' y='50' width='640' height='177' fill='url(#haze)'/></mask><path id='arc' style='stroke-width:inherit' d='${d}'/></defs><g mask='url(#fade)'><g transform='translate(320 223)' fill='none' stroke-linejoin='miter'>` +
    "<use href='#arc' stroke='#e5b1ff' stroke-width='13' opacity='.2'/>" +
    colors.map((c,i) => `<use href='#arc' stroke='${c}' stroke-width='6' transform='scale(${(1-i*.027).toFixed(3)})'/>`).join("") +
    "</g></g>";
  const reflections = new Px();
  const gleam = ["p","v","a","m","b","f"];
  for (let i = 0; i < 24; i++) {
    const y = 239+i*5;
    if (y >= 269 && y <= 284) continue;
    const [x,w] = ground.river(y);
    const width = Math.max(2, Math.min(w-1, w*(.45+(i%4)*.16)));
    reflections.r(gleam[i%6], x-width/2+(i%2?1:-1), y, width, 1 + i%2);
  }
  return tint(arcs,.92) + tint(reflections.svg(),.87);
}

function greenhouse() {
  const dome = "<clipPath id='dome'><path d='M340 237v-10h3v-7h5v-5h6v-4h7v-2h14v2h7v4h6v5h5v7h3v10z'/></clipPath>";
  const panes = Array.from({ length: 6 }, (_,i) => {
    const x = 340+i*9;
    const glass = new Px().r(i%3?"g":"h", x,209,8,28).r(i%2?"b":"m",x+1,228,5,3)
      .r("h",x+1,219,2,1).r("h",x+5,224,2,1);
    return tint(glass.svg(),.65);
  });
  const clipped = parts => `<g clip-path='url(#dome)'>${parts.join("")}</g>`;
  return { first:`<defs>${dome}</defs>`+clipped(panes.slice(0,3)), last:clipped(panes.slice(3)), dome:`<defs>${dome}</defs>` };
}

function bankLights() {
  const rows = [239,250,261,271,281,292,306,320,335,349];
  const lantern = (x,y) => `<use href='#lantern' x='${x}' y='${y}'/>`;
  const alongCreek = rows.map(y => {
    const [x,w] = ground.river(y);
    const edge = Math.round(x - w/2 - 3);
    return lantern(edge,y) + new Px().r("d",edge,y+2,1,4).svg();
  });
  const alongChannels = [...IRRIGATION.west.slice(2,5),...IRRIGATION.east.slice(3,-1)].map(([x,y]) => lantern(x,y-4));
  const bulb = `<defs><g id='lantern'>${lamp(0,0)}</g></defs>`;
  return { head:bulb+alongCreek.slice(0,5).join(""), tail:[...alongCreek.slice(5),...alongChannels].join(""), bulb };
}

function procession() {
  const stops = [[331,286],[341,287],[351,288]];
  return stops.map(([x,y],i) => {
    const villager = person(new Px(),0,0,{s:i%2?"s2":"s1",h:i%2?"r3":"r1",c:["p","m","v"][i],l:"pt"},1)
      .r("w",2,-7,5,3).r("d",2,-5,5,1).r("f",3,-8,2,2).r("leaf",5,-9,1,2).svg();
    return `<g transform='translate(${x} ${y}) scale(1.45)'>${villager}</g>`;
  }).join("");
}

function festival() {
  const stalls = new Px().r("d",338,288,37,3).r("w",338,286,37,2).r("d",340,290,2,4).r("d",371,290,2,4);
  for (let i=0;i<4;i++) stalls.r("w",353+i*5,283,4,3).r(["f","leaf","p","g"][i],354+i*5,282,2,1);
  const windows = new Px().r("h",302,217,6,4).r("g",309,217,5,4).r("h",302,222,6,3)
    .r("g",309,222,5,3).disc("h",272,221,3).svg();
  const sparkle = new Px();
  for (const [x,y] of [[302,241],[338,244],[394,246],[367,193],[278,243],[410,234],[324,259],[353,273],[378,273],[328,282]]) {
    sparkle.r("h",x-2,y,5,1).r("h",x,y-2,1,5).r("g",x,y,1,1);
  }
  const crown = rainbow() + tint(sparkle.svg(),.84);
  const lamps = bankLights();
  const glass = greenhouse();
  const house = glass.first + windows + stalls.svg();
  return {
    crown: sprite(crown),
    march: sprite(procession()),
    house: sprite(house),
    panes: sprite(glass.dome + glass.last),
    head: sprite(lamps.head),
    tail: sprite(lamps.bulb + lamps.tail),
  };
}

const input = inputFlag();
export const festivalArt = Object.freeze(festival());
export const statusArt = Object.freeze({
  wheel: sprite(millWheel(true),"@keyframes mill{to{transform:rotate(360deg)}}"),
  input: input.signal,
  rings: input.rings,
  approval: approvalGate(),
  failure: failureBeacon(),
});
