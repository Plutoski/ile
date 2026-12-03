// Bundles src/setup.ts, with the agent's own household checks, into docs/setup.js for the setup page.
// Run `npm run build:setup` after changing src/setup.ts or src/household.ts; a test fails if you forget.
import { buildSync } from "esbuild";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

export function buildSetup() {
  const out = buildSync({
    absWorkingDir: root,
    entryPoints: ["src/setup.ts"],
    bundle: true,
    format: "iife",
    globalName: "IleSetup",
    minify: true,
    target: "es2020",
    legalComments: "none",
    write: false,
  });
  return `// Built from src/setup.ts by scripts/build-setup.mjs. Do not edit by hand.\n${out.outputFiles[0].text}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL("../docs/setup.js", import.meta.url), buildSetup());
  console.log("wrote docs/setup.js");
}
