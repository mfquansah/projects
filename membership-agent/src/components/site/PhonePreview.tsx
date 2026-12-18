"use client";

import Link from "next/link";
import { useState } from "react";
import { rememberMember, useRememberedMember } from "./member";

const MEMBERS = [
  { slug: "michael", name: "Michael" },
  { slug: "jamie", name: "Jamie" },
  { slug: "adjoa", name: "Adjoa" },
] as const;

// The phone shows the real app at 390px wide, scaled down, so it is the working product and not a screenshot.
const W = 262;
const INNER = 390;
const SCALE = (W - 16) / INNER;

export function PhonePreview() {
  const m = useRememberedMember() as (typeof MEMBERS)[number]["slug"];
  const h = 520;
  return (
    <div className="flex flex-col items-center gap-3.5">
      <div className="rounded-[34px] bg-[#0b1220] p-2 shadow-[0_24px_50px_rgba(14,23,38,0.25)]" style={{ width: W }}>
        <div className="relative overflow-hidden rounded-[27px] bg-white" style={{ height: h }}>
          <iframe
            key={m}
            title={`Meridian app preview, demo member ${m}`}
            src={`/app?m=${m}`}
            loading="lazy"
            className="absolute left-0 top-0 border-0"
            style={{ width: INNER, height: h / SCALE, transform: `scale(${SCALE})`, transformOrigin: "top left" }}
          />
        </div>
      </div>
      <div role="group" aria-label="Demo as" className="flex items-center gap-1.5 text-[11px] text-muted">
        <span>Demo as</span>
        {MEMBERS.map((x) => (
          <button key={x.slug} type="button" onClick={() => rememberMember(x.slug)} aria-pressed={m === x.slug}
            className={`rounded-md border px-2.5 py-1 font-medium ${m === x.slug ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>
            {x.name}
          </button>
        ))}
      </div>
      <Link href={{ pathname: "/app", query: { m } }} className="site-link text-[13px]">Open the full app</Link>
    </div>
  );
}
