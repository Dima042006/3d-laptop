import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, TOUCH } from '../lib/device.js';
import { wm, deskRect } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { ICO } from '../os/icons.js';
import { notify } from '../os/notify.js';
import { MAILTO } from '../os/open.js';

// Put a form endpoint here (Formspree, Getform, your own API) to send straight from the page.
// Left empty, the letter is handed to the visitor's mail app, already filled in.
export const FORM_ENDPOINT = '';
export const SHOOTS = ['Portrait', 'Editorial', 'Fashion', 'Brand', 'Other'];

/* Mail: a contact form that looks like a new letter */
export default function Mail({ win }) {
  const [f, setF] = useState({ name: '', email: '', subject: '', when: '', msg: '' });
  const [kinds, setKinds] = useState([]);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const refs = { email: useRef(null), msg: useRef(null), name: useRef(null) }, root = useRef(null);
  const pre = win.props.pre;
  useEffect(() => { if (!pre) return; setF(x => ({ ...x, subject: pre.subject || x.subject, msg: pre.body || x.msg })); if (pre.shoot) setKinds([pre.shoot]); }, [pre?.n]);
  useEffect(() => { if (!TOUCH) setTimeout(() => refs.name.current?.focus({ preventScroll: true }), 260); }, []);
  useEffect(() => { wm.title(win.id, f.subject.trim() || 'New Message'); }, [f.subject]);
  const field = k => ({ value: f[k], onChange: e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: false }); }, className: err[k] ? 'err' : '' });
  const toggle = (k, el) => { setKinds(ks => ks.includes(k) ? ks.filter(x => x !== k) : [...ks, k]); if (!RM.matches) gsap.fromTo(el, { scale: 0.9 }, { scale: 1, duration: 0.3, ease: 'back.out(3)', clearProps: 'transform' }); };

  async function send() {
    const v = k => f[k].trim(), bad = [];
    if (!/^\S+@\S+\.\S+$/.test(v('email'))) bad.push('email');
    if (!v('msg')) bad.push('msg');
    if (bad.length) {
      setErr(Object.fromEntries(bad.map(k => [k, true])));
      bad.forEach(k => { const el = refs[k].current; if (!RM.matches) gsap.fromTo(el.closest('.mr') || el, { x: 0 }, { keyframes: { x: [-7, 7, -4, 4, 0] }, duration: 0.36, ease: 'none', clearProps: 'transform' }); });
      refs[bad[0]].current.focus(); return;
    }
    const subject = v('subject') || 'Photo shoot' + (kinds.length ? ' — ' + kinds.join(', ') : '');
    const body = [v('msg'), '', kinds.length ? 'Shoot: ' + kinds.join(', ') : '', v('when') ? 'When: ' + v('when') : '', '', (v('name') || '') + ' <' + v('email') + '>'].join('\n').replace(/\n{3,}/g, '\n\n').trim();
    setBusy(true);
    if (FORM_ENDPOINT) {
      let ok = false;
      try { const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: v('name'), email: v('email'), subject, message: body, _replyto: v('email') }) }); ok = r.ok; } catch (e) { /* offline */ }
      if (!ok) { setBusy(false); notify('Mail', 'The message didn’t go through. Try again, or write to ' + MAILTO + '.'); return; }
    }
    const el = root.current.closest('.win');
    if (!RM.matches) await gsap.timeline().to(el, { scale: 0.96, duration: 0.12, ease: 'power1.out' })
      .to(el, { x: innerWidth * 0.18, y: -deskRect().height * 0.75, scale: 0.22, rotation: -8, opacity: 0, duration: 0.5, ease: 'power3.in' });
    wm.remove(win.id);
    if (FORM_ENDPOINT) notify('Mail', 'Message sent. Anastasia usually replies within two working days.');
    else { location.href = 'mailto:' + MAILTO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); notify('Mail', 'Your letter is ready in your mail app — just press Send.'); }
  }
  return (
    <div className="main" ref={root}>
      <div className="tb" data-drag=""><button className="tbb snd" aria-label="Send" disabled={busy} onClick={send}><Svg html={ICO.send} /></button><div className="tb-ttl mt">{f.subject.trim() || 'New Message'}</div><span className="tb-sp" />
        <div className="grp"><button className="tbb" disabled aria-label="Attach"><Svg html={ICO.clip} /></button><button className="tbb" disabled aria-label="Format"><Svg html={ICO.aa} /></button></div></div>
      <form className="mf" noValidate autoComplete="on" onSubmit={e => e.preventDefault()} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}>
        <div className="mr"><label>To:</label><span className="tok">anastasia</span></div>
        <div className="mr"><label htmlFor={'mfN' + win.id}>From:</label><input id={'mfN' + win.id} ref={refs.name} autoComplete="name" placeholder="Your name" {...field('name')} /></div>
        <div className="mr"><label htmlFor={'mfE' + win.id}>Reply to:</label><input id={'mfE' + win.id} ref={refs.email} type="email" autoComplete="email" placeholder="you@example.com" required {...field('email')} /></div>
        <div className="mr"><label htmlFor={'mfS' + win.id}>Subject:</label><input id={'mfS' + win.id} placeholder="Photo shoot" {...field('subject')} /></div>
        <div className="mr chips"><label>Shoot:</label><div className="cg">{SHOOTS.map(k => <button key={k} type="button" className="chip" aria-pressed={kinds.includes(k)} onClick={e => toggle(k, e.currentTarget)}>{k}</button>)}</div></div>
        <div className="mr"><label htmlFor={'mfW' + win.id}>When:</label><input id={'mfW' + win.id} placeholder="Dates or month, city" {...field('when')} /></div>
        <textarea ref={refs.msg} aria-label="Message" placeholder="Hi Anastasia, …" required {...field('msg')} />
      </form>
    </div>
  );
}
