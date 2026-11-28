// The Fuchsia Mint look, applied to the theme on every tick. Ported from
// themes/nov-pax-fuchsia-mint-src/build.js; per-view styling still lives in that folder's views.css,
// so edits there land on the next tick.
//   footer      icons pack into an 8-column grid with Projects / New thread / Search slots
//   recolor     sage, lilac and blurple UI hex colors become mint and fuchsia (scene data URIs
//               escape "#" as %23, so the pixel art keeps its own palette)
//   selection   fuchsia selected rows, mint icons, matching color roles
import { readFileSync } from "node:fs";

const FOOTER_START = "[data-slot=sidebar-inner]>div:has(>[data-slot=sidebar-footer]){";
const FOOTER_END = '[aria-label="No project"]';
const FOOTER = `[data-slot=sidebar-inner]>div:has(>[data-slot=sidebar-footer]){position:relative;&>[data-slot=sidebar-footer]>[data-slot=sidebar-menu]{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;&>li{margin:0!important;min-width:0;display:flex;justify-content:center;grid-row:1}&>li:has([aria-label=Settings]){grid-column:1}&>li:has([aria-label="Pull requests"]){grid-column:2}&>li:has([aria-label=Issues]){grid-column:3}&>li:has([aria-label=Usage]){grid-column:4}&>li:has([aria-label^=Update]){grid-column:8}&>li[aria-hidden]{position:absolute;bottom:32px;left:0;right:0}}& :is([data-slot=sidebar-footer] [data-slot=sidebar-menu]>li:not(:has(>div>button+span)),[data-slot=sidebar-group]:has(input[type=search])) button{width:100%;max-width:28px;min-width:0;height:28px;padding:0;justify-self:center}&>div:has(>[data-slot=sidebar-group] [aria-label="Search threads"]){position:absolute;bottom:var(--sidebar-content-inset);left:0;right:0;width:auto!important;pointer-events:none;& [data-slot=sidebar-group]{padding:0 var(--sidebar-content-inset)!important;&>div{display:grid!important;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;width:100%}}& div:has(>[aria-label="New thread"]){display:contents}& [aria-label=Projects]{grid-area:1/5}& [aria-label="New thread"]{grid-area:1/6}& button{pointer-events:auto}& div:has(>svg.lucide-search){grid-area:1/7;box-sizing:border-box;position:relative;pointer-events:auto;width:100%;max-width:28px;min-width:0;height:28px;padding:0!important;display:grid;place-items:center;justify-self:center;& [data-slot=input-control]{display:contents}& input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}&:is(:focus-within,:has(input:not(:placeholder-shown))){position:absolute;grid-area:auto;inset:auto 4px 36px;z-index:5;width:auto;max-width:none;height:36px;display:flex;background:#2a0a2ef2;border:1px solid #6ee7b7;border-radius:8px;& input{position:static;opacity:1;cursor:text}}}}}`;

const RECOLOR = {
  "7cb8a7": "6ee7b7", "7cd3ae": "86efc0", bdf0d8: "c6f7e2", b9e3df: "b8f5dc", "8fbf8a": "6ee7b7", "6fb4c4": "5eead4", c8cee9: "c9f2e0",
  d0a3da: "f0abfc", f5d1c5: "fad4fb", c58e88: "d946ef", e9b3a3: "f5b5f9", "4b123f": "5b0f52", "290d2b": "2b0a2e", "291327": "2a0f2b",
  a5b4fc: "6ee7b7", "7d8fd8": "e879f9", "142437": "2a0a2e",
};

// theme: a full theme object built from base.json. viewsFile: the Fuchsia Mint views.css.
export function fuchsiaMint(theme, viewsFile) {
  const a = theme.css.indexOf(FOOTER_START), b = theme.css.indexOf(FOOTER_END);
  if (a < 0 || b < 0) throw new Error("fuchsia: footer block not found in chrome.css");
  const swapped = { ...theme, name: "Nov Pax · Fuchsia Mint", css: theme.css.slice(0, a) + FOOTER + theme.css.slice(b) };
  const out = JSON.parse(JSON.stringify(swapped).replace(/#([0-9a-fA-F]{6})(?=[0-9a-fA-F]{2}\b|\b)/g, (m, h) => (RECOLOR[h.toLowerCase()] ? `#${RECOLOR[h.toLowerCase()]}` : m)));
  out.css = out.css
    .replace("[data-slot=sidebar-footer] svg,[data-slot=sidebar-group]:has(input[type=search]) svg,[data-sidebar-control] svg{color:#fad4fb!important}", "[data-slot=sidebar-footer] svg,[data-slot=sidebar-group]:has(input[type=search]) svg,[data-sidebar-control] svg{color:#6ee7b7!important}")
    .replace("[data-slot=sidebar-footer] button[aria-label^=Update]{background:#5b0f5299!important}", "[data-slot=sidebar-footer] button[aria-label^=Update]{background:#a568332e!important}");
  // Keep descendant combinators when a selector wraps onto the next line.
  out.css += readFileSync(viewsFile, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, " ");
  Object.assign(out.colors, { sidebarRowSelected: "#67215f", sidebarRowActive: "#67215f", sidebarRowHover: "#f5e2ff19" ,
    // The terminal only takes color roles; match it to the fuchsia/mint glass.
    terminalBackground: "#160b1f", terminalForeground: "#f6ecff", terminalCursor: "#6ee7b7", terminalSelection: "#e879f955",
    terminalScrollbar: "#e879f940", terminalScrollbarHover: "#e879f980" });
  return out;
}
