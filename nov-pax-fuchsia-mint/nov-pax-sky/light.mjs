// Light appearance for the Nov Pax theme, carried inside the same theme file. T3 puts `.dark` on <html>
// in dark mode, so `:root:not(.dark)` is light mode.
//   colors   variants.light holds the light color roles (T3 uses them when the appearance is light)
//   css      every UI color that differs in light becomes var(--qN,<dark value>); only the light
//            values are defined, under :root:not(.dark), so dark mode renders exactly as before
// The scene (sky, farm, kraken) is untouched: the data URIs escape "#" as %23, so they never match.

// Dark UI color (6-digit base) → light. Alpha suffixes carry over unless TOKENS overrides the token.
const BASE = {
  // text and icons on glass
  f8f2e7: "2b1733", fff9f0: "2b1733", fff6ec: "2b1733", fad4fb: "a21caf", "6ee7b7": "0e8a66", e879f9: "c026d3",
  cec1d5: "6b5876", c6bccb: "7a6a83", e4c4ee: "86198f", b8f5dc: "0f766e", c6f7e2: "0b6b4f", d1d5db: "4b5563",
  d4d8de: "5b6270", ff9f98: "d6453b", ffbe98: "c2410c", ffd778: "a86a12", "0d1c20": "ffffff", "210919": "0000",
  // surfaces: dark plum glass → frosted pearl glass
  "23182e": "fbf6fd", "171322": "f4edf7", e8d4f0: "5b2a6a", f5e2ff: "8b3a9a", "67215f": "f5d0fe", "140f22": "fbf7fd",
  "2a0a2e": "fdf2fe", "191127": "fbf6fd", "172c2b": "eefbf5", "171020": "fbf6fd",
};
// Whole tokens whose alpha changes too: light glass needs more body to carry dark text over a night
// scene, and light-mode shadows are softer.
const TOKENS = {
  "#120c22a6": "#fffaffb3", "#100c22a6": "#fffaffb8", "#5b0f5266": "#fdf4ff8c", "#23182eb3": "#fbf6fdc4",
  "#281a36db": "#fffaffdb", "#180f2dc7": "#fffaffd9", "#180f2d9e": "#fffaffc4", "#170e2854": "#fffaffb0",
  "#190e2928": "#fffaff94", "#100b224a": "#fffaff52", "#08051180": "#3b1d4a38", "#08051160": "#3b1d4a30",
  "#02091448": "#2b123a24", "#9b2d8a5c": "#fdf4ff8c", "#3a1a4a8c": "#fbf6fdc4", "#1f3a3a80": "#eefbf5b0", "#e879f966": "#c026d340", "#2a0a2ecc": "#fdf2fecc", "#2a0a2ef2": "#fdf2fef2",
};
// Dark glass dims what's behind it; light glass brightens it.
const LITERALS = [
  ["brightness(.72)", "brightness(var(--qX,.72))"],
  ["brightness(.78)", "brightness(var(--qY,.78))"],
  ["--np-backdrop-light,.85", "--np-backdrop-light,var(--qY,.85)"],
  ["--np-backdrop-light:.72", "--np-backdrop-light:var(--qX,.72)"],
];
// Jewel glass (glass.mjs, sidebar.css) turns pastel: lighter stops, more body, no text shadow.
const LIGHT_LITERALS = "--qX:1.12;--qY:1.1;--nj1:.95;--nj2:.88;--na:.8;--nts:0";
// Work-log rows sit straight on the scene. Dark mode lights their text; light mode keeps the app's dark
// text and frosts the row instead (the spread shadow pads it without moving the layout).
const LIGHT_EXTRA = ":root:not(.dark) [data-timeline-row-kind]:not([data-timeline-row-kind=message])>div{background:#fbf6fdc4;box-shadow:0 0 0 6px #fbf6fdc4;border-radius:10px;backdrop-filter:blur(8px);text-shadow:none!important}";

// Light color roles. The scene shows through `sidebar` and the glass, so those stay transparent.
const COLORS = {
  canvas: "#f6eff8", chrome: "#f6eff8", surface: "#fbf7fc", surfaceRaised: "#ffffff", surfaceOverlay: "#fdf9fe",
  text: "#2b1733", textMuted: "#6b5876", border: "#e2d3e8", input: "#fbf7fc", focus: "#0e8a66", accent: "#0e8a66",
  accentForeground: "#ffffff", secondary: "#f1e6f4", secondaryForeground: "#3a1f44", muted: "#f1e8f4",
  mutedForeground: "#6b5876", placeholder: "#8d7d95", sidebar: "#00000000", sidebarForeground: "#3a1f44",
  sidebarMutedForeground: "#6b5876", sidebarRowHover: "#8b3a9a19", sidebarRowActive: "#f5d0fe", sidebarRowSelected: "#f5d0fe",
  sidebarBorder: "#a21caf14", sidebarControlSurface: "#fdf4ff99", toolbar: "#fbf6fd", toolbarForeground: "#2b1733",
  messageSurface: "#ffffff", messageForeground: "#2b1733", codeBackground: "#f4edf7", codeForeground: "#3a1f44",
  terminalBackground: "#fbf6fd", terminalForeground: "#2b1733", terminalCursor: "#0e8a66", terminalSelection: "#c026d333",
  terminalScrollbar: "#c026d340", terminalScrollbarHover: "#c026d380", searchMatchBackground: "#f0abfc66",
  searchMatchForeground: "#2b1733", warning: "#c2410c", update: "#c026d3",
};

const lightOf = (token) => {
  const t = token.toLowerCase();
  if (TOKENS[t]) return TOKENS[t];
  const base = BASE[t.slice(1, 7)];
  return base && `#${base}${base.length === 6 ? t.slice(7) : ""}`;
};

// theme: the finished dark theme object. Returns it with the light palette added.
export function withLight(theme) {
  const vars = new Map(); // light value → var name, so equal colors share one variable
  const name = (light) => vars.get(light) ?? vars.set(light, `--q${vars.size.toString(36)}`).get(light);
  let css = theme.css.replace(/#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])/g, (tok) => {
    const light = lightOf(tok);
    return light ? `var(${name(light)},${tok})` : tok;
  });
  for (const [from, to] of LITERALS) css = css.replaceAll(from, to);
  const defs = [...vars].map(([light, v]) => `${v}:${light}`).join(";");
  css = `:root:not(.dark){${defs};${LIGHT_LITERALS}}` + css + LIGHT_EXTRA;
  return { ...theme, css, variants: { light: COLORS } };
}
