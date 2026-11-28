// Runs once when a server starts: make sure the database tables exist.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrate } = await import("./lib/migrate");
    await migrate();
  }
}
