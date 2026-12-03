import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { ICO } from './icons.js';

/* inline SVG strings from icons.js, laid out as if the <svg> were a direct child */
export const Svg = ({ html, className }) => <span className={'svg' + (className ? ' ' + className : '')} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;

export const Lights = ({ onClose, onMin, onMax }) => (
  <div className="lights">
    <button className="l c" aria-label="Close" onClick={onClose}><Svg html={ICO.c} /></button>
    <button className="l m" aria-label="Minimize" onClick={onMin}><Svg html={ICO.m} /></button>
    <button className="l x" aria-label="Zoom" onClick={onMax}><Svg html={ICO.x} /></button>
  </div>
);

export function dockRect(act, k = 0.8) {
  const b = document.querySelector(`.dk[data-act="${act}"]`); if (!b || b.hidden) return null;
  const r = b.getBoundingClientRect(); if (!r.width) return null;
  return { left: r.left + r.width * (1 - k) / 2, top: r.top + r.height * (1 - k) / 2, width: r.width * k, height: r.height * k };
}
export function bounce(act) {
  const b = document.querySelector(`.dk[data-act="${act}"]`); if (!b || RM.matches) return;
  const h = b.offsetHeight * 0.55;
  gsap.timeline().to(b, { y: -h, duration: 0.21, ease: 'hopUp' }).to(b, { y: 0, duration: 0.21, ease: 'hopDown' })
    .to(b, { y: -h * 0.92, duration: 0.205, ease: 'hopUp' }).to(b, { y: 0, duration: 0.205, ease: 'hopDown', clearProps: 'transform' });
}
export function zoomFrom(el, rect) {
  if (RM.matches || !rect) return;
  const r = el.getBoundingClientRect();
  gsap.fromTo(el, { transformOrigin: '0 0', opacity: 0.3, x: rect.left - r.left, y: rect.top - r.top, scaleX: rect.width / r.width, scaleY: rect.height / r.height },
    { opacity: 1, x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.36, ease: 'zoomIn', clearProps: 'opacity,transform,transformOrigin' });
}
export function appear(el) {
  if (RM.matches) return;
  gsap.fromTo(el, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.2, ease: 'macIn', clearProps: 'opacity,transform' });
}
const mix = (a, b, t) => gsap.utils.interpolate(a, b, t);
/* the macOS genie: the window is cut into thin slices that each follow a bent path into the dock icon */
export function genie(el, target, reverse) {
  const layer = el.parentNode, r = el.getBoundingClientRect(), N = 44, h = r.height / N;
  const box = document.createElement('div'); box.className = 'genie';
  const tw = target.width, th = target.height, tcx = target.left + tw / 2;
  const tl = gsap.timeline();
  for (let i = 0; i < N; i++) {
    const s = document.createElement('div');
    Object.assign(s.style, { left: r.left + 'px', top: r.top + i * h + 'px', width: r.width + 'px', height: Math.ceil(h) + 1 + 'px' });
    const c = el.cloneNode(true); c.removeAttribute('id'); c.hidden = false; c.style.visibility = '';
    Object.assign(c.style, { left: '0px', top: -i * h + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 0, transform: 'none' });
    s.append(c); box.append(s);
    const v = i / (N - 1), sMid = Math.max(tw / r.width, 1 - 0.88 * Math.pow(v, 1.6));
    const k0 = { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 };
    const k1 = { x: mix(0, (tcx - r.width * sMid / 2) - r.left, Math.pow(v, 1.2)), y: mix(0, 40, v), scaleX: mix(1, sMid, Math.pow(v, 0.8)), scaleY: 1 };
    const k2 = { x: (tcx - tw / 2) - r.left, y: target.top + i * (th / N) - (r.top + i * h), scaleX: tw / r.width, scaleY: th / r.height, opacity: 0.5 };
    const kf = reverse ? { '0%': k2, '20%': { opacity: 1 }, '55%': k1, '100%': k0 } : { '0%': k0, '45%': k1, '80%': { opacity: 1 }, '100%': k2 };
    gsap.set(s, k0); if (reverse) gsap.set(s, k2);
    tl.to(s, { keyframes: { ...kf, easeEach: 'none' }, duration: 0.54, ease: 'genie' }, (reverse ? v : 1 - v) * 0.07);
  }
  layer.append(box);
  el.style.visibility = 'hidden';
  return tl.then(() => { box.remove(); el.style.visibility = ''; });
}
