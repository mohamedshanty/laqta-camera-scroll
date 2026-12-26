"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import { CHAPTER_COUNT, COLORWAYS, scrollState } from "@/lib/choreo";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

const WA = "972597867603";
// Giant set-design words frame the camera instead of sitting behind it: each chapter
// places its word(s) in the space the camera leaves free (see .gw-N in globals.css).
// Chapter 1 has no giant word: its two headlines already sit above and below the camera.
const GIANT: ([string] | [string, string] | null)[] = [
  ["LAQTA", "X1"], null, ["EXPLODED"], ["SENSOR"], ["LENS"], ["SIDE"], ["DETAILS"], ["ONE", "SHOT"], ["X1"],
];

const SPECS: [string, string][] = [
  ["الحساس", "APS-C · 24MP"],
  ["المعالج", "LAQTA X1 Engine"],
  ["العدسة", "24–85mm · f/3.5–4.5"],
  ["التركيز", "تتبّع العين · 51 نقطة"],
  ["الفيديو", "4K · 60p"],
  ["الجسم", "سبيكة مغنيسيوم"],
  ["الوزن", "690 غ مع البطارية"],
];

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export default function Laqta() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [color, setColor] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // capability checks before the canvas mounts
    const c = document.createElement("canvas");
    const ok = !!(c.getContext("webgl2") || c.getContext("webgl"));
    scrollState.mobile = window.matchMedia("(max-width: 760px)").matches;
    scrollState.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setWebgl(ok);
    if (!ok) setLoaded(true);
    const t = window.setTimeout(() => setLoaded(true), 4500); // never hold the page hostage
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    scrollState.color = color;
  }, [color]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = scrollState.reduced;
    const chapters = Array.from(el.querySelectorAll<HTMLElement>("[data-ch]"));
    const inners = chapters.map((c) => c.querySelector<HTMLElement>(".ch-in"));
    const giants = Array.from(document.querySelectorAll<HTMLElement>(".giant-word"));
    const ring = document.querySelector<HTMLElement>(".hero-ring");
    const counter = el.querySelector<HTMLElement>("[data-counter]");
    const slideA = el.querySelector<HTMLElement>("[data-slide='a']");
    const slideB = el.querySelector<HTMLElement>("[data-slide='b']");
    const header = document.querySelector<HTMLElement>(".header");
    let tops: number[] = [];
    let heights: number[] = [];
    let vh = window.innerHeight;

    const measure = () => {
      vh = window.innerHeight;
      scrollState.mobile = window.matchMedia("(max-width: 760px)").matches;
      tops = chapters.map((c) => c.getBoundingClientRect().top + window.scrollY);
      heights = chapters.map((c, i) => (i === chapters.length - 1 ? Math.max(1, c.offsetHeight - vh) : c.offsetHeight));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);

    const lenis = reduced ? null : new Lenis({ lerp: 0.075, smoothWheel: true, wheelMultiplier: 0.9 });
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const filmPos = (y: number) => {
      for (let i = chapters.length - 1; i >= 0; i--) {
        if (y >= tops[i]) return Math.min(CHAPTER_COUNT, i + Math.min(1, (y - tops[i]) / heights[i]));
      }
      return 0;
    };

    let last = performance.now();
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const y = lenis ? lenis.scroll : window.scrollY;
      const T = filmPos(y);
      scrollState.T = T;
      // long damped settle on top of Lenis: heavy, calm, no snapping
      scrollState.Ts += (T - scrollState.Ts) * (1 - Math.exp(-dt * 3.2));
      const Ts = scrollState.Ts;

      // dark chapter: background and ink follow the same curve as the 3D scene
      const dark = smooth(2.92, 3.22, Ts) * (1 - smooth(3.85, 4.15, Ts));
      const bg = Math.round(lerp(234, 5, dark));
      document.body.style.backgroundColor = `rgb(${bg},${bg},${bg})`;
      document.documentElement.style.setProperty("--dark", dark.toFixed(3));
      header?.classList.toggle("is-dark", dark > 0.5);

      if (reduced) return;

      // chapter copy: in after the pose settles, out before the next move
      inners.forEach((inner, i) => {
        if (!inner) return;
        const l = Ts - i;
        const inV = i === 0 ? 1 : smooth(0.04, 0.18, l);
        // leave before the sticky frame lets go, so copy never slides over the camera
        const end = i === chapters.length - 1 ? 2 : Math.min(0.95, 1 - vh / Math.max(vh, chapters[i].offsetHeight));
        const outV = i === chapters.length - 1 ? 1 : 1 - smooth(end - 0.12, end - 0.01, l);
        const o = inV * outV;
        inner.style.opacity = o.toFixed(3);
        inner.style.transform = `translate3d(0, ${((1 - inV) * 34 - (1 - outV) * 34).toFixed(1)}px, 0)`;
        inner.style.visibility = o < 0.01 ? "hidden" : "visible";
      });

      // giant set-design words: broader windows, drifting at their own speed
      giants.forEach((g) => {
        const i = Number(g.dataset.i);
        const l = Ts - i;
        const o = smooth(-0.15, 0.12, l) * (1 - smooth(0.85, 1.1, l));
        g.style.opacity = (i === 0 ? Math.max(o, 1 - smooth(0.35, 0.95, Ts)) : o).toFixed(3);
        g.style.transform = `translate3d(${((0.5 - l) * 2.5).toFixed(2)}vw, 0, 0)`;
      });
      if (ring) {
        ring.style.transform = `translate(-50%, -50%) rotate(${(Ts * 90).toFixed(1)}deg)`;
        ring.style.opacity = (1 - smooth(0.4, 1, Ts)).toFixed(3);
      }
      const lp = Ts - 1;
      if (slideA) slideA.style.transform = `translate3d(${((0.5 - lp) * 30).toFixed(1)}vw,0,0)`;
      if (slideB) slideB.style.transform = `translate3d(${((lp - 0.5) * 30).toFixed(1)}vw,0,0)`;
      if (counter) {
        const l = Math.min(1, Math.max(0, Ts - 3));
        counter.textContent = String(Math.round(100 * Math.pow(2, l * 10))).padStart(6, "0");
      }
    };
    gsap.ticker.add(loop);

    return () => {
      gsap.ticker.remove(loop);
      gsap.ticker.remove(raf);
      lenis?.destroy();
      ro.disconnect();
    };
  }, []);

  const cw = COLORWAYS[color];
  const waText = encodeURIComponent(`مرحبا، بدي أستفسر عن كاميرا لقطة X1 باللون ${cw.ar}`);
  const waHref = `https://wa.me/${WA}?text=${waText}`;

  return (
    <div ref={root}>
      <div className={`loader${loaded ? " done" : ""}`} aria-hidden="true">
        <span>لقطة<b>.</b></span>
      </div>

      {/* layer 0: giant Latin set design, behind the camera */}
      <div className="giant" aria-hidden="true">
        <div className="hero-ring">
          <svg viewBox="0 0 400 400">
            <circle cx="200" cy="200" r="190" />
            <circle cx="200" cy="200" r="150" />
            {Array.from({ length: 72 }, (_, i) => (
              <line key={i} x1="200" y1={i % 6 === 0 ? 4 : 10} x2="200" y2="22" transform={`rotate(${i * 5} 200 200)`} />
            ))}
          </svg>
        </div>
        {GIANT.map((w, i) => w && (
          <div key={i} data-i={i} className={`giant-word gw-${i}`}>
            <span className="ga">{w[0]}</span>
            {w[1] && <span className="gb">{w[1]}</span>}
          </div>
        ))}
      </div>

      {/* layer 1: the one WebGL camera */}
      {webgl && <Scene onReady={() => setLoaded(true)} />}

      <header className="header">
        <a className="logo" href="#top">لقطة<span>.</span></a>
        <nav className="head-nav">
          <span className="head-model">LAQTA X1</span>
          <a className="head-cta" href={waHref} target="_blank" rel="noreferrer">اطلب واتساب</a>
        </nav>
      </header>

      {/* layer 2: long editorial document; scroll distance is the film strip */}
      <main className="film" id="top">
        <section data-ch="0" className="ch ch-hero">
          <div className="ch-stick">
            <div className="ch-in">
              <p className="cap cap-corner">LAQTA X1 — {cw.ar}</p>
              <div className="hero-copy">
                <h1>هاي اللقطة.</h1>
                <p>كاميرا وحدة، قطعة قطعة. انزل وشوفها من جوّا.</p>
                <p className="hint">انزل <span>↓</span></p>
              </div>
              {webgl === false && <p className="nogl">جهازك ما بيدعم العرض ثلاثي الأبعاد، بس كل التفاصيل تحت.</p>}
            </div>
          </div>
        </section>

        <section data-ch="1" className="ch ch-profile">
          <div className="ch-stick">
            <div className="ch-in">
              <h2 className="slide slide-a" data-slide="a">خفيفة بالإيد</h2>
              <h2 className="slide slide-b" data-slide="b">ثقيلة بالصورة</h2>
              <div className="edge edge-start">
                <p className="cap">01 — PROFILE</p>
                <p>قبضة عميقة، بكرات تحت إصبعك، وجسم ما بيتعبك بيوم تصوير طويل.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="2" className="ch ch-exploded">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="edge edge-top">
                <p className="cap">02 — EXPLODED VIEW</p>
                <h2>كل قطعة بمكانها</h2>
                <p>زجاج، عناصر عدسة، حساس، لوحة، شاشة وبطارية. فكّها، وشوف كيف كل وحدة معمولة عشان الثانية.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="3" className="ch ch-heart dark">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="edge edge-start">
                <p className="cap">03 — THE SENSOR HEART</p>
                <h2>قلبها الحساس</h2>
                <p>حساس APS-C بيقرأ الظل قبل النور، ومعالج LAQTA X1 بيلحق كل لقطة.</p>
              </div>
              <div className="counter"><span>ISO</span><b data-counter>000100</b></div>
            </div>
          </div>
        </section>

        <section data-ch="4" className="ch ch-lens">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="cross" aria-hidden="true"><i /><i /></div>
              <div className="center-title">
                <p className="cap">04 — LENS · 24–85mm f/3.5–4.5</p>
                <h2>العدسة</h2>
                <p>خمس عدسات بطبقات ضد الانعكاس، وفتحة بتسع ريش بتنفتح وبتسكّر معك.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="5" className="ch ch-slim">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="edge edge-bottom">
                <p className="cap">05 — SIDE PROFILE</p>
                <h2>من الجنب</h2>
                <p>جسم متوازن وقبضة عميقة، وعدسة بتلفّ تحت إصبعك بنعومة.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="6" className="ch ch-details">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="edge edge-top">
                <p className="cap">06 — DETAILS</p>
                <h2>التفاصيل</h2>
                <p>بكرات، زر الغالق، قاعدة الفلاش، وحلقة التركيز. كل وحدة إلها لمسة.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="7" className="ch ch-reassembly">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="edge edge-bottom center">
                <p className="cap">07 — ONE SHOT</p>
                <h2>رجعت لقطة وحدة</h2>
                <p>اتجمعت. هلقيت دورك تلقط.</p>
              </div>
            </div>
          </div>
        </section>

        <section data-ch="8" className="ch ch-select">
          <div className="ch-stick">
            <div className="ch-in">
              <div className="select-panel">
                <p className="cap">08 — LAQTA X1 · LQX1-26</p>
                <h2>اختار لونك</h2>
                <div className="swatches" role="radiogroup" aria-label="لون الكاميرا">
                  {COLORWAYS.map((c, i) => (
                    <button key={c.id} type="button" role="radio" aria-checked={i === color}
                      className={i === color ? "on" : ""} onClick={() => setColor(i)}>
                      <i style={{ background: c.color }} />{c.ar}
                    </button>
                  ))}
                </div>
                <dl className="specs">
                  {SPECS.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
                </dl>
                <p className="price">السعر عند الطلب</p>
                <a className="cta" href={waHref} target="_blank" rel="noreferrer">اطلب لقطتك واتساب</a>
                <p className="demo-note">ديمو عرض — الاسم والمواصفات للتوضيح.</p>
              </div>
            </div>
          </div>
          <footer className="foot">لقطة © 2026</footer>
        </section>
      </main>
    </div>
  );
}
