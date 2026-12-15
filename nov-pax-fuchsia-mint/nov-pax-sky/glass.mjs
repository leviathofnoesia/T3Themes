// Liquid glass for every glass surface in the theme (anything using --nlf, plus the rim rule below).
//   bends light       a convex squircle-bezel lens: within ~20px of each edge the backdrop is pulled
//                     in from further inside (up to ~70px at the rim), corners rounded, middle flat
//   refracts colors   red, green and blue bend by slightly different amounts at the edges
//   reflections       a 1px rim takes light from the scene along the top edge
// Chromium will not load feImage inside a backdrop-filter, so the displacement map is built from
// primitives (see lensMap).
// Returns CSS defining three lenses (--nlt thick, --nlf medium, --nlr thin) and the glass rules.

// Edge field: a full flood blurred by `soft` px fades toward every edge (the blur reads transparent
// outside the surface), which rounds the corners too. Copies shifted ±`reach` px on x and y give the
// slope of that field, i.e. which way is "inward", in R (x) and G (y), with 0.5 meaning no shift.
// Everything is in pixels, so a wide 60px-tall bubble bends as much at its edges as a big panel.
const shift = (dx, dy, out, ch) =>
  `<feOffset in='B' dx='${dx}' dy='${dy}'/><feColorMatrix values='${ch === "r" ? "0 0 0 1 0 0 0 0 0 0" : "0 0 0 0 0 0 0 0 1 0"} 0 0 0 0 0 0 0 0 0 1' result='${out}'/>`;
const add = (x, y, out) => `<feComposite in='${x}' in2='${y}' operator='arithmetic' k2='1' k3='1' result='${out}'/>`;
function lensMap(soft, reach) {
  return `<feFlood flood-color='#fff'/><feGaussianBlur stdDeviation='${soft}' result='B'/>` +
    shift(-reach, 0, "xl", "r") + shift(0, -reach, "yt", "g") + shift(reach, 0, "xr", "r") + shift(0, reach, "yb", "g") +
    add("xl", "yt", "p") + add("xr", "yb", "q0") +
    // map = (p + (1 - q)) / 2: above 0.5 near the left/top edges, below near the right/bottom.
    `<feComponentTransfer in='q0' result='q'><feFuncR type='linear' slope='-1' intercept='1'/><feFuncG type='linear' slope='-1' intercept='1'/></feComponentTransfer>` +
    `<feComposite in='p' in2='q' operator='arithmetic' k2='.5' k3='.5' result='m0'/>` +
    // Shape the bend like a convex squircle bezel (the profile Apple's glass follows): a dead zone keeps
    // the middle perfectly flat, then the bend climbs steeply toward the rim and saturates at it.
    `<feComponentTransfer in='m0' result='m'><feFuncR type='table' tableValues='${SQUIRCLE}'/><feFuncG type='table' tableValues='${SQUIRCLE}'/></feComponentTransfer>`;
}
// 17 samples of the map from 0 to 1 (0.5 = no bend), odd-symmetric around the middle.
const SQUIRCLE = "0 0 0 0 .02 .1 .3 .47 .5 .53 .7 .9 .98 1 1 1 1";

const channel = (scale, row, name) =>
  `<feDisplacementMap in='SourceGraphic' in2='m' scale='${scale}' xChannelSelector='R' yChannelSelector='G'/>` +
  `<feColorMatrix values='${row} 0 0 0 1 0' result='c${name}'/>`;

// One lens filter as a CSS url(). strength: displacement in px; soft/reach: how wide the bending band
// along each edge is; spread: how far blue lags red (color split).
export function lens(id, strength, soft = 14, reach = 6, spread = 0.4) {
  const f = `<svg xmlns='http://www.w3.org/2000/svg'><filter id='${id}' x='0' y='0' width='1' height='1' filterUnits='objectBoundingBox' color-interpolation-filters='sRGB'>` +
    lensMap(soft, reach) +
    channel(strength, "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0", "r") +
    channel(strength * (1 - spread / 2), "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0", "g") +
    channel(strength * (1 - spread), "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0", "b") +
    `<feBlend in='cr' in2='cg' mode='screen'/><feBlend in2='cb' mode='screen'/></filter></svg>`;
  // Only % and # need escaping inside a quoted CSS url(); the fragment picks the filter.
  return `url("data:image/svg+xml,${f.replace(/%/g, "%25").replace(/#/g, "%23")}#${id}")`;
}

// The light is painted before the lens in T3's relative wrapper. Putting it
// behind the main surface lets the existing filter bend it along the lower bezel.
function composerLight(composer) {
  const cradle = `:where([data-chat-composer-form]) :has(>${composer})`;
  return `@supports(backdrop-filter:blur(1px)){
    ${composer}{
      --np-glass-fill:linear-gradient(180deg,#180f2dc7 0%,#180f2d9e 53%,#170e2854 80%,#190e2928),
        radial-gradient(ellipse 29% 40px at 10% 103%,#f372ffed,transparent 88%),
        radial-gradient(ellipse 31% 39px at 37% 103%,#abc4fff2,transparent 88%),
        radial-gradient(ellipse 28% 41px at 64% 104%,#69ffe3ee,transparent 89%),
        radial-gradient(ellipse 30% 39px at 91% 103%,#ffd6a2eb,#ff86b56f 44%,transparent 88%),#100b224a;
      --np-glass-rim:linear-gradient(150deg,#fff9ef9e,#fff0 40%),linear-gradient(0deg,#ebdeffac,#fff0 28%);
      --np-glass-blur:1.7px;--np-backdrop-light:.72;--np-backdrop-contrast:.86;
    }
    ${cradle}::before{
      content:"";position:absolute;z-index:0;inset:auto 0 -7px;height:41px;pointer-events:none;app-region:initial;
      mask:linear-gradient(90deg,transparent,#000 7% 93%,transparent),linear-gradient(#0000,#000 22% 72%,transparent);mask-composite:intersect;
      background:radial-gradient(ellipse at 17% 68%,#e583ffd9,#b089fd88 31%,transparent 67%),
        radial-gradient(ellipse at 52% 67%,#71f4e8eb,#8bbfff9e 28%,transparent 68%),
        radial-gradient(ellipse at 83% 68%,#ffdfa3e3,#ffa1c692 32%,transparent 68%);
    }
    ${composer}::before{
      content:"";position:absolute;z-index:-1;left:3%;width:31%;height:22px;bottom:0;
      border-radius:inherit;pointer-events:none;app-region:initial;opacity:0;
      background:radial-gradient(ellipse at 44% 100%,#fff4deda,#cefffa8a 22%,transparent 70%);
    }
    @media(prefers-reduced-motion:no-preference){
      ${composer}:is(:hover,:focus-within)::before{animation:npGlassGlint 1.8s cubic-bezier(.23,.61,.4,1) both}
      @keyframes npGlassGlint{
        from{transform:translateX(0);opacity:0}
        31%{opacity:.8}
        72%{opacity:.38}
        to{transform:translateX(202%);opacity:0}
      }
    }
    @media(prefers-reduced-transparency:reduce),(prefers-contrast:more),(forced-colors:active){
      ${cradle}::before,${composer}::before{content:none}
    }
    @media(forced-colors:active){
      ${composer}{--ns:Canvas;--nb:none}
    }
  }`.replace(/\s*\n\s*/g," ");
}

export function glassCss() {
  // Like Apple's glass, thickness follows size: big surfaces get a wide, strong bezel, message bubbles
  // a medium one, sidebar rows a thin gentle one. A little contrast compression behind the glass keeps
  // text legible over busy scenery (Apple narrows the backdrop's dynamic range the same way).
  const COMPOSER = "[data-chat-composer-main-surface]";
  const THICK = `${COMPOSER},[data-chat-header]`;
  const MSG = "[data-message-role=assistant] .chat-markdown,[data-user-message-bubble]";
  const MEDIUM = `${MSG},[data-thread-details-card]`;
  const GLASS = `${THICK},${MEDIUM}`;
  const ROWS = "[data-slot=sidebar] :is(li[data-thread-item]>[data-testid^=sidebar-row-],[data-testid=sidebar-project-folder])";
  const back = (l, b) => `backdrop-filter:var(--nb,var(${l}) blur(var(--np-glass-blur,${b}px)) saturate(170%) brightness(var(--np-backdrop-light,.85)) contrast(var(--np-backdrop-contrast,.92)))!important`;
  // Jewel glass: the fill is the surface's own hue (--nt), bright at the top-left and deeper at the
  // bottom-right, so a bubble reads as colored glass rather than a grey panel with a tint.
  // Light mode raises both lightness stops (--nj1/--nj2) and the same rule turns pastel.
  const jewel = "linear-gradient(150deg,oklch(from rgb(var(--nt)) var(--nj1,.6) calc(c*1.5) h/var(--na,.7)),oklch(from rgb(var(--nt)) var(--nj2,.44) calc(c*1.2) h/var(--na,.76)) 75%)";
  // Each message gets one of the six rainbow hues from a character of its id: the last one for
  // UUID ids, the one before "%3At" for provider ids, which all end in "%3Atext%3A0" or
  // "%3Athinking%3A1". The second pass comes later so it wins on provider ids, which also end in 0 or 1.
  // UUIDs are hex, so the first pass only needs 0-f, and its sixth hue is the default --nt (chrome.css).
  const pass = (chars, hues, sel) => hues.map((n) => `${[...chars].filter((_, i) => i % 6 === n - 1).map(sel).join(",")}{--nt:var(--np${n})}`).join("");
  const rainbow = pass("0123456789abcdef", [1, 2, 3, 4, 5], (c) => `[data-message-id$="${c}" i]`) +
    pass("0123456789abcdefghijklmnopqrstuvwxyz", [1, 2, 3, 4, 5, 6], (c) => `[data-message-id*="${c}%3At" i]`);
  // T3 fades the chat scroller's top and bottom with a mask. Any mask makes that element a backdrop
  // root, so every message bubble's backdrop-filter only saw the (transparent) scroller and the glass
  // did nothing: no blur, no bend. Dropping the mask lets the bubbles see the scene behind them.
  return `:root{--nlf:${lens("lg", 140, 15, 7, 0.45)};--nlt:${lens("lt", 190, 20, 9, 0.5)};--nlr:${lens("lr", 40, 5, 3, 0.4)}}` +
    ".messages-timeline-scroll{mask-image:none!important;-webkit-mask-image:none!important}" +
    // Same trap on the new-thread screen: the composer's wrapper carries a view-transition-name (T3
    // animates it between screens), which also makes it a backdrop root. Drop the name except while a
    // transition is actually running, so the glass works and the animation still captures it.
    ':root:not(:active-view-transition) [style*="t3-mobile-composer"]{view-transition-name:none!important}' +
    `:is(${THICK}){${back("--nlt", 2)}}:is(${MEDIUM}){${back("--nlf", 1.5)}}:is(${ROWS}){${back("--nlr", 1.5)}}` +
    `:is(${GLASS}){background:var(--ns,var(--np-glass-fill,${jewel}))!important}` + rainbow +
    `:is(${MSG}){border-color:oklch(from rgb(var(--nt)) .9 calc(c*.8) h/.6)!important;text-shadow:0 1px 2px oklch(from rgb(var(--nt)) .2 .05 h/var(--nts,.6))}` +
    "[data-chat-header]{--np-glass-fill:linear-gradient(110deg,rgba(var(--np1),.2),rgba(var(--np6),.13) 55%,rgba(var(--np4),.2)),#191127e0;--np-glass-rim:linear-gradient(110deg,#f0abfc80,transparent 46%,#6ee7b780)}" +
    // A top edge and a short shadow establish the glass above the scene.
    `:is(${GLASS}){box-shadow:var(--np-glass-shadow,inset 0 1px 0 #ffffff40,0 7px 22px #02091448)!important;` +
    // The rim is a separate reflection layer. app-region:initial matters:
    // the desktop app makes the chat header a window-drag area, the rim inherits that, and as the header's
    // last child its drag area would cover the header buttons (pointer-events does not stop drag areas).
    // `initial` means no region at all; Chromium reads `none` as no-drag, which would stop window dragging.
    `&::after{content:""!important;position:absolute;inset:0;z-index:0;border-radius:inherit;pointer-events:none;app-region:initial;padding:1px;` +
    `background:var(--np-glass-rim,linear-gradient(145deg,#ffffff73,#fff0 38%,#fff0 80%,#ffffff32))!important;` +
    `mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;backdrop-filter:var(--np-rim-filter,brightness(1.45) saturate(1.25))}` +
    `@media(prefers-reduced-transparency:reduce),(prefers-contrast:more),(forced-colors:active){&::after{content:none!important}}}` + composerLight(COMPOSER);
}
