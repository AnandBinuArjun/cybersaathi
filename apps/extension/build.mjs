import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const messages = {};
for (const locale of ["en","ml"]) {
  const source = JSON.parse(readFileSync("../../packages/localisation/safety/"+locale+".json","utf8"));
  const fields = ["tab","scope","hint","check","resetMsg","caution","none","webOnly","rules","urlWarnings","urlClear"];
  messages[locale]=Object.fromEntries(fields.map(k=>[k,source[k]]));
}
mkdirSync("dist",{recursive:true});
for (const file of ["manifest.json","popup.css","popup.js","worker.js","popup.html","inspect.mjs"]) copyFileSync(file,"dist/"+file);
writeFileSync("dist/messages.js","export const messages="+JSON.stringify(messages)+";\n");
