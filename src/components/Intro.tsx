"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Opening scene, once per visit: the logo appears on a dark curtain with a gold line, then the curtain parts to show the hero.
 * Hidden for reduced-motion visitors and on repeat views (the class on <html> is set before paint by the script in the layout).
 */
export default function Intro() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    try { sessionStorage.setItem("haad-intro", "1"); } catch {}
    const id = window.setTimeout(() => setGone(true), 2300);
    return () => window.clearTimeout(id);
  }, []);
  if (gone) return null;
  return (
    <div className="intro" aria-hidden="true" onClick={() => setGone(true)}>
      <div className="intro-half intro-top" />
      <div className="intro-half intro-bottom" />
      <div className="intro-mark">
        <Image src="/images/haad-logo-mark.png" alt="" width={260} height={199} priority />
        <span className="intro-line" />
      </div>
    </div>
  );
}
