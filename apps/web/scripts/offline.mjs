import { build } from "vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";

const output = "public/offline";
mkdirSync(output, { recursive: true });
const copy = {};
for (const lang of ["en", "ml"]) {
  const { offline, results } = JSON.parse(readFileSync("messages/" + lang + ".json", "utf8"));
  const shared = JSON.parse(readFileSync("../../packages/localisation/offline/" + lang + ".json", "utf8"));
  if (JSON.stringify(offline) !== JSON.stringify(shared)) throw Error("Offline translations out of sync");
  copy[lang] = { ...offline, results };
}
await build({
  configFile: false, publicDir: false, define: { OFFLINE_COPY: JSON.stringify(copy) },
  build: {
    outDir: output, emptyOutDir: false,
    lib: { entry: "offline/check.ts", name: "OfflineChecker", formats: ["iife"], fileName: () => "check.js" },
  }
});
const hash = createHash("sha256");
for (const file of ["index.html", "style.css", "check.js"]) {
  const content = readFileSync((file === "check.js" ? output : "offline") + "/" + file);
  if (file !== "check.js") writeFileSync(output + "/" + file, content);
  hash.update(content);
}
writeFileSync(output + "/version.js", 'self.shellVersion="' + hash.digest("hex") + '";\n');
