"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/lang-client";
import { cutoutFor } from "@/lib/catalog";
import BottleSpin, { type SpinHandle } from "./BottleSpin";

type Props = { image: string; alt: string; name: string; slug: string; notes: { label: string; text: string }[] };

/**
 * Scroll story: the page holds still while you scroll and the bottle turns and grows,
 * and the scent is revealed note by note (top, heart, base). With reduced motion it is a plain list.
 */
export default function ScentStory({ image, alt, name, slug, notes }: Props) {
  const t = useT();
  const root = useRef<HTMLElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const cut = cutoutFor(image);
  const spin = useRef<SpinHandle>(null);
  const last = useRef(-1);
  const [step, setStep] = useState(0);
  const [still, setStill] = useState(false);
  const n = notes.length;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = root.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      // Move the bottle directly (no React render, no CSS-variable cascade); React only re-renders when the note changes.
      const m = mover.current;
      if (m) m.style.transform = cut
        ? `translate3d(0,${((0.5 - p) * 26).toFixed(1)}px,0) scale(${(0.86 + p * 0.24).toFixed(3)})`
        : `translate3d(0,${((0.5 - p) * 44).toFixed(1)}px,0) scale(${(0.88 + p * 0.2).toFixed(3)})`;
      // the real 3D bottle turns about one and a quarter times from first note to last
      spin.current?.setAngle(0.3 + p * Math.PI * 2.5);
      if (glow.current) glow.current.style.opacity = (0.55 + p * 0.45).toFixed(2);
      const k = Math.min(n - 1, Math.floor(p * n * 0.999));
      if (k !== last.current) { last.current = k; setStep(k); }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [n, cut]);

  const bottle = (
    <div className="story-bottle relative aspect-[4/5] w-[min(62vw,340px)] overflow-hidden rounded border border-line2 shadow-[0_14px_30px_rgba(0,0,0,0.45)] md:w-[min(30vw,380px)]">
      <Image src={image} alt={alt} fill sizes="(min-width: 768px) 380px, 62vw" className="object-cover object-[center_40%]" />
    </div>
  );

  if (still) {
    return (
      <section id="scent-story" data-no-reveal className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-10 px-5 py-14 md:px-10">
        {bottle}
        <ol className="m-0 flex min-w-0 flex-[1_1_320px] list-none flex-col gap-6 p-0">
          {notes.map((k) => (<li key={k.label}><div className="font-brand text-[11px] uppercase tracking-[0.22em] text-accent">{k.label}</div><div className="font-display text-[34px] leading-tight">{k.text}</div></li>))}
        </ol>
      </section>
    );
  }

  return (
    <section id="scent-story" ref={root} data-no-reveal aria-label={t("Scent story")} className="oud-pattern relative" style={{ height: `${Math.max(220, n * 100 + 40)}vh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-6 overflow-hidden px-5 pt-16 md:flex-row md:gap-16 md:px-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 30%, var(--bg) 100%)" }} />
        {cut ? (
          <div className="relative h-[min(50svh,480px)] w-[min(70vw,340px)] md:h-[min(66svh,600px)] md:w-[min(34vw,420px)]">
            <div ref={glow} aria-hidden="true" className="story-spot absolute inset-x-[-25%] top-[4%] h-[82%] rounded-full" />
            <div aria-hidden="true" className="story-floor absolute inset-x-[10%] bottom-[2%] h-[7%] rounded-[50%]" />
            <div ref={mover} className="absolute inset-0 will-change-transform">
              <BottleSpin ref={spin} src={cut} alt={alt} controlled hint={false} className="h-full w-full" />
            </div>
          </div>
        ) : (
          <div className="relative [perspective:1100px]">
            <div ref={mover} className="story-bottle-wrap will-change-transform">
              {bottle}
            </div>
          </div>
        )}
        <div className="relative flex min-w-0 max-w-[460px] flex-col gap-4 md:gap-6">
          <div className="font-brand text-[10px] uppercase tracking-[0.22em] text-accent md:text-[11px]">{t("Scent story")}</div>
          <h2 className="font-display text-[30px] font-medium leading-[1.05] md:text-[48px]">{name}</h2>
          <div className="flex flex-col gap-3" aria-live="polite">
            {notes.map((k, i) => (
              <div key={k.label} data-active={i === step} className={`border-s-2 ps-4 transition-all duration-700 ${i === step ? "translate-x-0 border-[var(--gold-hi,#F2C27A)] opacity-100" : "border-line opacity-25 ltr:-translate-x-2 rtl:translate-x-2"}`}>
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted"><span className="font-display text-[22px] normal-case tracking-normal text-accent" aria-hidden="true">0{i + 1}</span>{k.label}</div>
                <div className="font-display text-[26px] leading-tight md:text-[34px]">{k.text}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2" aria-hidden="true">
            {notes.map((k, i) => (<span key={k.label} className={`h-1 flex-1 rounded transition-colors duration-500 ${i <= step ? "bg-accent" : "bg-line2"}`} />))}
          </div>
          <Link href={`/product/${slug}`} className="w-fit text-sm uppercase tracking-[0.08em] text-accent underline">{t("View perfume")}</Link>
        </div>
      </div>
    </section>
  );
}
