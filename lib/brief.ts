import type { Incoming } from "./analysis";
export type { Incoming } from "./analysis";
export { AI, parseAI } from "./analysis";

export type Snapshot = Incoming & { reviewed?: boolean; choice?: "A"|"B"; done?: boolean };
export type Item = Snapshot & { id: string; history: Snapshot[]; reopened?: boolean };
function snapshot({ id, history, reopened, ...fields }: Item): Snapshot {
  return fields;
}

/** 1-based number of the message containing the exact quote, or 0. */
export const sourceOf = (quote: string, messages: string[]) =>
  quote.trim() ? messages.findIndex(m => m.includes(quote)) + 1 : 0;
/** Confirmed and excluded need exact client evidence. */
export const effective = (i: Item, messages: string[]) =>
  (i.status === "confirmed" || i.status === "excluded") && !sourceOf(i.quote, messages) ? "unclear" : i.status;

const key = (s: string) => s.trim().toLowerCase();
export function merge(items: Item[], incoming: Incoming[], message: string): Item[] {
  const out = [...items];
  for (const n of incoming) {
    const at = out.findIndex(i => key(i.topic) === key(n.topic));
    const proven = n.status !== "missing" && !!n.quote.trim() && message.includes(n.quote);
    const quote = proven ? n.quote : "";
    if (at < 0) { out.push({ ...n, quote, id: crypto.randomUUID(), history: [] }); continue; }
    const old = out[at];
    // A later message changes a decision only with evidence from that message.
    if (!proven || (old.value === n.value && old.status === n.status)) continue;
    const settled = old.status === "confirmed" || old.status === "excluded";
    out[at] = { ...old, ...n, quote, builds: n.status === "unclear" ? n.builds : null, choice: undefined, done: false, reviewed: false,
      reopened: settled, history: [...old.history, snapshot(old)] };
  }
  return out;
}
export function revert(i: Item): Item {
  const prev = i.history.at(-1);
  return prev ? { id: i.id, ...prev, reopened: false, history: [...i.history, snapshot(i)] } : i;
}
export const questions = (items: Item[], messages: string[]) => items
  .filter(i => i.question && (i.reopened || ["unclear","missing"].includes(effective(i, messages))))
  .sort((a, b) => a.priority - b.priority);

export function briefText(overview: string, items: Item[], messages: string[], openQuestions?:string[]) {
  const list = (title: string, rows: string[]) => `\n## ${title}\n${rows.length ? rows.map(r => "- " + r).join("\n") : "- None recorded"}\n`;
  const by = (s: string) => items.filter(i => effective(i, messages) === s).map(i =>
    `${i.topic}: ${i.value.trim() || "Not provided yet."}${sourceOf(i.quote, messages) ? ` (message ${sourceOf(i.quote, messages)}: "${i.quote}")` : ""}${i.reopened ? " [REOPENED: needs review]" : ""}`);
  return "# Project brief\n" + list("Project overview", overview ? [overview] : []) +
    list("Confirmed requirements", by("confirmed")) + list("Unclear requirements", by("unclear")) +
    list("Missing decisions", by("missing")) + list("Exclusions", by("excluded")) +
    list("Deliverables checklist", items.filter(i => i.deliverable && effective(i, messages) !== "excluded").map(i => `[${i.done ? "x" : " "}] ${i.deliverable}`)) +
    list("Clarification questions", openQuestions ?? questions(items, messages).map(i => i.question)) +
    list("Acceptance criteria", items.filter(i => i.criteria && effective(i, messages) === "confirmed").map(i => i.criteria));
}
