"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const sections = [
  { n: "01", k: "LAQTA X1", t: "هاي اللقطة", d: "كاميرا حقيقية، قطعة قطعة. انزل، وخليها تتفكك قدامك.", side: "start" },
  { n: "02", k: "THE LENS", t: "العدسة بتطلع", d: "زجاج مصقول بيجمع النور قبل ما يوصل لأي إشي. حدة من أول فتحة، وبوكيه بيذوب الخلفية.", side: "end" },
  { n: "03", k: "THE SENSOR", t: "قلبها الحساس", d: "حساس كبير بيقرأ الظل قبل النور. صورة الليل بتضل نظيفة، والألوان بتضل حقيقية.", side: "end" },
  { n: "04", k: "THE BODY", t: "الجسم بيحمل الكل", d: "معدن خفيف، قبضة ثابتة، وبكرات تحت أصابعك. بتتعب إيدك؟ هي لا.", side: "start" },
  { n: "05", k: "EXPLODED", t: "كل قطعة بمكانها", d: "عدسة، حساس، جسم. ثلاث قطع، وكل وحدة معمولة عشان الثانية.", side: "center" },
  { n: "06", k: "ONE SHOT", t: "رجعت لقطة وحدة", d: "اتجمعت. هلقيت دورك تلقط.", side: "center" },
];

export default function CameraJourney() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".journey", start: "top top", end: "bottom bottom", scrub: 0.7 },
        });
        // initial states
        gsap.set(".img-camera", { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, left: "40%", top: "52%" });
        gsap.set(".img-body", { opacity: 0, scale: .92, xPercent: -50, yPercent: -50, left: "50%", top: "54%" });
        gsap.set(".img-lens", { opacity: 0, scale: .55, xPercent: -50, yPercent: -50, left: "50%", top: "54%", rotate: -8 });
        gsap.set(".img-sensor", { opacity: 0, scale: .5, xPercent: -50, yPercent: -50, left: "50%", top: "54%", rotate: 6 });
        // 1 -> 2 lens out: full camera crossfades to body, lens flies to side
        tl.to(".img-camera", { scale: 1.06, duration: 1 }, 0)
          .to(".img-camera", { opacity: 0, scale: .94, duration: .55 }, .55)
          .to(".img-body", { opacity: 1, left: "36%", top: "58%", scale: .8, duration: .55 }, .55)
          .to(".img-lens", { opacity: 1, left: "72%", top: "42%", scale: .95, rotate: 0, duration: .6 }, .6)
          // 2 -> 3 sensor hero
          .to(".img-lens", { left: "86%", top: "22%", scale: .42, opacity: 1, duration: .6 }, 1.55)
          .to(".img-body", { left: "16%", top: "80%", scale: .45, opacity: 1, duration: .6 }, 1.55)
          .to(".img-sensor", { opacity: 1, left: "62%", top: "48%", scale: 1, rotate: 0, duration: .6 }, 1.6)
          // 3 -> 4 body hero, sensor dives into mount
          .to(".img-sensor", { left: "50%", top: "56%", scale: .34, opacity: 0, duration: .55 }, 2.55)
          .to(".img-lens", { opacity: 0, scale: .4, duration: .6 }, 2.55)
          .to(".img-body", { opacity: 1, left: "40%", top: "52%", scale: 1, duration: .6 }, 2.55)
          // 4 -> 5 exploded spread
          .to(".img-body", { left: "50%", top: "64%", scale: .72, duration: .6 }, 3.55)
          .to(".img-lens", { opacity: 1, left: "20%", top: "32%", scale: .68, rotate: -6, duration: .6 }, 3.6)
          .to(".img-sensor", { opacity: 1, left: "80%", top: "30%", scale: .62, rotate: 5, duration: .6 }, 3.65)
          // 5 -> 6 reassemble
          .to([".img-lens", ".img-sensor"], { left: "50%", top: "54%", scale: .45, opacity: 0, rotate: 0, duration: .55 }, 4.55)
          .to(".img-body", { left: "50%", top: "54%", scale: .92, opacity: 0, duration: .55 }, 4.55)
          .to(".img-camera", { opacity: 1, left: "50%", top: "46%", scale: .96, duration: .55 }, 4.7)
          .to(".img-camera", { scale: 1.05, duration: 1 }, 5);
        // text reveal per section (normal flow, no pin)
        gsap.utils.toArray<HTMLElement>(".sec-text").forEach((el) => {
          gsap.fromTo(el, { opacity: 0, y: 60 }, {
            opacity: 1, y: 0, duration: 1, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 82%", end: "top 45%", scrub: 0.5 },
          });
        });
        gsap.utils.toArray<HTMLElement>(".big-word").forEach((el) => {
          gsap.fromTo(el, { xPercent: 6 }, {
            xPercent: -6, ease: "none",
            scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 },
          });
        });
      });
    }, root);
    return () => { ctx.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, []);

  return (
    <div ref={root}>
      <header className="header">
        <a className="logo" href="#top">لقطة<span>.</span></a>
        <nav className="head-nav"><span>LAQTA X1</span><a className="head-cta" href="https://wa.me/972597867603" target="_blank" rel="noreferrer">اطلب واتساب</a></nav>
      </header>

      <div className="journey" id="top">
        <div className="stage" aria-hidden="true">
          <img className="layer img-body" src="/img/body.webp" alt="" />
          <img className="layer img-sensor" src="/img/sensor.webp" alt="" />
          <img className="layer img-lens" src="/img/lens.webp" alt="" />
          <img className="layer img-camera" src="/img/camera.webp" alt="كاميرا لقطة" />
          <div className="stage-shadow" />
        </div>

        {sections.map((s, i) => (
          <section key={s.n} className={`sec sec-${s.side}`}>
            <div className="big-word" aria-hidden="true">{s.k}</div>
            <div className="sec-text">
              <p className="sec-n">{s.n} — {s.k}</p>
              <h2>{s.t}</h2>
              <p className="sec-d">{s.d}</p>
              {i === 0 && <p className="scroll-hint">انزل ↓</p>}
              {i === sections.length - 1 && (
                <a className="big-cta" href="https://wa.me/972597867603" target="_blank" rel="noreferrer">اطلب لقطتك واتساب</a>
              )}
            </div>
          </section>
        ))}
      </div>

      <section className="specs">
        <h2>المواصفات</h2>
        <div className="cards">
          <div className="card"><b>حساس كامل</b><p>ألوان حقيقية وليل نظيف بدون نويز مزعج.</p></div>
          <div className="card"><b>عدسة f/1.4</b><p>بوكيه ناعم وحدة من أول فتحة.</p></div>
          <div className="card"><b>تركيز عين</b><p>بيلحق العين وما بيتركها، صورة وفيديو.</p></div>
          <div className="card"><b>جسم معدن</b><p>خفيف بالإيد، ثابت بالشغل الطويل.</p></div>
        </div>
        <p className="demo-note">ديمو عرض — الاسم والمواصفات للتوضيح.</p>
        <a className="big-cta" href="https://wa.me/972597867603" target="_blank" rel="noreferrer">اطلب واتساب</a>
      </section>
      <footer>لقطة © 2026 — كاميرا بتتفكك قدامك</footer>
    </div>
  );
}
