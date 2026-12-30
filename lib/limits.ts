// One shared, in-memory burst limit per running server process.
// A multi-instance public launch also needs a provider-side quota or a shared limiter.
const bucket = { since: 0, calls: 0 };
export function allowRequest(now = Date.now()) {
  if (now - bucket.since >= 60_000) { bucket.since = now; bucket.calls = 0; }
  if (bucket.calls >= 30) return false;
  bucket.calls++;
  return true;
}
