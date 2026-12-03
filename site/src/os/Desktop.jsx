import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CASES, src } from '../data/photos.js';
import { isMobileLayout } from '../lib/device.js';
import { openFinder } from './open.js';
import { useDesktopLayout } from './desktopLayout.js';

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* the desktop: one icon per case (opens the folder), scattered or in a grid, draggable, marquee-select */
export default function Desktop() {
  const desk = useRef(null), layout = useDesktopLayout();
  const [pos, setPos] = useState([]), [sel, setSel] = useState(new Set()), [scroll, setScroll] = useState(false), [marq, setMarq] = useState(null);
  const moved = useRef(false), drag = useRef(null), ptr = useRef('mouse');

  const doLayout = () => {
    const el = desk.current; if (!el || !el.clientWidth) return;
    const W = el.clientWidth, H = el.clientHeight, mobile = isMobileLayout(), n = CASES.length;
    const cw = mobile ? 90 : 116, ch = mobile ? 108 : 112, iw = mobile ? 80 : 96;
    const cols = Math.max(1, Math.floor((W - 16) / cw)), rows = Math.max(1, Math.floor((H - 8) / ch));
    const grid = mobile || layout.mode === 'grid' || cols * rows < n * 1.3;
    setScroll(grid && Math.ceil(n / cols) * ch > H);
    const off = (W - cols * cw) / 2 + (cw - iw) / 2;
    if (grid) { setPos(CASES.map((_, i) => ({ x: off + (i % cols) * cw, y: 10 + Math.floor(i / cols) * ch }))); return; }
    const r = rng(layout.seed), cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const dx = (x + 0.5) / cols - 0.5, dy = (y + 0.5) / rows - 0.45; cells.push({ x, y, k: Math.hypot(dx * 1.2, dy) + r() * 0.32 }); }
    cells.sort((a, b) => a.k - b.k);
    setPos(CASES.map((_, i) => ({ x: Math.round(off + cells[i].x * cw + (r() - 0.5) * 34), y: Math.round(6 + cells[i].y * ch + (r() - 0.5) * 22) })));
  };
  useLayoutEffect(() => { moved.current = false; doLayout(); }, [layout.n]);
  useEffect(() => {
    let t; const on = () => { clearTimeout(t); t = setTimeout(() => { if (!moved.current) doLayout(); }, 120); };
    addEventListener('resize', on); const ro = new ResizeObserver(on); ro.observe(desk.current);
    return () => { removeEventListener('resize', on); ro.disconnect(); };
  }, [layout]);

  const open = (ci, el) => openFinder({ sec: 'case:' + ci });
  const iconDown = (i, e) => {
    ptr.current = e.pointerType; if (e.button !== 0) return;
    setSel(new Set([i]));
    if (e.pointerType === 'touch' && scroll) return;
    drag.current = { i, pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos[i].x, oy: pos[i].y, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const iconMove = e => {
    const d = drag.current; if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.on && Math.hypot(dx, dy) > 5) d.on = true;
    if (d.on) {
      const el = desk.current, b = e.currentTarget;
      const x = Math.max(0, Math.min(el.clientWidth - b.offsetWidth, d.ox + dx)), y = Math.max(0, Math.min(el.scrollHeight - b.offsetHeight, d.oy + dy));
      setPos(p => p.map((q, k) => (k === d.i ? { x, y } : q))); moved.current = true;
    }
  };
  const iconUp = e => { const d = drag.current; if (d && e.pointerId === d.pid) { drag.current = { ...d, pid: null }; } };
  const iconClick = (i, e) => { if (drag.current?.on) { drag.current = null; return; } drag.current = null; if (e.detail === 0 || ptr.current !== 'mouse' || isMobileLayout()) open(i, e.currentTarget); };

  // marquee on the empty desk
  const deskDown = e => {
    if (e.target !== desk.current) return;
    setSel(new Set());
    if (e.button !== 0 || e.pointerType === 'touch') return;
    const r = desk.current.getBoundingClientRect();
    setMarq({ sx: e.clientX - r.left + desk.current.scrollLeft, sy: e.clientY - r.top + desk.current.scrollTop, L: 0, T: 0, W: 0, H: 0, pid: e.pointerId });
    desk.current.setPointerCapture(e.pointerId);
  };
  const deskMove = e => {
    if (!marq || e.pointerId !== marq.pid) return;
    const r = desk.current.getBoundingClientRect(), x = e.clientX - r.left + desk.current.scrollLeft, y = e.clientY - r.top + desk.current.scrollTop;
    const m = { ...marq, L: Math.min(marq.sx, x), T: Math.min(marq.sy, y), W: Math.abs(x - marq.sx), H: Math.abs(y - marq.sy) };
    setMarq(m);
    const icons = [...desk.current.querySelectorAll('.ic')];
    setSel(new Set(icons.map((b, i) => (b.offsetLeft < m.L + m.W && b.offsetLeft + b.offsetWidth > m.L && b.offsetTop < m.T + m.H && b.offsetTop + b.offsetHeight > m.T ? i : -1)).filter(i => i >= 0)));
  };
  return (
    <div id="desk" ref={desk} className={scroll ? 'scroll' : ''} onPointerDown={deskDown} onPointerMove={deskMove} onPointerUp={() => setMarq(null)} onPointerCancel={() => setMarq(null)}>
      {CASES.map((c, i) => (
        <button key={c.id} className={'ic' + (sel.has(i) ? ' sel' : '') + (drag.current?.i === i && drag.current?.on ? ' dragging' : '')} style={{ '--i': i, left: pos[i]?.x ?? -999, top: pos[i]?.y ?? -999 }} aria-label={`Open “${c.t}”`}
          onPointerDown={e => iconDown(i, e)} onPointerMove={iconMove} onPointerUp={iconUp} onPointerCancel={iconUp}
          onClick={e => iconClick(i, e)} onDoubleClick={e => { if (!drag.current?.on) open(i, e.currentTarget); }}>
          <span className="ic-img"><img alt="" src={src(c.photos[0], 480)} draggable="false" /></span><span className="ic-lbl">{c.t}</span>
        </button>
      ))}
      {marq ? <div className="marq" style={{ left: marq.L, top: marq.T, width: marq.W, height: marq.H }} /> : null}
    </div>
  );
}
