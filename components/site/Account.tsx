"use client";

import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

type Providers = { google: boolean; github: boolean; dev: boolean };

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-2 3.2-4.8 3.2-8.2z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.6H2.1v2.9A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.8 14a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-3z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
  </svg>
);
const GitHubIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z" /></svg>
);

/** The header's sign-in button, or the reader's avatar and menu. */
export function AccountButton() {
  const { data, isPending } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [providers, setProviders] = useState<Providers | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    if (!providers) fetch("/api/account/providers").then((r) => r.json()).then(setProviders).catch(() => setProviders({ google: false, github: false, dev: false }));
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", close); };
  }, [open, providers]);

  const signIn = async (provider: "google" | "github") => {
    setBusy(provider);
    await authClient.signIn.social({ provider, callbackURL: window.location.pathname + window.location.hash });
  };
  const signInDev = async () => { setBusy("dev"); await authClient.signIn.anonymous(); setBusy(null); setOpen(false); };

  const user = data?.user;
  if (isPending) return <span className="icon-btn opacity-50" aria-hidden>·</span>;

  return (
    <div className="relative" ref={ref}>
      {user ? (
        <button type="button" className="icon-btn overflow-hidden p-0" onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-expanded={open}>
          {user.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={user.image} alt="" width={30} height={30} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            : <span className="font-mono text-[13px] font-bold">{(user.name || "?").slice(0, 1).toUpperCase()}</span>}
        </button>
      ) : (
        <button type="button" className="btn h-[34px] py-0 text-[13px]" onClick={() => setOpen((o) => !o)} aria-expanded={open}>Sign in</button>
      )}

      {open ? (
        <div className="account-pop" role="dialog" aria-label={user ? "Account" : "Sign in"}>
          {user ? (
            <>
              <div className="font-mono text-[14px] font-bold">{user.email?.endsWith(".invalid") ? "Test user (dev)" : user.name || "Signed in"}</div>
              {user.email && !user.email.endsWith(".invalid") ? <div className="truncate text-[12.5px] text-[var(--muted)]">{user.email}</div> : null}
              <p className="mt-3 flex items-center gap-1.5 text-[13px]"><span className="text-[var(--ok)]">●</span> Progress saved to your account</p>
              <div className="mt-3 grid gap-2">
                <button type="button" className="btn justify-center text-[13px]" onClick={async () => { await authClient.signOut(); setOpen(false); }}>Sign out</button>
                <button type="button" className="text-[12px] text-[var(--muted)] underline decoration-dotted hover:text-[var(--rust)]"
                  onClick={async () => {
                    if (!confirm("Delete your account and all saved progress on the server? This can't be undone. Progress in this browser stays.")) return;
                    await authClient.deleteUser(); setOpen(false);
                  }}>Delete account and saved progress</button>
              </div>
            </>
          ) : (
            <>
              <div className="font-mono text-[14px] font-bold">Save your progress</div>
              <p className="mt-1 text-[13px] leading-5 text-[var(--muted)]">Sign in to keep finished sections and walkthrough steps on every device. We only store your name, email, avatar and progress.</p>
              <div className="mt-3 grid gap-2">
                {providers === null ? <span className="text-[13px] text-[var(--muted)]">Loading…</span> : null}
                {providers?.google ? <button type="button" className="btn justify-center gap-2 text-[13px]" disabled={!!busy} onClick={() => signIn("google")}><GoogleIcon /> {busy === "google" ? "Opening Google…" : "Continue with Google"}</button> : null}
                {providers?.github ? <button type="button" className="btn justify-center gap-2 text-[13px]" disabled={!!busy} onClick={() => signIn("github")}><GitHubIcon /> {busy === "github" ? "Opening GitHub…" : "Continue with GitHub"}</button> : null}
                {providers?.dev ? <button type="button" className="btn justify-center text-[13px]" disabled={!!busy} onClick={signInDev}>Continue as test user (dev only)</button> : null}
                {providers && !providers.google && !providers.github && !providers.dev ? <span className="text-[12.5px] text-[var(--muted)]">Sign-in isn&apos;t configured on this server yet. Progress is saved in this browser.</span> : null}
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
