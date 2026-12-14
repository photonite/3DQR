// Takes test runs from the scan test, in development only.

import { appendRun, checkRun, MAX_BODY } from "../../../lib/test-runs";

export const dynamic = "force-dynamic";

const enabled = () => process.env.NODE_ENV === "development";
const missing = () => new Response(null, { status: 404 });

/** Tells the page whether runs are taken. */
export function GET() {
  return enabled() ? Response.json({ logging: true }) : missing();
}

export async function POST(request: Request) {
  if (!enabled()) return missing();
  const text = await request.text();
  if (text.length > MAX_BODY) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const run = checkRun(body);
  if (!run) return new Response(null, { status: 400 });
  await appendRun(run);
  return new Response(null, { status: 204 });
}
