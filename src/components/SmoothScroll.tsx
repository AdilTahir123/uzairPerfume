"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { usePathname } from "next/navigation";

declare global {
  interface Window { __lenis?: Lenis }
}

// Soft mouse-wheel / trackpad scrolling for the whole site. Off for reduced-motion users and on touch screens (native feel is already smooth there).
export default function SmoothScroll() {
  const path = usePathname();
  // A new page always opens at its top (Lenis otherwise remembers the old page's position). Links with #section are handled by HashScroll.
  const prevPath = useRef(path);
  useEffect(() => {
    if (prevPath.current === path) return; // first load: leave the browser's own scroll position alone
    prevPath.current = path;
    if (location.hash) return;
    window.__lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      // while the cart drawer / mobile menu lock the page, let the browser scroll the panel itself
      prevent: () => document.body.style.overflow === "hidden",
    });
    window.__lenis = lenis;
    document.documentElement.classList.add("lenis");
    let raf = 0;
    const tick = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); delete window.__lenis; document.documentElement.classList.remove("lenis"); };
  }, []);
  return null;
}
