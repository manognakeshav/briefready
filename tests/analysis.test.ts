import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseAI } from "../lib/analysis";
import { briefText, effective, merge, questions, revert } from "../lib/brief";
import { POST } from "../app/api/analyze/route";

const request = "I need a bakery website quickly. Just two pages, Home and Menu. No online payments.";
const reply = "Use WhatsApp for orders. Launch by 15 January 2027. I'll send all site content.";
const pages = { topic: "Page Scope", value: "Home and Menu", status: "confirmed", quote: "Just two pages, Home and Menu.", priority: 1 };
const timeline = { topic: "Project Timeline", value: "Urgent", status: "unclear", quote: "quickly", priority: 2, question: "When?" };
const exclusion = { topic: "Online Payments", value: "No online payments", status: "excluded", quote: "No online payments." };
const format = (...items: unknown[]) => JSON.stringify({ overview: "Bakery", items });
const good = format(pages, timeline, exclusion);

describe("Model reply validation", () => {
  it("normalises harmless variations before checking the complete response", () => {
    const data = format(
      { ...pages, status: " Confirmed ", priority: "1", question: null, deliverable: null,
        criteria: ["Two pages.", "Show the menu."], builds: {} },
      { topic: "Content", value: null, quote: null, priority: null, status: "missing", question: "Who supplies assets?" },
    );
    const result = parseAI("```json\n" + data + "\n```");
    expect(result.items[0]).toMatchObject({ ...pages, criteria: "Two pages. Show the menu.", question: "", deliverable: "", builds: null });
    expect(result.items[1]).toMatchObject({ value: "Not provided yet.", quote: "", priority: 2 });
    expect(briefText(result.overview, merge([], result.items, request), [request])).toContain("Content: Not provided yet.");
  });
  it("preserves valid previews and discards a malformed optional pair", () => {
    const builds = { a: { screens: ["Static menu"], action: "View" }, b: { screens: ["Pickup form"], action: "Send" } };
    expect(parseAI(format({ ...timeline, builds })).items[0].builds).toEqual(builds);
    expect(parseAI(format({ ...timeline, builds: { a: {} } })).items[0].builds).toBeNull();
  });
  it.each([
    { status: "approved" }, { topic: "  " }, { value: null }, { priority: 9 },
    { quote: ["Home", "and Menu"] }, { question: { text: "?" } },
  ])("rejects invalid decision data %j without silently removing items", bad => {
    expect(() => parseAI(format(timeline, { ...pages, ...bad }))).toThrow(/expected format/);
  });
  it("never treats a suggestion, fake quote or whitespace as evidence", () => {
    const incoming = parseAI(format(
      { ...pages, quote: "Home or Menu" }, { ...exclusion, quote: " " },
      { ...timeline, status: "missing" },
    )).items;
    const items = merge([], incoming, request);
    expect(items.map(i => effective(i, [request]))).toEqual(["unclear", "unclear", "missing"]);
    expect(items.every(i => !i.quote)).toBe(true);
    expect(merge(items, [{ ...incoming[0], value: "Three", quote: " " }], reply)).toEqual(items);
  });
  it("retires the old static and pickup previews when the client confirms WhatsApp", () => {
    const topic = "Menu Functionality";
    const builds = { a: { screens: ["Static menu"], action: "View" }, b: { screens: ["Pickup form"], action: "Send" } };
    const first = merge([], parseAI(format({ topic, value: "Menu type", quote: "Menu", status: "unclear", builds })).items, request);
    const second = parseAI(format({ topic, value: "WhatsApp", status: "confirmed", quote: "Use WhatsApp for orders.", criteria: "Opens WhatsApp" }));
    const [updated] = merge(first, second.items, reply);
    expect(updated.builds).toBeNull();
    expect(updated.history[0].builds).toEqual(builds);
    const changed = merge([updated], parseAI(format({ topic, value: "Email", status: "confirmed", quote: "Email", criteria: "Opens email" })).items, "Email");
    expect(revert(changed[0])).toMatchObject({ value: "WhatsApp", criteria: "Opens WhatsApp" });
  });
  it("merges the bakery reply with new dated evidence, keeping scope and exclusions", () => {
    const first = merge([], parseAI(good).items, request);
    const second = parseAI(format(
      { ...timeline, status: "confirmed", value: "15 January 2027", quote: "Launch by 15 January 2027.", question: null },
      { topic: "Orders", status: "confirmed", value: "WhatsApp", quote: "Use WhatsApp for orders." },
      { topic: "Content", status: "confirmed", value: "Provided by client", quote: "I'll send all site content." },
    ));
    const result = merge(first, second.items, reply);
    expect(result).toHaveLength(5);
    expect(result[0]).toBe(first[0]);
    expect(result[2]).toBe(first[2]);
    expect(questions(result, [request, reply])).toHaveLength(0);
    const draft = briefText(second.overview, result, [request, reply]);
    expect(draft).toContain('message 2: "Launch by 15 January 2027."');
    expect(draft).toContain('message 1: "No online payments."');
  });
});

describe("POST /api/analyze with a simulated Gemini service", () => {
  const service = vi.fn<typeof fetch>();
  const respond = (text: string, finishReason = "STOP") => Response.json({
    candidates: [{ finishReason, content: { parts: [
      { thought: true, text: "ignore private thinking" }, { text: text.slice(0, 8) }, { text: text.slice(8) },
    ] } }],
  });
  const post = (message = request, existing: unknown[] = []) => POST(new Request("http://localhost/api/analyze", {
    method: "POST", body: JSON.stringify({ message, existing }),
  }));
  beforeEach(() => {
    service.mockReset();
    vi.stubEnv("GEMINI_API_KEY", "test-only");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.6-flash");
    vi.stubGlobal("fetch", service);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("sends JSON Schema and concatenates only answer text from the model", async () => {
    service.mockResolvedValueOnce(respond(good));
    const response = await post(reply, [pages]);
    expect(response.status).toBe(200);
    expect((await response.json()).items).toHaveLength(3);
    expect(service).toHaveBeenCalledOnce();
    const [url, init] = service.mock.calls[0];
    expect(url).toMatch(/gemini-3\.6-flash:generateContent$/);
    const body = JSON.parse(String(init?.body));
    const schema = body.generationConfig.responseJsonSchema;
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(schema.required).toEqual(["overview", "items"]);
    expect(schema.properties.items.items.properties.status.enum).toEqual(["confirmed", "unclear", "missing", "excluded"]);
    expect(schema.properties.items.items.properties.priority).toMatchObject({type: "integer", minimum: 1, maximum: 3});
    expect(schema.$schema).toBeUndefined();
    expect(JSON.parse(body.contents[0].parts[0].text)).toEqual({
      existing: [{topic: pages.topic, status: pages.status, value: pages.value}], message: reply,
    });
    expect(String(init?.body)).not.toContain("test-only");
  });
  it("repairs a bad response with just one new generation, without echoing bad output", async () => {
    service.mockResolvedValueOnce(respond("private bad output")).mockResolvedValueOnce(respond(good));
    expect((await post()).status).toBe(200);
    expect(service).toHaveBeenCalledTimes(2);
    expect(String(service.mock.calls[1][1]?.body)).not.toContain("private bad output");
  });
  it("reports only a field name after a repeated schema failure", async () => {
    service.mockImplementation(async () => respond(format({ ...pages, status: "private-stuff" })));
    const result = await post();
    expect(result.status).toBe(502);
    expect(service).toHaveBeenCalledTimes(2);
    const error = (await result.json()).error;
    expect(error).toContain("items.0.status");
    expect(error).not.toMatch(/private-stuff|test-only|bakery/);
  });
  it("does not treat a blank first result as a successful analysis", async () => {
    service.mockImplementation(async () => respond(format()));
    expect((await post()).status).toBe(502);
    expect(service).toHaveBeenCalledTimes(2);
  });
  it("recovers once from a temporary 503", async () => {
    service.mockResolvedValueOnce(new Response(null, {status: 503})).mockResolvedValueOnce(respond(good));
    expect((await post()).status).toBe(200);
    expect(service).toHaveBeenCalledTimes(2);
  });
  it("preserves a persistent service error without exposing provider messages", async () => {
    service.mockImplementation(async () => new Response("private upstream details", { status: 503 }));
    const r = await post();
    expect(r.status).toBe(503);
    expect((await r.json()).error).not.toContain("private");
    expect(service).toHaveBeenCalledTimes(2);
  });
  it.each([400, 401, 403, 404, 429])("does not retry HTTP %i or return provider text", async status => {
    service.mockResolvedValueOnce(new Response("private details", {status}));
    const r = await post();
    expect(r.ok).toBe(false);
    expect(service).toHaveBeenCalledOnce();
    const error = (await r.json()).error;
    expect(error).toContain(String(status));
    expect(error).not.toContain("private details");
  });
  it.each(["SAFETY", "MAX_TOKENS"])("does not accept partial text or retry %s", async reason => {
    service.mockResolvedValueOnce(respond(good, reason));
    expect((await post()).status).toBe(422);
    expect(service).toHaveBeenCalledOnce();
  });
  it("honours blocked requests with no candidates", async () => {
    service.mockResolvedValueOnce(Response.json({ promptFeedback: {blockReason: "SAFETY"} }));
    expect((await post()).status).toBe(422);
    expect(service).toHaveBeenCalledOnce();
  });
  it("refuses invalid requests and missing credentials before any external call", async () => {
    expect((await post("a".repeat(8001))).status).toBe(400);
    expect((await post(reply, [null])).status).toBe(400);
    vi.stubEnv("GEMINI_API_KEY", " ");
    expect((await post()).status).toBe(503);
    expect(service).not.toHaveBeenCalled();
  });
});
