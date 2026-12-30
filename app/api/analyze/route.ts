import { allowRequest } from "../../../lib/limits";
export const maxDuration = 60;
import { AnalysisError, analyseWithGemini, RequestBody } from "../../../lib/gemini";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    let host = "";
    try { host = new URL(origin).host; } catch {}
    if (!host || host !== (req.headers.get("host") || new URL(req.url).host)) return fail("Use the form from the BriefReady page.", 403);
  }
  if (Number(req.headers.get("content-length")) > 128000) return fail("Please shorten the request.", 413);
  const parsed = RequestBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return fail(parsed.error.issues[0].path[0] === "existing"
      ? "Check the existing requirement fields and try again."
      : "Paste a client message of 1 to 8,000 characters.", 400);
  }
  if (JSON.stringify(parsed.data.existing).length > 12000) {
    return fail("The list of decisions is too long for one analysis. Shorten the entries or continue manually.", 400);
  }

  if (process.env.NODE_ENV === "production" && !allowRequest()) return fail("Too many requests. Wait a minute or use Save without AI.", 429);
  try {
    return Response.json(await analyseWithGemini(parsed.data, req.signal));
  } catch (error) {
    if (error instanceof AnalysisError) return fail(error.message, error.status);
    return fail("Analysis failed. Your current decisions are unchanged. Try again or use Save without AI.", 500);
  }
}
