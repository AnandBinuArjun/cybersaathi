import {address} from "./inspect.mjs";

// Return only the hostname and flags to the extension popup.
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if (sender.url !== chrome.runtime.getURL("popup.html") || message !== "inspect") return false;
  chrome.tabs.query({active:true,currentWindow:true}).then(
    ([tab])=>respond(address(tab?.url)),()=>respond(null)
  );
  return true;
});
