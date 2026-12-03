"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useT } from "@/lib/lang-client";

export type SpinHandle = { setAngle: (rad: number) => void };

type Props = {
  src: string; // transparent cut-out of the bottle (front photo)
  alt: string;
  /** controlled: the angle is set from outside (scroll story) and the bottle ignores the pointer. */
  controlled?: boolean;
  className?: string;
  hint?: boolean;
};

/**
 * A real 3D bottle. The silhouette of the cut-out photo is turned into a solid of revolution (like a lathe) and the
 * photo is wrapped on it, so it truly turns. Drag with mouse or finger: the faster you move, the faster it spins,
 * and it keeps coasting like a wheel and slows down by friction. Back side is the same photo, shaded darker, because
 * we only have a front photo; real photos from every side (the 360 viewer) are still better.
 */
const BottleSpin = forwardRef<SpinHandle, Props>(function BottleSpin({ src, alt, controlled = false, className = "", hint = true }, ref) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const setAngleRef = useRef<(a: number) => void>(() => {});
  const bumpRef = useRef<(v: number) => void>(() => {});
  const [failed, setFailed] = useState(false);
  const [touched, setTouched] = useState(false);

  useImperativeHandle(ref, () => ({ setAngle: (a) => setAngleRef.current(a) }), []);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};
    let cleanupGate = () => {};

    (async () => {
      try {
        // Do not even download the 3D engine until the bottle is close to the screen (keeps the first load light).
        await new Promise<void>((res) => {
          const gate = new IntersectionObserver(([e]) => { if (e.isIntersecting) { gate.disconnect(); res(); } }, { rootMargin: "700px" });
          gate.observe(host);
          cleanupGate = () => gate.disconnect();
        });
        if (disposed) return;
        const THREE = await import("three");
        const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
        if (disposed) return;
        const W = img.naturalWidth, H = img.naturalHeight;
        const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
        const cx2 = cv.getContext("2d", { willReadFrequently: true })!; cx2.drawImage(img, 0, 0);
        const data = cx2.getImageData(0, 0, W, H).data;

        // silhouette profile: left and right edge of the bottle on every few pixel rows
        const rows: { y: number; c: number; r: number }[] = [];
        const step = Math.max(2, Math.round(H / 220));
        for (let y = 0; y < H; y += step) {
          let l = -1, r = -1;
          for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 110) { if (l < 0) l = x; r = x; }
          if (l >= 0 && r - l > 1) rows.push({ y, c: (l + r) / 2, r: (r - l) / 2 });
        }
        if (rows.length < 4) throw new Error("no silhouette");
        const SEG = 72, HEIGHT = 2.6, sc = HEIGHT / H;
        const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], rowc: number[] = [];
        const all = [{ y: rows[0].y - step, c: rows[0].c, r: 0.5 }, ...rows, { y: rows[rows.length - 1].y + step, c: rows[rows.length - 1].c, r: 0.5 }];
        all.forEach((row) => {
          for (let j = 0; j <= SEG; j++) {
            const th = (j / SEG) * Math.PI * 2, s = Math.sin(th), c = Math.cos(th);
            pos.push(row.r * sc * s, (H / 2 - row.y) * sc, row.r * sc * c);
            uv.push((row.c + row.r * s) / W, 1 - row.y / H);
            nor.push(s, 0, c);
            rowc.push(row.c / W, row.r / W);
          }
        });
        for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < SEG; j++) {
          const a = i * (SEG + 1) + j, b = a + SEG + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
        geo.setAttribute("rowc", new THREE.Float32BufferAttribute(rowc, 2));
        geo.setIndex(idx);

        // plain colour of the bottle on each row (glass body / gold cap), used for the side we have no photo of
        const rc = document.createElement("canvas"); rc.width = 2; rc.height = H;
        const rctx = rc.getContext("2d")!; const rcol: number[][] = new Array(H).fill(null);
        for (let y = 0; y < H; y += 2) {
          const px: number[][] = [];
          for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (data[i + 3] > 110) px.push([data[i], data[i + 1], data[i + 2], data[i] + data[i + 1] + data[i + 2]]); }
          if (px.length) { px.sort((a, b) => a[3] - b[3]); const q = px[Math.floor(px.length * 0.18)]; rcol[y] = [q[0], q[1], q[2]]; }
        }
        let lastc = [20, 20, 22];
        for (let y = 0; y < H; y++) { if (!rcol[y]) rcol[y] = rcol[y - 1] ?? lastc; lastc = rcol[y]; }
        for (let y = 0; y < H; y++) {
          let r = 0, g = 0, b2 = 0, n = 0;
          for (let k = -26; k <= 26; k += 2) { const c = rcol[Math.min(H - 1, Math.max(0, y + k))]; r += c[0]; g += c[1]; b2 += c[2]; n++; }
          rctx.fillStyle = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b2 / n)})`; rctx.fillRect(0, y, 2, 1);
        }
        const rowTex = new THREE.CanvasTexture(rc); rowTex.colorSpace = THREE.SRGBColorSpace;
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.premultiplyAlpha = false;
        const mat = new THREE.ShaderMaterial({
          uniforms: { map: { value: tex }, rowMap: { value: rowTex } },
          side: THREE.DoubleSide,
          vertexShader: `attribute vec2 rowc; varying vec2 vUv; varying vec3 vN; varying vec3 vObj; varying vec2 vRow;
            void main(){ vUv=uv; vRow=rowc; vObj=normal; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
          fragmentShader: `uniform sampler2D map; uniform sampler2D rowMap; varying vec2 vUv; varying vec3 vN; varying vec3 vObj; varying vec2 vRow;
            void main(){
              // front half: the photo as taken. Back half: we have no photo of it, so show the plain glass/cap colour from the photo's edge
              // (never a mirrored label), a little darker.
              float sx = vObj.x;
              float sb = (vObj.z >= 0.0) ? sx : sign(sx) * 0.97;
              vec2 uvv = vec2(vRow.x + vRow.y * sb, vUv.y);
              vec3 photo = texture2D(map, uvv).rgb;
              vec3 plain = texture2D(rowMap, vec2(0.5, vUv.y)).rgb * 0.9;
              vec3 col = mix(plain, photo, smoothstep(-0.3, 0.25, vObj.z));
              vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
              // studio light fixed in view space, so highlights stay put while the bottle turns
              vec3 L = normalize(vec3(-0.45, 0.55, 0.75)); vec3 Hh = normalize(L + vec3(0.0,0.0,1.0));
              float spec = pow(max(dot(N,Hh),0.0), 36.0) * 0.28;
              float rim = pow(1.0 - clamp(N.z,0.0,1.0), 2.2);
              col *= 1.0 - 0.28*rim;
              col += spec * vec3(1.0,0.93,0.78);
              gl_FragColor = vec4(col, 1.0);
              #include <colorspace_fragment>
            }`,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const scene = new THREE.Scene(); scene.add(mesh);
        const cam = new THREE.PerspectiveCamera(16, 1, 0.1, 60); cam.position.set(0, 0.05, 9.5); cam.lookAt(0, 0, 0);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
        renderer.setClearColor(0x000000, 0);
        renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
        host.appendChild(renderer.domElement);

        const size = () => {
          const w = host.clientWidth, h = host.clientHeight || 1;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(w, h, false);
          cam.aspect = w / h;
          // keep the whole bottle inside the frame at any shape of box
          const need = HEIGHT * 1.12, fov = 2 * Math.atan(need / 2 / cam.position.z) * 180 / Math.PI;
          cam.fov = Math.max(fov, 2 * Math.atan((need * 0.55 / cam.aspect) / 2 / cam.position.z) * 180 / Math.PI);
          cam.updateProjectionMatrix();
        };
        size();
        const ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(host);

        // ---- motion: angle + velocity (rad/s), wheel-like coasting ----
        let angle = 0.35, vel = 0, dragging = false, lastX = 0, lastT = 0, idleSince = performance.now(), visible = true, raf = 0, prev = performance.now();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const draw = () => { mesh.rotation.y = angle; host.dataset.angle = angle.toFixed(3); host.dataset.drag = dragging ? "1" : "0"; host.dataset.vel = vel.toFixed(2); renderer.render(scene, cam); };
        setAngleRef.current = (a) => { angle = a; if (!raf) draw(); };
        bumpRef.current = (v) => { vel += v; idleSince = performance.now(); };

        const frame = (now: number) => {
          raf = 0;
          const dt = Math.min(0.5, (now - prev) / 1000); prev = now; // real elapsed time, so coasting is the same on slow and fast screens
          if (!controlled) {
            if (!dragging) {
              const K = 1.35;                              // friction: a flick keeps spinning, then slows
              angle += (vel * (1 - Math.exp(-K * dt))) / K;
              vel *= Math.exp(-K * dt);
              if (Math.abs(vel) < 0.04) { vel = 0; if (!reduce && now - idleSince > 2500) angle += 0.28 * dt; } // gentle idle turn
            }
          }
          draw();
          if (visible && !controlled) raf = requestAnimationFrame(frame);
        };
        const kick = () => { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: "100px" });
        io.observe(host);
        kick(); draw();

        const el = renderer.domElement;
        const down = (e: PointerEvent) => { dragging = true; setTouched(true); lastX = e.clientX; lastT = performance.now(); vel = 0; try { el.setPointerCapture(e.pointerId); } catch {} el.style.cursor = "grabbing"; };
        const move = (e: PointerEvent) => {
          if (!dragging) return;
          const now = performance.now(), dx = e.clientX - lastX, dts = Math.max(1, now - lastT) / 1000;
          const dA = (dx / host.clientWidth) * Math.PI * 2.2;   // one wide swipe ≈ one full turn
          angle += dA;
          const inst = dA / dts; vel = vel * 0.55 + inst * 0.45; // follow the hand's speed
          vel = Math.max(-40, Math.min(40, vel));
          lastX = e.clientX; lastT = now; idleSince = now;
        };
        const up = (e: PointerEvent) => {
          if (!dragging) return; dragging = false; el.style.cursor = "grab";
          if (performance.now() - lastT > 160) vel = 0; // paused before letting go: no throw
          idleSince = performance.now(); try { el.releasePointerCapture(e.pointerId); } catch {}
          kick();
        };
        if (!controlled) {
          el.style.cursor = "grab";
          el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
          el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
        } else el.style.pointerEvents = "none";

        cleanup = () => {
          cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
          el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
          geo.dispose(); mat.dispose(); tex.dispose(); rowTex.dispose(); renderer.dispose(); renderer.forceContextLoss();
          if (el.parentNode === host) host.removeChild(el);
          setAngleRef.current = () => {}; bumpRef.current = () => {};
        };
        if (disposed) cleanup();
      } catch {
        if (!disposed) setFailed(true);
      }
    })();
    return () => { disposed = true; cleanupGate(); cleanup(); };
  }, [src, controlled]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={alt}
      tabIndex={controlled ? -1 : 0}
      data-testid="bottle-spin"
      onKeyDown={(e) => { if (controlled) return; if (e.key === "ArrowRight") bumpRef.current(4); if (e.key === "ArrowLeft") bumpRef.current(-4); }}
      className={`relative select-none ${className}`}
    >
      {failed && (
        // WebGL not available: show the plain cut-out instead
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} draggable={false} className="absolute inset-0 h-full w-full object-contain" />
      )}
      {hint && !controlled && !failed && (
        <div className={`pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-line2 bg-bg/80 px-4 py-2 text-xs text-muted transition-opacity duration-500 md:text-[13px] ${touched ? "opacity-0" : "opacity-100"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v5h-5" /></svg>
          {t("Drag to spin the bottle")}
        </div>
      )}
    </div>
  );
});
export default BottleSpin;
