import { useEffect, useLayoutEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, SplitText } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { CASES, src, srcSet } from '../data/photos.js';
import { INSTAGRAM, MAILTO } from '../os/open.js';

/* Intro: shutter loader → name + an endless stair-step row of photos → a scrubbed statement → the 3D opens in a window */
const COVERS = CASES.flatMap(c => c.photos.slice(0, 2)); // two frames from every series
const STATEMENT = <>Every photograph starts with light, a face and a moment. <span className="mu">Then a little grain, so it feels alive.</span> Step inside the studio — every series lives {TOUCH ? 'in the phone' : 'on the laptop'}.</>;

export default function Intro({ engine }) {
  const root = useRef(null);
  const nRows = typeof window !== 'undefined' ? (innerWidth < 480 ? 20 : innerWidth < 992 ? 10 : 16) : 16;

  useLayoutEffect(() => {
    const R = engine, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    const html = document.documentElement, body = document.body, RMm = RM.matches;
    html.classList.add('intro', 'lock'); bus.locked = true;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    scrollTo(0, 0);
    const lenis = new Lenis({ lerp: RMm ? 1 : 0.09, smoothWheel: !RMm, wheelMultiplier: 0.9, prevent: n => n.id === 'mac' || !!(n.closest && n.closest('#mac')) });
    lenis.on('scroll', () => ScrollTrigger.update());
    const raf = t => lenis.raf(t * 1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
    lenis.stop();
    const mo = new MutationObserver(() => { body.classList.contains('on-mac') ? lenis.stop() : (!html.classList.contains('lock') && lenis.start()); });
    mo.observe(body, { attributes: true, attributeFilter: ['class'] });

    /* carousel */
    const car = $('#car'), wm = $('#wm'), cards = $$('.cd3'), imgs = cards.map(c => c.querySelector('img'));
    const C = { off: 0, v: 0, drift: -0.35 };
    let cw = 0, total = 0;
    const measure = () => { const W = innerWidth; cw = W < 760 ? W * 0.62 : W * 0.2915; total = cw * cards.length; cards.forEach(c => { c.style.width = Math.ceil(cw) + 1 + 'px'; }); };
    const fitWM = () => { const W = innerWidth, target = W < 760 ? W - 40 : W * 0.56; wm.style.fontSize = '100px'; const w = wm.scrollWidth || 1; wm.style.fontSize = (100 * target / w).toFixed(2) + 'px'; };
    measure(); fitWM();
    const onResize = () => { measure(); fitWM(); geom(); };
    addEventListener('resize', onResize);
    if (document.fonts) document.fonts.ready.then(fitWM);
    // the stair-step heights are a clip-path, not a scale: iOS Safari doesn't always clip scaled children with overflow:hidden
    const setters = cards.map((c, i) => ({ x: gsap.quickSetter(c, 'x', 'px'), ix: gsap.quickSetter(imgs[i], 'x', 'px'),
      sy: h => { const v = ((1 - h) * 100).toFixed(2); if (c._h !== v) { c._h = v; c.style.clipPath = c.style.webkitClipPath = `inset(${v}% 0 0 0)`; } } }));
    let carOn = true;
    const tick = (t, dt) => {
      if (!carOn) return;
      const k = Math.min(3, dt / 16.67);
      C.v *= Math.pow(0.92, k); C.off += (C.drift + C.v) * k;
      const W = innerWidth;
      for (let i = 0; i < cards.length; i++) {
        const x = ((i * cw + C.off) % total + total) % total - cw;
        const h = gsap.utils.clamp(0.3, 1, 0.56 + 0.42 * (x + cw / 2) / W);
        setters[i].x(Math.round(x)); setters[i].sy(h); setters[i].ix(gsap.utils.clamp(-0.1, 0.1, C.v * 0.004) * cw);
      }
    };
    gsap.ticker.add(tick);
    const wheel = e => { if (!carOn || !bus.locked) return; C.v += gsap.utils.clamp(-60, 60, (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * -0.06); };
    addEventListener('wheel', wheel, { passive: true });
    let dragX = null, dragged = false;
    const pd = e => { dragX = e.clientX; dragged = false; if (e.pointerType !== 'touch') car.setPointerCapture(e.pointerId); };
    const pm = e => { if (dragX === null) return; const d = e.clientX - dragX; dragX = e.clientX; if (Math.abs(d) > 2) dragged = true; C.off += d; C.v = d * 0.6; };
    const pu = () => { dragX = null; };
    const ck = () => { if (!dragged) enterStudio(); };
    car.addEventListener('pointerdown', pd); car.addEventListener('pointermove', pm); car.addEventListener('pointerup', pu); car.addEventListener('pointercancel', pu); car.addEventListener('lostpointercapture', pu); car.addEventListener('click', ck);
    const heroReady = Promise.all(imgs.slice(0, 6).map(im => im.decode().catch(() => {})));
    const logoL = SplitText.create(wm, { type: 'chars', charsClass: 'lt' });

    /* Warsaw clock */
    const waw = $('#wawT'), wawF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hour12: false });
    const wawTick = () => { waw.textContent = wawF.format(new Date()); }; wawTick(); const wawI = setInterval(wawTick, 10000);

    /* loader */
    const ld = $('#ld2'), fill = $('#ld2Fill'), pct = $('#ld2Pct'), L = { p: 0 }, creep = { v: 0 }; let real = 0, ready = false; const t0 = performance.now();
    const draw = () => { fill.style.setProperty('--p', (L.p * 100).toFixed(2) + '%'); pct.textContent = String(Math.round(L.p * 100)).padStart(3, '0') + '%'; };
    const toP = gsap.quickTo(L, 'p', { duration: 0.9, ease: 'power2.out', onUpdate: draw });
    gsap.to(creep, { v: 0.9, duration: 9, ease: 'power2.out', onUpdate: () => { if (!ready) toP(Math.max(creep.v, real * 0.95)); } });
    const offP = bus.on('progress', p => { real = Math.max(real, p); });
    const offR = bus.on('ready', () => {
      if (ready) return; ready = true; gsap.killTweensOf(creep);
      heroReady.then(() => gsap.to(L, { p: 1, duration: 0.6, ease: 'power2.inOut', delay: Math.max(0, 1.2 - (performance.now() - t0) / 1000), onUpdate: draw, onComplete: leave }));
    });
    function leave() {
      gsap.set(ld, { background: 'transparent' });
      gsap.timeline()
        .to(ld.querySelectorAll('.word span'), { yPercent: -110, duration: 0.8, ease: 'aInOut' })
        .to(ld.querySelector('.meta'), { autoAlpha: 0, duration: 0.4 }, 0)
        .add(() => { html.classList.remove('lock'); lenis.start(); }, 0.55)
        .to(ld.querySelectorAll('.row'), { scaleY: 0, duration: 0.9, ease: 'aInOut', stagger: { each: 0.035, from: 'start' } }, 0.55)
        .add(() => { ld.style.display = 'none'; ScrollTrigger.refresh(); })
        .from(logoL.chars, { yPercent: 100, duration: 1.1, stagger: 0.04, ease: 'aOut' }, 0.8)
        .from(cards, { yPercent: 101, duration: 1.2, stagger: 0.06, ease: 'aOut' }, 0.7)
        .add(() => { C.v = -40; }, 0.9)
        .from($$('.rv3'), { autoAlpha: 0, y: 14, duration: 1, stagger: 0.06, ease: 'aOut' }, 1.1);
    }

    /* one pinned scroll: intro → statement → the 3D opens in a window */
    const pin = $('#pin2'), hero = $('#hero2'), veil = $('#veil'), mk = $$('#mask i'), fr = $('#frame');
    const edges = [...fr.querySelectorAll('.e')], corners = [...fr.querySelectorAll('.sq')], lab = fr.querySelector('.lab');
    const qs = (el, p, u) => gsap.quickSetter(el, p, u);
    const Q = { m: [qs(mk[0], 'y', 'px'), qs(mk[1], 'y', 'px'), qs(mk[2], 'x', 'px'), qs(mk[3], 'x', 'px')], fo: qs(fr, 'opacity'),
      e: edges.map((e, k) => ({ x: qs(e, 'x', 'px'), y: qs(e, 'y', 'px'), s: qs(e, k < 2 ? 'scaleX' : 'scaleY') })),
      c: corners.map(c => ({ x: qs(c, 'x', 'px'), y: qs(c, 'y', 'px') })), lx: qs(lab, 'x', 'px'), ly: qs(lab, 'y', 'px') };
    const G = { pa: 0, pb: 0, fr: 0 }; let lastHidden = null, lastDone = null;
    function geom() {
      const Hh = innerHeight, Ww = innerWidth, pa = G.pa, pb = G.pb;
      const w0 = Math.min(Ww * (Ww < 760 ? 0.66 : 0.32), 560) * (0.84 + 0.16 * pa), h0 = w0 * Hh / Ww;
      const cw2 = w0 + (Ww - w0) * pb, ch = h0 + (Hh - h0) * pb, ix = (Ww - cw2) / 2, iy = (Hh - ch) / 2, open = pa > 0.001;
      if (open) { Q.m[0](iy - Hh); Q.m[1](iy + ch); Q.m[2](ix - Ww); Q.m[3](ix + cw2); }
      else { Q.m[0](-Hh / 2); Q.m[1](Hh / 2); Q.m[2](-Ww / 2); Q.m[3](Ww / 2); }
      veil.style.opacity = 1 - G.fr;
      const fo = gsap.utils.clamp(0, 1, G.fr * 1.5) * (1 - gsap.utils.clamp(0, 1, (pb - 0.75) / 0.25)); Q.fo(fo);
      if (fo > 0) {
        Q.e[0].x(ix); Q.e[0].y(iy); Q.e[0].s(cw2 / Ww); Q.e[1].x(ix); Q.e[1].y(iy + ch - 1); Q.e[1].s(cw2 / Ww);
        Q.e[2].x(ix); Q.e[2].y(iy); Q.e[2].s(ch / Hh); Q.e[3].x(ix + cw2 - 1); Q.e[3].y(iy); Q.e[3].s(ch / Hh);
        [[ix, iy], [ix + cw2, iy], [ix, iy + ch], [ix + cw2, iy + ch]].forEach((c, k) => { Q.c[k].x(c[0] - 2); Q.c[k].y(c[1] - 2); });
        Q.lx(ix); Q.ly(iy - 20); lab.style.width = cw2 + 'px';
      }
      const hid = !open; if (hid !== lastHidden) { lastHidden = hid; R.setHidden(hid); }
      carOn = gsap.getProperty(hero, 'opacity') > 0.001 || G.pa < 0.5;
      R.setIntro(pb);
    }
    const H = 0.16;
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: () => {
      geom();
      const done = tl.progress() >= (0.975 + H) / (1 + H);
      if (done !== lastDone) { lastDone = done; bus.locked = !done; body.classList.toggle('in3d', done); }
    } });
    const sw = SplitText.create($('#stxT'), { type: 'words', wordsClass: 'w' }).words, ns = sw.length;
    tl.to({}, { duration: H }, 0);
    tl.to(car, { yPercent: 60, autoAlpha: 0, duration: 0.14, ease: 'sine.in' }, H + 0.06)
      .to(logoL.chars, { yPercent: -70, opacity: 0, duration: 0.12, stagger: { each: 0.006, from: 'start' }, ease: 'sine.in' }, H + 0.06)
      .to($$('.rv3'), { autoAlpha: 0, y: -14, duration: 0.1, stagger: 0.01, ease: 'sine.in' }, H + 0.06)
      .set(hero, { autoAlpha: 0 }, H + 0.22)
      .to($('.stx .lab'), { opacity: 1, duration: 0.05 }, H + 0.2)
      .fromTo(sw, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.24 / Math.max(1, ns - 1), ease: 'sine.out' }, H + 0.2)
      .to(sw, { opacity: 0, y: -18, duration: 0.04, stagger: 0.08 / Math.max(1, ns - 1), ease: 'sine.in' }, H + 0.56)
      .to($('.stx .lab'), { opacity: 0, duration: 0.05 }, H + 0.6)
      .to(G, { pa: 1, duration: 0.1, ease: 'sine.inOut' }, H + 0.64)
      .to(G, { fr: 1, duration: 0.12, ease: 'sine.inOut' }, H + 0.64)
      .to(G, { pb: 1, duration: 0.24, ease: 'aInOut' }, H + 0.74)
      .to({}, { duration: 0.02 }, H + 0.98);
    const st = ScrollTrigger.create({ trigger: pin, start: 'top top', end: 'bottom bottom', scrub: RMm ? true : 0.5, animation: tl, invalidateOnRefresh: true });
    geom();
    function enterStudio() { lenis.scrollTo(pin.offsetTop + pin.offsetHeight - innerHeight, { duration: RMm ? 0 : 2.4 }); }
    window.__lenis = lenis; // for tests

    return () => { st.kill(); tl.kill(); gsap.ticker.remove(tick); gsap.ticker.remove(raf); lenis.destroy(); mo.disconnect(); clearInterval(wawI); offP(); offR();
      removeEventListener('resize', onResize); removeEventListener('wheel', wheel); };
  }, []);

  return (
    <>
      <div id="ld2" aria-hidden="true">
        <div className="rows">{Array.from({ length: nRows }, (_, i) => <div key={i} className="row" />)}</div>
        <div className="word"><span className="base">anastasia</span><span className="fill" id="ld2Fill">anastasia</span></div>
        <div className="meta"><span>Loading the studio</span><span id="ld2Pct">000%</span></div>
      </div>
      <div id="i2" ref={root}>
        <div id="ld2-slot" />
        <div id="mask" aria-hidden="true"><i /><i /><i /><i /><b id="veil" /></div>
        <div className="pin2" id="pin2">
          <div className="stage">
            <section className="hero2" id="hero2"><div className="in">
              <div className="top3 rv3">
                <div><span>© 2026</span><span className="opt">Photography</span><span>Scroll to enter</span></div>
                <div><a href={INSTAGRAM} target="_blank" rel="noopener"><span className="u">Instagram</span></a><a href={`mailto:${MAILTO}`}><span className="u">Email</span></a></div>
              </div>
              <h1 className="wm" id="wm" aria-label="anastasia">anastasia</h1>
              <div className="side rv3"><h3>Photographer <em>Warsaw, PL</em></h3>
                <p>Portraits, editorial and fashion photography — film and digital. Real people, honest light and a little grain.</p>
                <ul><li><span>Portrait</span><span>01</span></li><li><span>Editorial</span><span>02</span></li><li><span>Fashion</span><span>03</span></li><li><span>Commissions</span><span>Open 2027</span></li></ul>
              </div>
              <div className="car" id="car">{COVERS.map(p => <div key={p.id} className="cd3"><img src={src(p, 960)} srcSet={srcSet(p)} sizes="(max-width: 760px) 62vw, 30vw" alt="" draggable="false" /><b>{p.caseT}</b></div>)}</div>
            </div></section>
            <div className="stx"><div className="lab"><span>01 / About</span><span>Warsaw, 52.23° N · <b id="wawT" style={{ fontWeight: 'inherit' }}>--:--</b> CET</span></div><p id="stxT">{STATEMENT}</p></div>
          </div>
          <div className="frame" id="frame"><div className="lab"><span>anastasia / studio</span><span>3D · live</span></div><i className="e h" /><i className="e h" /><i className="e v" /><i className="e v" /><i className="sq" /><i className="sq" /><i className="sq" /><i className="sq" /></div>
        </div>
      </div>
    </>
  );
}
