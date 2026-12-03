import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { useNotes, dismiss } from './notify.js';

function Note({ n }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const out = () => (RM.matches ? dismiss(n.id) : gsap.to(el, { x: 380, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: () => dismiss(n.id) }));
    el.onclick = out;
    if (RM.matches) { const t = setTimeout(out, 5000); return () => clearTimeout(t); }
    gsap.fromTo(el, { x: 380 }, { x: 0, duration: 0.5, ease: 'power3.out' });
    const d = gsap.delayedCall(5, out); return () => d.kill();
  }, []);
  return (
    <div className="ntf" role="status" ref={ref}>
      <span className="t mail"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 7 8.5 6.5L20.5 7" /></svg></span>
      <div><b>{n.app}</b>{n.text}</div>
    </div>
  );
}
export default function Notifications() { const list = useNotes(); return list.map(n => <Note key={n.id} n={n} />); }
