import {address, review} from "./inspect.mjs";
import {messages} from "./messages.js";
const el = id=>document.getElementById(id);
let t;
function clear() {
  el("message").value = "";
  el("site").textContent = "";
  el("result").textContent = "";
}
function translate() {
  clear();
  document.documentElement.lang = el("language").value;
  t = messages[el("language").value];
  for (const [id,label] of Object.entries({inspect:t.tab,scope:t.scope,label:t.hint,check:t.check,clear:t.resetMsg}))
    el(id).textContent = label;
}
el("language").onchange = translate;
el("clear").onclick = clear;
el("message").oninput = ()=>{el("result").textContent="";};
el("check").onclick = ()=>{
  const hits=review(el("message").value,t.rules);
  el("result").textContent=hits.length ? hits.join(" · ")+"\n"+t.caution : t.none;
};
el("inspect").onclick = async ()=>{
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const page = address(tab?.url);
    el("site").textContent = page ? page.host+"\n"+(page.flags.map(i=>t.urlWarnings[i]).join("\n")||t.urlClear) : t.webOnly;
  } catch { el("site").textContent=t.webOnly; }
};
translate();
