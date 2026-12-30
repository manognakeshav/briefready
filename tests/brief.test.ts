import { describe, it, expect } from "vitest";
import { merge, revert, effective, questions, briefText, parseAI, Incoming } from "../lib/brief";
import { POST } from "../app/api/analyze/route";
const item = (o: Partial<Incoming>): Incoming => ({ topic: "Orders", status: "confirmed", value: "Phone", quote: "Orders by phone", priority: 1, question: "", deliverable: "Order flow", criteria: "", ...o });
const first = "Orders by phone";
describe("brief workflow", () => {
  it("clear request stays confirmed", () => expect(effective(merge([], [item({})], first)[0], [first])).toBe("confirmed"));
  it("invented evidence is rejected", () => expect(effective(merge([], [item({ quote: "made up" })], first)[0], [first])).toBe("unclear"));
  it("vague and missing items raise prioritised questions", () => {
    const x = merge([], [item({ topic: "Date", status: "missing", quote: "", priority: 2, question: "When?" }), item({ status: "unclear", question: "How?" })], first);
    expect(questions(x, [first]).map(i => i.question)).toEqual(["How?", "When?"]);
  });
  it("contradiction reopens only the affected decision, then can be reverted", () => {
    const start = merge([], [item({}), item({ topic: "Pages", value: "Two" })], first);
    const next = merge(start, [item({ value: "WhatsApp", quote: "Use WhatsApp" })], "Use WhatsApp");
    expect(next[0].reopened).toBe(true); expect(next[0].history[0].value).toBe("Phone"); expect(next[1]).toBe(start[1]);
    expect(revert(next[0]).value).toBe("Phone");
  });
  it("reply without evidence changes nothing", () => { const s = merge([], [item({})], first); expect(merge(s, [item({ value: "Email", quote: "" })], "ok")).toEqual(s); });
  it("manual fallback produces a brief", () => {
    const x = merge([], [item({})], first);
    expect(briefText("Bakery", x, [first])).toContain('(message 1: "Orders by phone")');
  });
  it("invalid AI output is refused", () => expect(() => parseAI("not json")).toThrow(/expected format/));
  it("empty input is refused by the API", async () => expect((await POST(new Request("http://x", { method: "POST", body: "{}" }))).status).toBe(400));
});
