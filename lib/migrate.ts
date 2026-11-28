// Creates or updates Better Auth's tables (user, session, account, verification) on start.
import { getMigrations } from "better-auth/db/migration";
import { auth } from "./auth";

export async function migrate() {
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);
  if (toBeCreated.length || toBeAdded.length) {
    await runMigrations();
    console.log(`[auth] database ready: created ${toBeCreated.map((t) => t.table).join(", ") || "nothing"}`);
  }
}
