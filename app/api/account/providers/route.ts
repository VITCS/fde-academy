import { connection } from "next/server";
import { providers } from "@/lib/auth";

/** Which sign-in buttons to show. Read at request time, so it follows the server's env. */
export async function GET() {
  await connection();   // never prerender: the answer depends on the running server's env
  return Response.json(providers, { headers: { "cache-control": "no-store" } });
}
