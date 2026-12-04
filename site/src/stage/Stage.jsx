import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { bus } from '../lib/bus.js';
import { stage } from '../os/stage.js';
import { closeMenu } from '../os/menu.js';
import { openNotes, openFinder } from '../os/open.js';
import { WALL } from '../data/photos.js';

/* The 3D layer (the room on desktop, the lone phone on touch devices) and the hand-over to the desktop:
   the real UI sits on the device screen as a CSS3D layer, the camera flies in, and the same DOM becomes the page. */
export default function Stage({ engine, macEl }) {
  const scene = useRef(null), canvas = useRef(null), ring = useRef(null), cap = useRef(null), hint = useRef(null), tip = useRef(null), vig = useRef(null), grain = useRef(null);

  useEffect(() => {
    const R = engine, sc = scene.current;
    const offEl = document.createElement('div'); offEl.className = 'off';
    R.mountScreen(sc, offEl);
    R.attachMac(macEl, false); macEl.classList.add('inlid');
    const placeRing = () => { const p = R.screenPoint(); if (p) { ring.current.style.left = p.x + 'px'; ring.current.style.top = p.y + 'px'; } };
    const wake = on => { R.wake(on); macEl.classList.toggle('booted', on); macEl.classList.toggle('icons-in', on); };

    async function finishOpen() {
      R.detachMac(macEl);
      macEl.classList.remove('inlid', 'noicons');
      document.body.classList.add('on-mac');
      sc.hidden = true;
      stage.state = 'mac';
    }
    stage.sitDown = async after => {
      if (stage.state !== 'scene' || bus.locked) return;
      sc.style.cursor = '';
      stage.state = 'anim';
      cap.current.classList.add('gone'); ring.current.classList.add('gone'); sc.classList.add('going');
      grain.current.style.opacity = 0; vig.current.style.opacity = 0;
      if (RM.matches) wake(true); else await R.flyIn(wake);
      await finishOpen();
      if (typeof after === 'function') setTimeout(after, 120);
    };
    stage.standUp = async () => {
      if (stage.state !== 'mac') return;
      stage.state = 'anim';
      closeMenu();
      sc.hidden = false;
      R.attachMac(macEl, true); macEl.classList.add('inlid');
      document.body.classList.remove('on-mac');
      if (!RM.matches) await R.flyOut(wake); else wake(false);
      sc.classList.remove('going');
      grain.current.style.opacity = ''; vig.current.style.opacity = '';
      cap.current.classList.remove('gone'); ring.current.classList.remove('gone');
      placeRing();
      stage.state = 'scene';
      sc.focus({ preventScroll: true });
    };

    // desk props (room only): hover lifts them, notebooks open their app, pens spin
    const PROP_OPEN = { about: () => openNotes(), projects: () => openFinder() };
    let hovered = null;
    let mq = null, mraf = 0;
    const move = e => { mq = e; if (!mraf) mraf = requestAnimationFrame(() => { mraf = 0; moveNow(mq); }); };
    const moveNow = e => {
      if (stage.state !== 'scene' || bus.locked) return;
      const h = R.hit(e.clientX, e.clientY), id = h && h !== 'laptop' ? h : null;
      if (id !== hovered) { hovered = id; R.hoverProp(id); tip.current.textContent = id ? R.propLabel(id) : ''; tip.current.classList.toggle('on', !!id); }
      if (id) { tip.current.style.left = e.clientX + 'px'; tip.current.style.top = e.clientY + 'px'; }
      sc.style.cursor = h ? 'pointer' : '';
    };
    const leave = () => { hovered = null; R.hoverProp(null); tip.current.classList.remove('on'); };
    const click = e => {
      if (stage.state !== 'scene' || bus.locked) return;
      if (R.consumeDrag()) return;
      const h = e.detail ? R.hit(e.clientX, e.clientY) : null;
      if (h === 'pen' || h === 'pencil') { R.pokeProp(h); return; }
      if (PROP_OPEN[h]) { R.pokeProp(h); R.hoverProp(null); tip.current.classList.remove('on'); setTimeout(() => stage.sitDown(PROP_OPEN[h]), 350); return; }
      stage.sitDown();
    };
    const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stage.sitDown(); } };
    sc.addEventListener('pointermove', move); sc.addEventListener('pointerleave', leave); sc.addEventListener('click', click); sc.addEventListener('keydown', key);
    let rz; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { if (stage.state === 'scene') placeRing(); }, 120); };
    addEventListener('resize', onResize);

    R.init(canvas.current, WALL, p => { hint.current.textContent = 'Loading… ' + Math.round(p * 100) + '%'; bus.emit('progress', p); }).then(() => {
      bus.emit('ready');
      stage.state = 'scene';
      hint.current.textContent = TOUCH ? 'Tap the phone to open' : 'Click to open the laptop';
      placeRing(); ring.current.classList.remove('gone');
      R.onFrame(() => { if (stage.state === 'scene') placeRing(); });
      if (!RM.matches) gsap.fromTo(sc, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power1.out', clearProps: 'opacity' });
    }).catch(err => { console.error(err); hint.current.textContent = 'Couldn’t load the 3D scene'; bus.emit('ready'); });
    return () => { sc.removeEventListener('pointermove', move); sc.removeEventListener('pointerleave', leave); sc.removeEventListener('click', click); sc.removeEventListener('keydown', key); removeEventListener('resize', onResize); };
  }, []);

  return (
    <div id="scene" ref={scene} role="button" tabIndex={0} aria-label={TOUCH ? 'Open the phone with the portfolio' : 'Open the laptop with the portfolio'} className={TOUCH ? 'phone-stage' : ''}>
      <canvas id="gl" ref={canvas} aria-hidden="true" />
      <div className="vig" ref={vig} />
      <div className="grain" ref={grain} />
      <div className="ring gone" ref={ring} />
      <div className="prop-tip" ref={tip} />
      <div className="cap" ref={cap}><span className="cap-name">anastasia</span><span className="cap-hint" ref={hint}>Loading…</span></div>
    </div>
  );
}
