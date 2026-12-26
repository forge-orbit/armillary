import { cpSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const pkgRoot = resolve(import.meta.dirname, "..");
const distDir = resolve(pkgRoot, "dist");
const themeSrcDir = resolve(pkgRoot, "src/theme");
const themeDistDir = resolve(distDir, "theme");

rmSync(distDir, { recursive: true, force: true });
mkdirSync(themeDistDir, { recursive: true });

// Regenerate theme CSS/JS exclusively through the Astryx theme CLI.
const astryxBin = resolve(
  pkgRoot,
  "../../node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
execFileSync(process.execPath, [astryxBin, "theme", "build", "src/theme/armillaryTheme.ts"], {
  cwd: pkgRoot,
  stdio: "inherit",
});

// Compile public TypeScript entry point and declarations.
const tscBin = resolve(pkgRoot, "../../node_modules/.bin/tsc");
execFileSync(tscBin, ["-p", "tsconfig.build.json"], { cwd: pkgRoot, stdio: "inherit" });

// Copy generated Astryx theme artifacts and hand-authored CSS layers into dist/.
for (const file of [
  "armillary.js",
  "armillary.css",
  "armillary.d.ts",
  "armillary.css.d.ts",
  "armillary.variants.d.ts",
]) {
  cpSync(resolve(themeSrcDir, file), resolve(themeDistDir, file));
}

cpSync(resolve(pkgRoot, "src/base.css"), resolve(distDir, "base.css"));
cpSync(resolve(pkgRoot, "src/styles.css"), resolve(distDir, "styles.css"));
