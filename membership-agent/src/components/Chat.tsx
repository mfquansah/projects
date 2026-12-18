"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithApprovalResponses } from "ai";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "./Markdown";

const READ_LABEL: Record<string, string> = {
  get_transactions: "Checked your transactions",
  get_benefits: "Checked your benefits and remaining credits",
  find_opportunities: "Looked for opportunities in your account",
  check_eligibility: "Checked benefit eligibility",
};

const humanize = (id: string) => id.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function actionRows(tool: string, input: Record<string, unknown>): { title: string; rows: [string, string][] } {
  switch (tool) {
    case "activate_credit":
      return { title: `Activate ${humanize(String(input.benefitId ?? "credit")).toLowerCase()}`, rows: [["Cost to you", "None"], ["Can you undo it?", "Yes, any time"]] };
    case "set_reminder":
      return { title: "Set a reminder", rows: [["What", String(input.title ?? "")], ["When", String(input.date ?? "")]] };
    case "request_subscription_cancellation":
      return { title: `Request cancellation of ${String(input.merchant ?? "subscription")}`, rows: [["What happens", "A cancellation request is sent"], ["Can you undo it?", "Ask the merchant to reinstate"]] };
    default:
      return { title: humanize(tool), rows: [] };
  }
}

const STARTERS = ["What should I pay attention to today?", "Do I have any unused credits?", "Did any of my subscriptions get more expensive?"];

export function Chat({ member, initialQuestion, dock = false }: { member: string; initialQuestion?: string; dock?: boolean }) {
  const { messages, sendMessage, addToolApprovalResponse, status, error } = useChat({
    transport: new DefaultChatTransport({ api: `/api/chat?m=${member}` }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  // Send the question carried in from the Home screen once. A cancellable timer (rather than a "sent" flag)
  // stays correct when React strict mode mounts, unmounts and remounts the component in development.
  const send = useRef(sendMessage);
  send.current = sendMessage;
  useEffect(() => {
    if (!initialQuestion) return;
    const t = setTimeout(() => send.current({ text: initialQuestion }), 0);
    return () => clearTimeout(t);
  }, [initialQuestion]);

  // In the desktop dock the messages scroll and the input stays pinned at the bottom.
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (dock) end.current?.scrollIntoView({ block: "end" }); }, [dock, messages, status]);

  return (
    <div className={dock ? "flex min-h-0 flex-1 flex-col gap-3" : "mt-3 space-y-3"}>
      <div className={dock ? "min-h-0 flex-1 space-y-3 overflow-y-auto pb-1" : "space-y-3"}>
      {dock && messages.length === 0 && !initialQuestion && (
        <div className="space-y-3">
          <p className="rounded-3xl bg-white px-5 py-4 text-[15px] leading-relaxed">Ask me about your spending, benefits or trips. I&apos;ll show what I used to answer, and I always ask before I do anything.</p>
          <div className="flex flex-col items-start gap-2">
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => sendMessage({ text: s })} className="rounded-full border border-blue px-4 py-2 text-left text-sm font-medium text-blue hover:bg-blue-soft">{s}</button>
            ))}
          </div>
        </div>
      )}
      {messages.map((m) =>
        m.role === "user" ? (
          <div key={m.id} className="ml-10 rounded-3xl rounded-br-lg bg-navy px-5 py-3.5 text-[15px] leading-snug text-white">
            {m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
          </div>
        ) : (
          <div key={m.id} className="space-y-3">
            {m.parts.map((p, i) => {
              if (p.type === "text") {
                return p.text ? <div key={i} className="rounded-3xl bg-white px-5 py-4 text-[15px] leading-relaxed"><Markdown text={p.text} /></div> : null;
              }
              if (!isToolUIPart(p)) return null;
              const tool = getToolName(p);
              if (READ_LABEL[tool]) return <p key={p.toolCallId} className="px-2 text-sm text-muted">{READ_LABEL[tool]}</p>;

              const { title, rows } = actionRows(tool, (p.input ?? {}) as Record<string, unknown>);
              if (p.state === "approval-requested" && !p.approval.isAutomatic) {
                return (
                  <section key={p.toolCallId} className="rounded-3xl bg-white p-5">
                    <p className="text-xs font-bold text-blue">Needs your approval</p>
                    <h2 className="mt-1 text-xl font-semibold leading-snug">{title}</h2>
                    <dl className="mt-3 divide-y divide-line">
                      {rows.map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-2.5 text-[15px]"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
                      ))}
                    </dl>
                    <p className="mt-2 text-xs text-muted">Concept prototype: this action is simulated.</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <button onClick={() => addToolApprovalResponse({ id: p.approval.id, approved: false })} className="rounded-full border border-blue px-5 py-3 text-[15px] font-semibold text-blue">Not now</button>
                      <button onClick={() => addToolApprovalResponse({ id: p.approval.id, approved: true })} className="rounded-full bg-blue px-5 py-3 text-[15px] font-semibold text-white">Approve</button>
                    </div>
                  </section>
                );
              }
              if (p.state === "output-available") {
                const out = p.output as { summary?: string } | undefined;
                return <p key={p.toolCallId} className="rounded-2xl bg-white px-4 py-3 text-sm"><span className="font-semibold text-good">Done (simulated).</span> {out?.summary}</p>;
              }
              if (p.state === "output-denied") {
                const byPolicy = p.approval?.isAutomatic;
                return <p key={p.toolCallId} className="px-2 text-sm text-muted">{byPolicy ? `I can't do that: ${p.approval?.reason ?? "it isn't allowed."}` : "Not approved. Nothing was changed."}</p>;
              }
              if (p.state === "output-error") return <p key={p.toolCallId} className="px-2 text-sm text-bad">That didn&apos;t work: {p.errorText}</p>;
              return null;
            })}
          </div>
        ),
      )}

      {busy && <p className="px-2 text-sm text-muted" aria-live="polite">Working on it…</p>}
      {error && <div role="alert" className="rounded-2xl bg-white px-4 py-3 text-sm text-bad">{error.message.includes("{") ? (() => { try { return JSON.parse(error.message).error; } catch { return error.message; } })() : error.message}</div>}

      <div ref={end} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (input.trim() && !busy) { sendMessage({ text: input }); setInput(""); } }}
        className="flex shrink-0 items-center gap-2 rounded-full bg-white py-2 pl-5 pr-2 ring-1 ring-line"
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="Ask about your membership" maxLength={600} placeholder="Ask about your membership" className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted" />
        <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="grid size-10 place-items-center rounded-full bg-blue text-white disabled:opacity-40">↑</button>
      </form>
    </div>
  );
}
