"use client";

import { Exchange } from "./Exchange";
import { useState } from "react";
import { useMessages } from "next-intl";
import type en from "../../../messages/en.json";
import { findSignals, paymentDetails } from "./safetySignals";

const sections = ["pay", "chat", "learn", "radar", "trusted", "sync", "signals", "regional", "trial"] as const;
type Section = typeof sections[number];
const button = "rounded-xl border border-current px-4 py-3 text-sm font-semibold focus-visible:outline-offset-4";

export function SafetyTools() {
  const t = useMessages().safetyTools as unknown as typeof en.safetyTools;
  const [section, select] = useState<Section | null>(null);
  const [input, edit] = useState("");
  const [result, display] = useState<ReturnType<typeof findSignals> | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const [choice, choose] = useState<number | null>(null);
  const details = section === "pay" ? paymentDetails(input) : null;
  const lesson = t.lessons[index];
  function change(next: Section | null) {
    select(next);
    edit("");
    display(null);
    setAnswers([]);
    choose(null);
  }
  return (
    <section className="mx-auto max-w-3xl space-y-5 px-5 py-10">
      <h2 className="text-2xl font-bold">{t.title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {sections.map(key => (
          <button type="button" key={key} className={button + (section === key ? " bg-[#050D20] text-[#24EACB]" : "")}
            aria-pressed={section === key} onClick={() => change(key === section ? null : key)}>
            {t[key]}
          </button>
        ))}
      </div>
      {section && ["trusted","sync","signals","regional","trial"].includes(section) && <Exchange key={section} section={section} t={t} />}
      {section === "chat" && <>
        <label className="block">{t.hint}
          <textarea className="mt-3 block w-full rounded-xl border bg-transparent p-4" rows={5} maxLength={10000}
            autoComplete="off" spellCheck={false} value={input}
            onChange={event => { edit(event.target.value); display(null); }} />
        </label>
        <button className={button} disabled={!input.trim()} onClick={() => display(findSignals(input, t.rules))}>{t.check}</button>
        {result && <div role="status" className="space-y-3">
          <p>{result.length ? t.caution : t.none}</p>
          {result.map(({line, rule, excerpt}) => <div key={line + "-" + rule}>
            <strong>{line} · {t.rules[rule].label}</strong>
            <p className="break-words" dir="auto">{excerpt}</p>
          </div>)}
        </div>}
      </>}
      {section === "pay" && <>
        <label className="block">{t.upi}
          <textarea className="mt-2 block w-full rounded-xl border bg-transparent p-3" value={input}
            autoComplete="off" spellCheck={false} onChange={e => edit(e.target.value.slice(0,2049))} />
        </label>
        {input.trim() && <p role="status">{details ? t.unverified : t.malformed}</p>}
        {details && Object.entries(details).map(([key,value]) =>
          <p key={key} className="break-words">{t.fields[key as keyof typeof t.fields]} · <bdi>{value}</bdi></p>)}
        <p>{t.verify}</p>
        {t.payments.map(({question, advice}, i) => <div key={question}>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={answers.includes(i)}
              onChange={event => setAnswers(event.target.checked ? [...answers,i] : answers.filter(a => a !== i))} />
            {question}
          </label>
          {answers.includes(i) && <strong role="status">{advice}</strong>}
        </div>)}
      </>}
      {section === "learn" && <>
        <p>{index + 1}/{t.lessons.length} · {lesson.question}</p>
        <div className="flex flex-wrap gap-3">{lesson.options.map((option,i) =>
          <button className={button} key={option} aria-pressed={choice === i} onClick={() => choose(i)}>{option}</button>)}</div>
        {choice !== null && <>
          <p role="status">{choice === lesson.answer ? "✓" : "✗"} {lesson.options[choice]}<br />✓ {lesson.options[lesson.answer]} — {lesson.why}</p>
          <button className={button} onClick={() => { setIndex((index + 1) % t.lessons.length); choose(null); }}>{t.next}</button>
        </>}
      </>}
      {section === "radar" && <>
        <p>{t.review}</p>
        {t.sources.map(source => <p key={source.url}><a className="underline" href={source.url} rel="noreferrer" target="_blank">{source.name}</a> — {source.body}</p>)}
      </>}
      {section && <div><button className={button} onClick={() => change(null)}>{t.clear}</button></div>}
    </section>
  );
}
