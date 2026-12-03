"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Muted looping film behind the hero. Phones get the portrait film, desktops the landscape one.
 * In the light theme it first tries a bright film (hero-*-light.mp4); if that file is not there it keeps the dark one.
 * Still poster for reduced-motion / Data Saver visitors; pauses when scrolled out of view.
 */
export default function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [kind, setKind] = useState<"" | "dark" | "light">("");
  const [phone, setPhone] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || nav.connection?.saveData) return;
    setPhone(window.matchMedia("(max-width: 767px)").matches);
    const root = document.documentElement;
    const pick = () => { setShown(false); setKind(root.dataset.theme === "light" ? "light" : "dark"); };
    pick();
    const mo = new MutationObserver(pick);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  const src = kind ? `/video/hero-${phone ? "mobile" : "desktop"}${kind === "light" ? "-light" : ""}.mp4` : "";

  useEffect(() => {
    const v = ref.current;
    const section = v?.closest("section");
    if (section) { if (shown && kind === "light") section.setAttribute("data-bright", ""); else section.removeAttribute("data-bright"); }
  }, [shown, kind]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);

  return (
    <>
      <div aria-hidden="true" className="hero-poster absolute inset-0 bg-cover bg-center bg-no-repeat" />
      {src && (
        <video
          key={src}
          ref={ref}
          src={src}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setShown(true)}
          onError={() => { if (kind === "light") setKind("dark"); }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${shown ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </>
  );
}
