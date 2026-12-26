"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import Lenis from "lenis";

const scenes = [
  { n: "01", t: "هاي اللقطة", d: "كاميرا وحدة، بس جواها عالم. انزل وشوفها بتتفكك قطعة قطعة." },
  { n: "02", t: "العدسة أولاً", d: "زجاج مصقول بيجمع النور قبل ما يوصل لأي إشي. حدة من أول فتحة." },
  { n: "03", t: "قلبها الحساس", d: "حساس كبير بيقرأ الظل قبل النور، عشان صورة الليل تضل نظيفة." },
  { n: "04", t: "العقل والشاشة", d: "معالج سريع وشاشة بتلف معك، تركيز بيلحق العين وما بيتركها." },
  { n: "05", t: "الجسم بيحمل الكل", d: "معدن خفيف وقبضة ثابتة. بتتعب إيدك؟ هي لا." },
  { n: "06", t: "رجعت لقطة وحدة", d: "كل قطعة بمكانها. هلقيت دورك تلقط." },
];

function Body() {
  return (
    <svg viewBox="0 0 560 340" className="layer-svg">
      <defs>
        <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4150" /><stop offset=".45" stopColor="#1c2029" /><stop offset="1" stopColor="#0e1118" />
        </linearGradient>
        <linearGradient id="gripG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#262c38" /><stop offset="1" stopColor="#12151d" />
        </linearGradient>
      </defs>
      <rect x="30" y="70" width="500" height="240" rx="34" fill="url(#bodyG)" stroke="#4b5468" strokeWidth="2" />
      <rect x="30" y="70" width="500" height="46" rx="23" fill="#ffffff" opacity=".06" />
      <path d="M455 95 q70 10 68 105 q-2 95 -68 105 z" fill="url(#gripG)" stroke="#454f63" strokeWidth="2" />
      {Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1={472 + i * 7} y1="125" x2={472 + i * 7} y2="275" stroke="#000" strokeOpacity=".35" strokeWidth="3" />
      ))}
      <circle cx="105" cy="125" r="9" fill="#f5b942" />
      <text x="150" y="285" textAnchor="middle" direction="ltr" fill="#c8d0de" fontSize="26" fontWeight="700" letterSpacing="4">LAQTA</text>
      <rect x="205" y="118" width="150" height="150" rx="75" fill="#090b0f" stroke="#394153" strokeWidth="3" />
    </svg>
  );
}
function Prism() {
  return (
    <svg viewBox="0 0 560 160" className="layer-svg">
      <defs><linearGradient id="prismG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#454e60" /><stop offset="1" stopColor="#1a1f29" /></linearGradient></defs>
      <path d="M205 150 L245 55 Q280 25 315 55 L355 150 Z" fill="url(#prismG)" stroke="#525d72" strokeWidth="2" />
      <rect x="252" y="38" width="56" height="14" rx="4" fill="#11141b" stroke="#5a657c" />
      <circle cx="110" cy="118" r="34" fill="#222834" stroke="#525d72" strokeWidth="3" />
      <circle cx="110" cy="118" r="20" fill="#141922" stroke="#394153" />
      {Array.from({ length: 12 }).map((_, i) => { const a = (i * Math.PI) / 6; return <line key={i} x1={110 + Math.cos(a) * 27} y1={118 + Math.sin(a) * 27} x2={110 + Math.cos(a) * 33} y2={118 + Math.sin(a) * 33} stroke="#8b96ab" strokeWidth="3" />; })}
      <circle cx="450" cy="118" r="34" fill="#222834" stroke="#525d72" strokeWidth="3" />
      <circle cx="450" cy="118" r="20" fill="#141922" stroke="#394153" />
      {Array.from({ length: 12 }).map((_, i) => { const a = (i * Math.PI) / 6; return <line key={i} x1={450 + Math.cos(a) * 27} y1={118 + Math.sin(a) * 27} x2={450 + Math.cos(a) * 33} y2={118 + Math.sin(a) * 33} stroke="#8b96ab" strokeWidth="3" />; })}
      <circle cx="505" cy="82" r="13" fill="#f5b942" stroke="#8a6414" strokeWidth="3" />
    </svg>
  );
}
function Lens() {
  return (
    <svg viewBox="0 0 300 300" className="layer-svg">
      <defs>
        <radialGradient id="ringG" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#4a5468" /><stop offset=".6" stopColor="#1d222d" /><stop offset="1" stopColor="#0b0e14" /></radialGradient>
        <radialGradient id="glassG" cx=".38" cy=".32" r=".85"><stop offset="0" stopColor="#9fd8ff" /><stop offset=".35" stopColor="#2f6fb8" /><stop offset=".7" stopColor="#14264d" /><stop offset="1" stopColor="#05070f" /></radialGradient>
      </defs>
      <circle cx="150" cy="150" r="142" fill="url(#ringG)" stroke="#5a657c" strokeWidth="3" />
      {Array.from({ length: 36 }).map((_, i) => { const a = (i * Math.PI) / 18; return <line key={i} x1={150 + Math.cos(a) * 128} y1={150 + Math.sin(a) * 128} x2={150 + Math.cos(a) * 140} y2={150 + Math.sin(a) * 140} stroke="#79859c" strokeWidth="4" />; })}
      <circle cx="150" cy="150" r="112" fill="#0a0d13" stroke="#394153" strokeWidth="2" />
      <circle cx="150" cy="150" r="92" fill="url(#glassG)" />
      <circle cx="150" cy="150" r="46" fill="#04060c" opacity=".85" />
      <ellipse cx="112" cy="102" rx="34" ry="18" fill="#fff" opacity=".55" transform="rotate(-32 112 102)" />
      <circle cx="188" cy="196" r="10" fill="#7fd0ff" opacity=".5" />
      <text x="150" y="268" textAnchor="middle" fill="#aeb9cb" fontSize="17" letterSpacing="3">35mm f/1.4</text>
    </svg>
  );
}
function Sensor() {
  return (
    <svg viewBox="0 0 260 190" className="layer-svg">
      <defs><linearGradient id="sensorG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f7a6d" /><stop offset=".5" stopColor="#274b8f" /><stop offset="1" stopColor="#6d2f7a" /></linearGradient></defs>
      <rect x="8" y="8" width="244" height="174" rx="14" fill="#141a24" stroke="#f5b942" strokeWidth="3" />
      <rect x="38" y="32" width="184" height="126" rx="8" fill="url(#sensorG)" />
      {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={58 + i * 18} y1="32" x2={58 + i * 18} y2="158" stroke="#fff" strokeOpacity=".14" />)}
      {Array.from({ length: 6 }).map((_, i) => <line key={i} x1="38" y1={52 + i * 18} x2="222" y2={52 + i * 18} stroke="#fff" strokeOpacity=".12" />)}
      {Array.from({ length: 10 }).map((_, i) => <rect key={i} x={30 + i * 21} y="170" width="10" height="10" fill="#f5b942" />)}
    </svg>
  );
}
function Screen() {
  return (
    <svg viewBox="0 0 300 210" className="layer-svg">
      <defs><linearGradient id="scrG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f5b942" /><stop offset=".55" stopColor="#b84a6e" /><stop offset="1" stopColor="#27356e" /></linearGradient></defs>
      <rect x="6" y="6" width="288" height="198" rx="16" fill="#10131a" stroke="#525d72" strokeWidth="3" />
      <rect x="20" y="20" width="260" height="170" rx="10" fill="url(#scrG)" />
      <circle cx="215" cy="72" r="24" fill="#fff3d6" opacity=".9" />
      <path d="M20 190 L105 105 L165 155 L215 115 L280 190 Z" fill="#141a2c" opacity=".85" />
      <rect x="118" y="72" width="64" height="64" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="10 7" />
      <circle cx="150" cy="104" r="5" fill="#fff" />
    </svg>
  );
}

export default function CameraJourney() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, Flip);
    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".journey", start: "top top", end: "+=520%", scrub: 0.6, pin: true, anticipatePin: 1 },
        });
        // scene texts
        scenes.forEach((_, i) => {
          if (i === 0) gsap.set(".scene-0", { opacity: 1, y: 0 });
          else {
            tl.to(`.scene-${i - 1}`, { opacity: 0, y: -30, duration: 0.35 }, i - 0.35)
              .to(`.scene-${i}`, { opacity: 1, y: 0, duration: 0.4 }, i);
          }
        });
        // disassembly, one persistent camera, parts travel to slots (Flip.fit)
        tl.add(Flip.fit(".layer-lens", ".slot-lens", { duration: 1, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 0.55)
          .to(".layer-lens", { rotation: -14, duration: 1 }, 0.55)
          .add(Flip.fit(".layer-sensor", ".slot-sensor", { duration: 1, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 1.55)
          .to(".layer-sensor", { rotation: 6, duration: 1 }, 1.55)
          .add(Flip.fit(".layer-screen", ".slot-screen", { duration: 1, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 2.55)
          .to(".layer-screen", { rotation: -5, duration: 1 }, 2.55)
          .add(Flip.fit(".layer-prism", ".slot-prism", { duration: 1, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 3.55)
          .to(".layer-body", { scale: 0.94, duration: 1 }, 3.55)
          // reassemble
          .add(Flip.fit(".layer-prism", ".home-prism", { duration: 0.9, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 4.7)
          .add(Flip.fit(".layer-screen", ".home-screen", { duration: 0.9, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 4.8)
          .add(Flip.fit(".layer-sensor", ".home-sensor", { duration: 0.9, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 4.9)
          .add(Flip.fit(".layer-lens", ".home-lens", { duration: 0.9, ease: "power2.inOut", scale: true }) as gsap.core.Tween, 5.0)
          .to([".layer-lens", ".layer-sensor", ".layer-screen"], { rotation: 0, duration: 0.9 }, 4.8)
          .to(".layer-body", { scale: 1, duration: 0.9 }, 4.8)
          .to(".camera-wrap", { scale: 1.04, duration: 0.5, ease: "power1.out" }, 5.9)
          .to(".final-cta", { opacity: 1, y: 0, duration: 0.5 }, 6.0);
      });
    }, root);
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);

  return (
    <div ref={root}>
      <header className="header"><span className="logo">لقطة.</span><a className="head-cta" href="https://wa.me/972597867603">اطلب واتساب</a></header>
      <section className="journey" aria-label="رحلة تفكيك الكاميرا">
        <div className="glow" />
        <div className="stage">
          <div className="camera-wrap">
            <div className="slot home-prism" /><div className="slot home-sensor" /><div className="slot home-screen" /><div className="slot home-lens" />
            <div className="slot slot-lens" /><div className="slot slot-sensor" /><div className="slot slot-screen" /><div className="slot slot-prism" />
            <div className="layer layer-screen"><Screen /></div>
            <div className="layer layer-sensor"><Sensor /></div>
            <div className="layer layer-body"><Body /></div>
            <div className="layer layer-prism"><Prism /></div>
            <div className="layer layer-lens"><Lens /></div>
          </div>
          {scenes.map((s, i) => (
            <article key={s.n} className={`scene scene-${i} ${i % 2 ? "scene-left" : "scene-right"}`}>
              <span className="scene-n" dir="ltr">{s.n} / 06</span><h2>{s.t}</h2><p>{s.d}</p>
            </article>
          ))}
          <h1 className="sr-only">لقطة، كاميرا بتتفكك قدامك بالسكرول</h1>
          <div className="final-cta"><a href="https://wa.me/972597867603?text=بدي%20كاميرا%20لقطة">اطلب لقطتك واتساب</a></div>
          <div className="scroll-hint">انزل، خليها تتفكك ↓</div>
        </div>
      </section>
      <section className="specs">
        <h2>ليش لقطة؟</h2>
        <div className="cards">
          <div className="card"><b>35mm f/1.4</b><p>عدسة سريعة لعزل نظيف وليل بدون فلاش.</p></div>
          <div className="card"><b>حساس كبير</b><p>تفاصيل بالظل وألوان بتضل صادقة.</p></div>
          <div className="card"><b>تركيز على العين</b><p>بيلحق وجهك وين ما تحركت.</p></div>
          <div className="card"><b>جسم معدن خفيف</b><p>يوم تصوير كامل بدون ما تتعب إيدك.</p></div>
        </div>
        <p className="demo-note">ديمو تجريبي، المواصفات والسعر عند الطلب.</p>
        <a className="big-cta" href="https://wa.me/972597867603?text=بدي%20كاميرا%20لقطة">اطلب واتساب</a>
      </section>
      <footer>لقطة © 2026، ديمو سكرول سينمائي</footer>
    </div>
  );
}
