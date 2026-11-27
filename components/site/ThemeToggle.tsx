"use client";

import { useSyncExternalStore, type MouseEvent } from "react";

/** Inline script for <head>: apply the saved (or OS) theme before the first paint, so there is no flash. */
export const themeScript = `(function(){try{var t=localStorage.getItem('fde:theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

// The theme lives on <html data-theme>; watch that attribute so the icon always matches.
function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

const DURATION = 600;

/**
 * Switch theme with an animation:
 *  - View Transitions API (Chrome, Edge, Safari 18+): the new theme grows out of the
 *    toggle button as a circle, light → dark and dark → light alike.
 *  - Older browsers: a short colour cross-fade on every element.
 *  - prefers-reduced-motion: instant, no animation.
 */
function switchTheme(next: "light" | "dark", origin: { x: number; y: number }) {
  const root = document.documentElement;
  const apply = () => {
    root.dataset.theme = next;
    try { localStorage.setItem("fde:theme", next); } catch { /* private mode: still switches for this visit */ }
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();

  if (!document.startViewTransition) {
    root.classList.add("theme-fading");
    apply();
    window.setTimeout(() => root.classList.remove("theme-fading"), DURATION);
    return;
  }

  // Radius that reaches the farthest corner of the window from the button.
  const radius = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y));
  const transition = document.startViewTransition(apply);
  transition.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${radius}px at ${origin.x}px ${origin.y}px)`] },
      { duration: DURATION, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  }).catch(() => { /* transition skipped (e.g. tab hidden): theme is already applied */ });
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme ?? "light", () => null);
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    switchTheme(theme === "dark" ? "light" : "dark", { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  return (
    <button type="button" onClick={toggle} className="icon-btn" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} title="Toggle theme">
      {/* key = theme: the icon remounts and plays its spin-in animation on every switch */}
      <span key={theme ?? "none"} className="theme-icon">
        {theme === "dark" ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>
        )}
      </span>
    </button>
  );
}
