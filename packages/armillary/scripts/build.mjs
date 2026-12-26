import { rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const pkgRoot = resolve(import.meta.dirname, "..");
const distDir = resolve(pkgRoot, "dist");

rmSync(distDir, { recursive: true, force: true });

const tscBin = resolve(pkgRoot, "../../node_modules/.bin/tsc");
execFileSync(tscBin, ["-p", "tsconfig.build.json"], { cwd: pkgRoot, stdio: "inherit" });
