import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RM } from '../lib/device.js';
import { useMenu, closeMenu } from './menu.js';

/* the dropdown: items are [label, fn, shortcut, disabled, cls] or '-' */
export default function Menu() {
  const m = useMenu(), ref = useRef(null);
  const [hot, setHot] = useState(null);
  useLayoutEffect(() => {
    if (!m.items || !ref.current) return;
    ref.current.style.left = Math.max(4, Math.min(m.x, innerWidth - ref.current.offsetWidth - 6)) + 'px';
    ref.current.style.top = m.y + 'px';
    setHot(null);
  }, [m.items, m.x, m.y]);
  useEffect(() => {
    const down = e => { if (m.items && !e.target.closest('#dd') && !(m.anchor && m.anchor.contains(e.target)) && !e.target.closest('#menubar')) closeMenu(); };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [m.items, m.anchor]);
  if (!m.items) return <div className="dd" id="dd" role="menu" hidden />;
  const pick = (i, fn) => {
    if (RM.matches) { closeMenu(); fn && fn(); return; }
    setHot(i);
    setTimeout(() => ref.current?.querySelectorAll('button')[i]?.classList.add('blink'), 0);
    setTimeout(() => ref.current?.querySelectorAll('button')[i]?.classList.remove('blink'), 70);
    setTimeout(() => { closeMenu(true); fn && fn(); }, 140);
  };
  let bi = -1;
  return (
    <div className={'dd' + (m.fading ? ' fade' : '')} id="dd" role="menu" ref={ref}>
      {m.items.map((it, k) => {
        if (it === '-') return <hr key={k} />;
        const [label, fn, kb, dis, cls] = it, i = ++bi;
        return <button key={k} role="menuitem" className={[cls, hot === i ? 'hot' : ''].filter(Boolean).join(' ')} disabled={!!dis} onClick={() => pick(i, fn)}><span>{label}</span>{kb ? <kbd>{kb}</kbd> : null}</button>;
      })}
    </div>
  );
}
