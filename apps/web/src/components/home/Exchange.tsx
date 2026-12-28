"use client";

import { useState } from "react";
import type en from "../../../messages/en.json";
import { openMessage, sealMessage } from "@/lib/crypto/exchange";
import { redactSensitiveContentLocal } from "@/lib/localEngine/redaction";
import { listTransfers, preview, request, upload, type CloudItem } from "@/lib/exchangeApi";
import { useVault } from "@/lib/vault/VaultProvider";
import type { SavedVaultEntry } from "@/lib/vault/vaultService";

type Copy = typeof en.safetyTools;
const field = "mt-2 block w-full rounded-xl border bg-transparent p-3";
const button = "rounded-xl border px-4 py-3 font-semibold disabled:opacity-50";

function Family({t}:{t:Copy}) {
  const vault = useVault();
  const [read, toggle] = useState(false);
  const [input, edit] = useState("");
  const [secret, key] = useState("");
  const [packet, setPacket] = useState("");
  const [visible, reveal] = useState(false);
  const [agreed, agree] = useState(false);
  const [result, show] = useState("");
  const [busy, wait] = useState(false);
  function clear() {
    key(""); edit(""); setPacket(""); show(""); agree(false); reveal(false);
  }
  async function run() {
    wait(true);
    try {
      if (read) {
        show(await openMessage(packet.trim(), secret.trim())); key("");
      } else {
        const sealed = await sealMessage(input);
        key(sealed.secret); setPacket(sealed.packet); edit(""); show("");
      }
    } catch { show(t.deny); } finally { wait(false); }
  }
  return <fieldset disabled={busy} className="space-y-4">
    <p>{t.guide}</p>
    <p>{t.offlineNotice}</p>
    <button className={button} onClick={()=>{clear(); toggle(!read);}}>{read?t.compose:t.receive}</button>
    {read ? <>
      <label className="block">{t.packet}<textarea spellCheck={false} autoComplete="off" className={field} maxLength={32000}
        value={packet} onChange={e=>{setPacket(e.target.value);show("");}} /></label>
      <label className="block">{t.key}<input className={field} type="password" autoComplete="off" value={secret}
        onChange={e=>{key(e.target.value);show("");}} /></label>
      <button className={button} onClick={run}>{t.open}</button>
    </> : packet ? <>
      <label className="block">{visible?t.key:t.packet}
        <textarea data-testid="family-output" aria-label={visible?t.key:t.packet} className={field} readOnly rows={4} onFocus={e=>e.target.select()} value={visible?secret:packet} /></label>
      <button className={button} onClick={()=>reveal(!visible)}>{visible?t.packet:t.reveal}</button>
    </> : <>
      {vault.status==="UNLOCKED" && vault.entries.length>0 && <select className={field} aria-label={t.shareSummary} value="" onChange={e=>{
        const record=vault.entries.find(x=>x.id===e.target.value);
        if(record){ edit(record.assessment.summary.slice(0,3000)); agree(false); }
      }}>
        <option value="">{t.shareSummary}</option>
        {vault.entries.map(x=><option value={x.id} key={x.id}>{x.saved_at} · {x.assessment.category}</option>)}
      </select>}
      <label className="block">{t.draft}<textarea className={field} maxLength={3000} rows={5} spellCheck={false}
        autoComplete="off" value={input} onChange={e=>{edit(e.target.value); agree(false);}} /></label>
      <button className={button} onClick={()=>{edit(redactSensitiveContentLocal(input).redacted); agree(false);}}>{t.mask}</button>
      <label className="block"><input type="checkbox" checked={agreed} onChange={e=>agree(e.target.checked)} /> {t.consent}</label>
      <button className={button} disabled={!agreed||!input.trim()} onClick={run}>{t.seal}</button>
    </>}
    <p role="status" className="whitespace-pre-wrap break-words">{result}</p>
    <button className={button} onClick={clear}>{t.resetMsg}</button>
  </fieldset>;
}

function Trial({t}:{t:Copy}) {
  const [answers,change] = useState<Record<number,string>>({});
  const json = JSON.stringify({survey:"cybersaathi-trial-v1",answers},null,2);
  return <div className="space-y-4">
    <p>{t.trialInfo}</p>
    {t.tasks.map((task,id)=><fieldset key={task}>
      <legend>{task}</legend>
      {(["yes","no","unsure"] as const).map(v=><label className="mr-4 inline-block py-2" key={v}>
        <input type="radio" name={"trial-"+id} checked={answers[id]===v} onChange={()=>change({...answers,[id]:v})}/> {t[v]}
      </label>)}
    </fieldset>)}
    <pre className="overflow-auto">{json}</pre>
    {Object.keys(answers).length>0 && <a className={button} download="cybersaathi-trial.json"
       href={"data:application/json;charset=utf-8,"+encodeURIComponent(json)}>{t.download}</a>}
  </div>;
}

function Transfers({t}:{t:Copy}) {
  const vault = useVault();
  const [items,setItems] = useState<CloudItem[]|null>(null);
  const [selected,select] = useState("");
  const [sent,setSent] = useState<{id:string;secret:string}|null>(null);
  const [secret,setKey] = useState("");
  const [record,setRecord] = useState<SavedVaultEntry|null>(null);
  const [note,msg] = useState("");
  const [busy,wait] = useState(false);
  async function run(action:()=>Promise<void>) {
    wait(true); msg(""); setRecord(null);
    try { await action(); } catch { msg(t.syncErr); } finally { wait(false); }
  }
  const entry = vault.entries.find(x=>x.id===selected);
  return <fieldset className="space-y-4" disabled={busy}>
    <p>{t.cloudHelp}</p>
    <select aria-label={t.send} className={field} value={selected} onChange={e=>select(e.target.value)}>
      <option value="">—</option>
      {vault.entries.map(x=><option value={x.id} key={x.id}>{x.saved_at} · {x.assessment.category}</option>)}
    </select>
    {entry && <p className="break-words">{entry.assessment.summary} · {entry.notes}</p>}
    {sent ? <div>
      <label>{t.key} · {sent.id.slice(0,8)}
        <input readOnly className={field} value={sent.secret} onFocus={e=>e.target.select()} /></label>
      <button className={button} onClick={()=>setSent(null)}>{t.clear}</button>
    </div> : <button disabled={!entry} className={button} onClick={()=>entry && run(async()=>setSent(await upload(entry)))}>{t.send}</button>}
    <div><button className={button} onClick={()=>run(async()=>setItems(await listTransfers()))}>{t.pull}</button></div>
    {items && (items.length ? <>
      <label>{t.key}<input type="password" autoComplete="off" className={field} value={secret}
        onChange={e=>{setKey(e.target.value);setRecord(null);}} /></label>
      {items.map(item=><div key={item.id} className="flex flex-wrap items-center gap-3">
        <span>{item.created_at.slice(0,10)} · {item.client_object_id.slice(0,8)}</span>
        <button className={button} onClick={()=>run(async()=>{setRecord(await preview(item,secret.trim()));setKey("");})}>{t.open}</button>
        <button className={button} onClick={()=>{if(window.confirm(t.deleteCloud+"?")) void run(async()=>{
          if (!/^[a-f0-9-]{36}$/.test(item.id)) throw new Error();
          await request("/vault/objects/"+item.id,"DELETE"); setItems(items.filter(x=>x!==item));
        });}}>{t.deleteCloud}</button>
      </div>)}
    </> : <p>{t.empty}</p>)}
    {record && <>
      <p className="break-words">{record.assessment.summary} · {record.notes}</p>
      <button className={button} onClick={()=>run(async()=>{
        await vault.saveAssessment({...record.assessment,assessment_id:crypto.randomUUID()},record.notes,record.resolved);
        msg(t.saved);
      })}>{t.saveCopy}</button>
    </>}
    <p role="status">{busy?t.checking:note}</p>
  </fieldset>;
}

const topics = ["banking","jobs","impersonation","investments","delivery"];
function Community({t}:{t:Copy}) {
  const [category,set] = useState(topics[0]);
  const [consent,allow] = useState(false);
  const [status,msg] = useState("");
  const [rows,show] = useState<{category:string;count:number}[]>([]);
  async function load(report:boolean) {
    msg(t.checking);
    try {
      if (report) {
        await request("/community","POST",{category}); allow(false); msg(t.received);
      } else {
        const data = await request<{items:typeof rows}>("/community","GET",undefined,false);
        show(data.items); msg(data.items.length?"":t.noData);
      }
    } catch { msg(t.syncErr); }
  }
  return <div className="space-y-4">
    <p>{t.communityHelp} {t.privacy}</p>
    <select aria-label={t.signals} className={field} value={category} onChange={e=>{set(e.target.value);allow(false);}}>
      {topics.map((topic,i)=><option value={topic} key={topic}>{t.topics[i]}</option>)}
    </select>
    <label className="block"><input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)}/> {t.agreeCloud}</label>
    <button disabled={!consent} className={button} onClick={()=>load(true)}>{t.report}</button>{" "}
    <button className={button} onClick={()=>load(false)}>{t.refresh}</button>
    <p role="status">{status}</p>
    {rows.map(row=><p key={row.category}>{t.topics[topics.indexOf(row.category)]} · {row.count}</p>)}
  </div>;
}

export function Exchange({section,t}:{section:string;t:Copy}) {
  const vault = useVault();
  const [index,set] = useState(0);
  const [input,edit] = useState("");
  const lang = t.languages[index];
  const hits = lang.terms.filter(term=>input.includes(term));
  if (section==="trial") return <Trial t={t}/>;
  if (section==="trusted") return <Family t={t}/>;
  if (section==="sync") return vault.status==="UNLOCKED"?<Transfers t={t}/>:<p>{t.cloudHelp}</p>;
  if (section==="signals") return <Community t={t}/>;
  return <div lang={lang.code} className="space-y-4">
    <div className="flex flex-wrap gap-2">{t.languages.map((l,i)=>
      <button key={l.code} lang={l.code} aria-pressed={index===i} className={button} onClick={()=>{edit("");set(i);}}>{l.name}</button>)}</div>
    <label className="block">{lang.hint}<textarea className={field} rows={4} spellCheck={false} autoComplete="off"
      value={input} maxLength={10000} onChange={e=>edit(e.target.value)} /></label>
    {input.trim() && <p role="status">{hits.length?lang.match:lang.none} {hits.join(" · ")}</p>}
    <strong>{lang.advice}</strong>
  </div>;
}
