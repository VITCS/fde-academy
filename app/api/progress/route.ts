// The signed-in reader's progress. Merging rules: walkthrough steps keep the highest value
// ever seen; sections take the latest explicit mark/unmark.
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { validEntry } from "@/lib/progress-keys";

const MAX_ENTRIES = 1000;

async function userId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function GET() {
  const uid = await userId();
  if (!uid) return Response.json({ error: "not signed in" }, { status: 401 });
  const rows = db.prepare("SELECT key, value FROM progress WHERE user_id = ?").all(uid) as { key: string; value: string }[];
  return Response.json({ entries: Object.fromEntries(rows.map((r) => [r.key, r.value])) }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  // Same-origin only: a page on another site can't write someone's progress with their cookie.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== process.env.BETTER_AUTH_URL) {
    return Response.json({ error: "cross-origin request" }, { status: 403 });
  }
  const uid = await userId();
  if (!uid) return Response.json({ error: "not signed in" }, { status: 401 });

  const body = await request.json().catch(() => null) as { entries?: Record<string, unknown> } | null;
  const entries = Object.entries(body?.entries ?? {}).filter(([k, v]) => typeof v === "string" && validEntry(k, v)) as [string, string][];
  if (entries.length > MAX_ENTRIES) return Response.json({ error: "too many entries" }, { status: 413 });

  const count = (db.prepare("SELECT COUNT(*) AS n FROM progress WHERE user_id = ?").get(uid) as { n: number }).n;
  if (count + entries.length > MAX_ENTRIES * 2) return Response.json({ error: "progress limit reached" }, { status: 413 });

  const now = Date.now();
  const flow = db.prepare(`INSERT INTO progress (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, key) DO UPDATE SET value = MAX(CAST(value AS INTEGER), CAST(excluded.value AS INTEGER)), updated_at = excluded.updated_at`);
  const section = db.prepare(`INSERT INTO progress (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`);
  db.exec("BEGIN");
  try {
    for (const [k, v] of entries) (k.startsWith("flow:") ? flow : section).run(uid, k, v, now);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return Response.json({ saved: entries.length, ignored: Object.keys(body?.entries ?? {}).length - entries.length });
}
