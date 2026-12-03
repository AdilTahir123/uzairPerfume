"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function go(id: string) {
  const el = document.getElementById(decodeURIComponent(id));
  if (!el) return false;
  if (window.__lenis) {
    // a section that has not faded in yet sits 28px lower than it will end up
    const shift = el.classList.contains("reveal") && !el.classList.contains("reveal-in") ? 28 : 0;
    window.__lenis.scrollTo(Math.max(0, el.getBoundingClientRect().top + window.scrollY - shift - 120), { duration: 1.2 });
    // Lazily rendered sections above the target settle to their real height while we glide, so keep re-aiming until it is steady.
    let n = 0;
    const settle = window.setInterval(() => {
      n++;
      const lenis = window.__lenis;
      if (!lenis) return;
      // where the section really is now, versus where we are heading
      const want = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120);
      if (Math.abs(want - lenis.targetScroll) > 4) lenis.scrollTo(want, { duration: 0.5 });
      if (n >= 16) window.clearInterval(settle);
    }, 140);
    window.addEventListener("wheel", () => window.clearInterval(settle), { once: true, passive: true });
  } else el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  return true;
}

// Links like /#story glide to the section instead of jumping, on the same page and from other pages.
export default function HashScroll() {
  const path = usePathname();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !u.hash || u.pathname !== location.pathname || u.search !== location.search) return;
      if (go(u.hash.slice(1))) {
        e.preventDefault();
        history.pushState(null, "", u.pathname + u.search + u.hash);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    if (!location.hash) return;
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    const id = location.hash.slice(1);
    const tm = window.setTimeout(() => go(id), 250);
    return () => window.clearTimeout(tm);
  }, [path]);
  return null;
}
