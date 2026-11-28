// Nov Pax · Fuchsia Mint is built by the sky clock now, so the live scene and this look stay one theme.
// The transform that lived here (footer grid, fuchsia/mint recolor, selection, color roles) moved to
// ../../nov-pax-sky/fuchsia.mjs; views.css in this folder is still read on every tick.
// Running this file just runs one tick: edit views.css, then `node build.js` to see it right away.
const { execFileSync } = require("child_process");
const path = require("path");
execFileSync(process.execPath, [path.join(__dirname, "..", "..", "nov-pax-sky", "tick.mjs")], { stdio: "inherit" });
