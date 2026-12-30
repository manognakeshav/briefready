import { z } from "zod/v4";

// One contract for both the Gemini request and validation of the returned JSON.
export const Status = z.enum(["confirmed", "unclear", "missing", "excluded"]);
const label = z.string().trim().min(1);
const Build = z.object({ screens: z.array(label).min(1), action: z.string() });
const Builds = z.object({ a: Build, b: Build });
const Requirement = z.object({
  topic: label,
  status: Status,
  value: label,
  quote: z.string(),
  priority: z.int().min(1).max(3),
  question: z.string(),
  deliverable: z.string(),
  criteria: z.string(),
  builds: Builds.nullish(),
});

export const AI = z.object({ overview: z.string(), items: z.array(Requirement) });
export type Analysis = z.infer<typeof AI>;
export type Incoming = Analysis["items"][number];

export class ReplyFormatError extends Error {
  constructor(field: string) {
    super(`The AI reply was not in the expected format (${field}). Your message is still here. Try Analyse again or use Save without AI.`);
    this.name = "ReplyFormatError";
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// Text lists are useful as a single editable field. Never join separate quotes
// or try to reconstruct a client's words from fragments.
function optionalText(value: unknown) {
  if (Array.isArray(value) && value.every(v => typeof v === "string")) {
    return value.map(v => v.trim()).filter(Boolean).join(" ");
  }
  return value ?? "";
}

function normaliseItem(item: unknown): unknown {
  if (!isObject(item)) return item;
  const status = typeof item.status === "string" ? item.status.trim().toLowerCase() : item.status;
  const priority = typeof item.priority === "string" && /^[123]$/.test(item.priority.trim())
    ? Number(item.priority) : item.priority ?? 2;
  const missingValue = item.value == null || (typeof item.value === "string" && !item.value.trim());
  // Previews are optional. A broken preview must not discard valid requirements.
  const builds = Builds.safeParse(item.builds);
  return {
    ...item, status, priority,
    value: status === "missing" && missingValue ? "Not provided yet." : item.value,
    quote: status === "missing" ? "" : item.quote ?? "",
    question: optionalText(item.question),
    criteria: optionalText(item.criteria),
    deliverable: optionalText(item.deliverable),
    builds: builds.success ? builds.data : null,
  };
}

export function parseAI(text: string): Analysis {
  const raw = text.trim();
  const fenced = raw.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  let value: unknown;
  try {
    value = JSON.parse(fenced?.[1] ?? raw);
  } catch {
    throw new ReplyFormatError("invalid JSON");
  }
  if (!isObject(value) || !Array.isArray(value.items)) throw new ReplyFormatError("items");
  const result = AI.safeParse({ overview: value.overview ?? "", items: value.items.map(normaliseItem) });
  if (!result.success) {
    // A known field path is enough to diagnose the error without exposing input or model text.
    throw new ReplyFormatError(result.error.issues[0].path.join(".") || "reply");
  }
  return result.data;
}
