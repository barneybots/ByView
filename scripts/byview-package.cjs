#!/usr/bin/env node
// Re-applies ByView's identity on top of a package.json taken from upstream
// (Streambert). The daily sync workflow uses it when merging upstream changes
// conflicts only in package.json: it takes upstream's file (new dependencies,
// scripts, build options) and puts ByView's name, version and build identity
// back. Usage: node scripts/byview-package.cjs <ours.json> <theirs.json> <out.json>
const fs = require("fs");

const [oursPath, theirsPath, outPath] = process.argv.slice(2);
if (!oursPath || !theirsPath || !outPath) {
  console.error("usage: byview-package.cjs <ours> <theirs> <out>");
  process.exit(2);
}

const ours = JSON.parse(fs.readFileSync(oursPath, "utf8"));
const pkg = JSON.parse(fs.readFileSync(theirsPath, "utf8"));

// Upstream dependencies ByView dropped on purpose (unused packages).
const DROPPED_DEPS = ["approve", "scripts"];

function get(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function set(obj, path, value) {
  const keys = path.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) {
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k];
  }
  o[keys.at(-1)] = value;
}

// Fields that always come from ByView.
for (const path of [
  "name",
  "version",
  "description",
  "author",
  "homepage",
  "allowScripts",
  "build.appId",
  "build.productName",
  "build.nsis.uninstallDisplayName",
  "build.nsis.installerSidebar",
  "build.electronLanguages",
  "build.linux.desktop.entry.Name",
  "build.linux.desktop.entry.Comment",
  "build.linux.desktop.entry.Icon",
  "build.linux.desktop.entry.StartupWMClass",
]) {
  const value = get(ours, path);
  if (value !== undefined) set(pkg, path, value);
}

for (const dep of DROPPED_DEPS) {
  if (pkg.dependencies) delete pkg.dependencies[dep];
}

// brand.json must ship inside the app (main process reads it).
const files = get(pkg, "build.files");
if (Array.isArray(files) && !files.includes("brand.json")) {
  const at = files.indexOf("package.json");
  files.splice(at >= 0 ? at + 1 : files.length, 0, "brand.json");
}

fs.writeFileSync(outPath, JSON.stringify(pkg, null, 2) + "\n");
console.log(`package.json rebuilt from upstream with ByView ${pkg.version}`);
