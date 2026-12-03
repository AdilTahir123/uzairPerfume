"use client";

import BottleSpin from "./BottleSpin";

/** Framed studio box around the spinning bottle (same size as the other bottle viewers). */
export default function BottleStage({ cut, alt }: { cut: string; alt: string }) {
  return (
    <div className="relative h-[380px] min-w-0 flex-[1_1_380px] overflow-hidden rounded border border-line md:h-[560px]" style={{ background: "radial-gradient(ellipse at 50% 55%, var(--hero1) 0%, var(--hero2) 55%, var(--bg) 100%)" }}>
      <div aria-hidden="true" className="story-spot absolute inset-x-[-10%] top-[8%] h-[70%] rounded-full" style={{ opacity: 0.9 }} />
      <div aria-hidden="true" className="story-floor absolute inset-x-[22%] bottom-[9%] h-[6%] rounded-[50%]" />
      <div className="absolute inset-x-0 bottom-[13%] top-[3%]"><BottleSpin src={cut} alt={alt} className="h-full w-full" /></div>
    </div>
  );
}
