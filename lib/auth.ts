// Sign-in with Google and GitHub (Better Auth). Only the providers whose keys are set
// are enabled, so the site runs fine with none, one or both.
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import { db } from "./db";

const env = process.env;

export const providers = {
  google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  // A "test user" button for local development only. Never in a production build.
  dev: env.AUTH_DEV_LOGIN === "1" && env.NODE_ENV !== "production",
};

export const auth = betterAuth({
  appName: "FDE Academy",
  baseURL: env.BETTER_AUTH_URL,          // the public origin, e.g. https://academy.example.com
  secret: env.BETTER_AUTH_SECRET,        // `openssl rand -base64 32`; required in production
  database: db,
  socialProviders: {
    ...(providers.google ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" as const } } : {}),
    ...(providers.github ? { github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! } } : {}),
  },
  account: {
    // One person, one account: signing in with GitHub and Google using the same verified email links them.
    accountLinking: { enabled: true, trustedProviders: ["google", "github"] },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,        // 30 days
    updateAge: 60 * 60 * 24,             // refresh at most once a day
    cookieCache: { enabled: true, maxAge: 5 * 60 },   // most session reads skip the database
  },
  user: {
    deleteUser: {
      enabled: true,
      afterDelete: async (user) => { db.prepare("DELETE FROM progress WHERE user_id = ?").run(user.id); },
    },
  },
  plugins: [...(providers.dev ? [anonymous()] : []), nextCookies()],
});
