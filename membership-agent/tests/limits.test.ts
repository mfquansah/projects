import { describe, expect, it } from "vitest";
import { checkChatLimits, LIMITS } from "../src/lib/agent/limits";

const user = (text: string) => ({ role: "user", parts: [{ type: "text", text }] });
const assistant = { role: "assistant", parts: [{ type: "text", text: "ok" }] };

describe("chat endpoint limits", () => {
  it("accepts a normal conversation", () => {
    expect(checkChatLimits([user("hi"), assistant, user("and my credits?")])).toEqual({ ok: true });
  });
  it("rejects an empty or malformed request", () => {
    expect(checkChatLimits([])).toMatchObject({ ok: false, status: 400 });
    expect(checkChatLimits("nope")).toMatchObject({ ok: false, status: 400 });
  });
  it("stops a conversation after the question limit, with a plain message", () => {
    const many = Array.from({ length: LIMITS.maxUserMessages + 1 }, () => user("q"));
    const r = checkChatLimits(many);
    expect(r).toMatchObject({ ok: false, status: 429 });
    expect(checkChatLimits(many.slice(1))).toEqual({ ok: true });
  });
  it("rejects a message over the length limit but not one at the limit", () => {
    expect(checkChatLimits([user("x".repeat(LIMITS.maxUserChars))])).toEqual({ ok: true });
    expect(checkChatLimits([user("x".repeat(LIMITS.maxUserChars + 1))])).toMatchObject({ ok: false, status: 400 });
  });
  it("does not count the assistant's long replies against the member", () => {
    const long = { role: "assistant", parts: [{ type: "text", text: "y".repeat(5000) }] };
    expect(checkChatLimits([user("hi"), long, user("more")])).toEqual({ ok: true });
  });
});
