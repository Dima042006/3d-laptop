import { useLayoutEffect, useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { wm, deskRect, dockFor, BAR } from './wm.js';
import { Lights, appear, zoomFrom, genie, dockRect } from './ui.jsx';
import { APPS } from '../apps/index.js';

/* One window: position/size are applied imperatively (drag and the zoom tween never fight React),
   everything else comes from the store. */
export default function Window({ win, active }) {
  const ref = useRef(null);
  const App = APPS[win.app];

  // place / animate the frame
  useLayoutEffect(() => {
    const el = ref.current, r = win.rect, to = { left: r.x, top: r.y, width: r.w, height: r.h };
    if (win.rectAnim && !RM.matches) gsap.to(el, { ...to, duration: 0.34, ease: 'macIn', overwrite: 'auto' });
    else gsap.set(el, to);
  }, [win.rect]);

  // open
  useLayoutEffect(() => {
    const el = ref.current;
    if (win.from) zoomFrom(el, win.from); else appear(el);
    if (!TOUCH) el.focus({ preventScroll: true });
  }, []);

  // close
  useEffect(() => {
    if (!win.closing) return;
    const el = ref.current;
    if (RM.matches) { wm.remove(win.id); return; }
    gsap.to(el, { opacity: 0, scale: 0.94, duration: 0.16, ease: 'power1.in', onComplete: () => wm.remove(win.id) });
  }, [win.closing]);

  // minimise into the dock (genie) / restore
  const wasMin = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (win.min === wasMin.current) return;
    wasMin.current = win.min;
    const t = dockRect(dockFor(win.app));
    if (win.min) {
      if (RM.matches || !t) { el.hidden = true; return; }
      genie(el, t, false).then(() => { if (wm.find(win.id)?.min) el.hidden = true; });
    } else {
      el.hidden = false;
      if (!RM.matches && t) genie(el, t, true);
    }
  }, [win.min]);

  // drag by any [data-drag] bar; double-click a bar to zoom
  const drag = useRef(null);
  const onPointerDown = e => {
    wm.focus(win.id);
    const bar = e.target.closest('[data-drag]');
    if (!bar || e.target.closest('button,input,textarea,select,a,label') || e.button !== 0 || TOUCH) return;
    const el = ref.current;
    drag.current = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: el.offsetLeft, oy: el.offsetTop, bar };
    bar.setPointerCapture(e.pointerId);
  };
  const onPointerMove = e => {
    const d = drag.current; if (!d || e.pointerId !== d.pid) return;
    const el = ref.current, r = deskRect();
    const x = Math.max(-el.offsetWidth + 80, Math.min(innerWidth - 80, d.ox + e.clientX - d.sx));
    const y = Math.max(r.top, Math.min(r.bottom - BAR, d.oy + e.clientY - d.sy));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    wm.move(win.id, x, y);
  };
  const onPointerUp = () => { drag.current = null; };
  const onDoubleClick = e => { if (e.target.closest('[data-drag]') && !e.target.closest('button,input,a,label,.fit,tr')) wm.toggleMax(win.id); };

  return (
    <section ref={ref} className={`win ${win.cls}${active ? ' active' : ''}`} role="dialog" aria-label={win.title} tabIndex={-1}
      style={{ zIndex: win.z }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onDoubleClick={onDoubleClick}>
      <Lights onClose={() => wm.close(win.id)} onMin={() => wm.minimize(win.id)} onMax={() => wm.toggleMax(win.id)} />
      {App ? <App win={win} /> : null}
    </section>
  );
}
