import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { openMail } from '../os/open.js';
import { SHOOTS } from './Mail.jsx';

// All prices in PLN — edit to your rates.
export const PRICE = {
  cur: 'PLN',
  shoot: { Portrait: 600, Editorial: 1200, Fashion: 1000, Brand: 1500 },
  hoursIncl: 1, hour: 250,
  photosIncl: 10, photo: 25, photoSteps: [10, 20, 40, 80],
  extras: { Film: 350, Studio: 300, 'Make-up': 400 },
  express: 0.3,
  loc: { Warsaw: 0, Poland: 300, Europe: 1500 }
};
const fmtN = n => Math.round(n).toLocaleString('en-US').replace(/,/g, ' ');
const quote = s => {
  let t = PRICE.shoot[s.type] + Math.max(0, s.hours - PRICE.hoursIncl) * PRICE.hour + Math.max(0, s.photos - PRICE.photosIncl) * PRICE.photo
    + s.extras.reduce((a, x) => a + PRICE.extras[x], 0) + PRICE.loc[s.loc];
  if (s.express) t *= 1 + PRICE.express;
  return Math.round(t / 10) * 10;
};
const line = s => [s.type, s.hours + ' h', s.photos + ' photos', ...s.extras, s.express ? 'Express' : '', s.loc].filter(Boolean).join(' · ');
const Key = ({ on, children, sub, ...p }) => <button className={'k' + (on ? ' on' : '')} {...p}>{children}{sub ? <small>{sub}</small> : null}</button>;

export default function Calculator() {
  const [s, setS] = useState({ type: 'Portrait', hours: 1, photos: 10, extras: [], express: false, loc: 'Warsaw' });
  const total = quote(s), cv = useRef(null), shown = useRef({ v: total }), first = useRef(true);
  useEffect(() => {
    if (first.current || RM.matches) { first.current = false; shown.current.v = total; cv.current.textContent = fmtN(total); return; }
    gsap.to(shown.current, { v: total, duration: 0.5, ease: 'power3.out', overwrite: true, onUpdate: () => { cv.current.textContent = fmtN(Math.round(shown.current.v / 10) * 10); } });
  }, [total]);
  const up = p => setS({ ...s, ...p });
  return (
    <div className="calc">
      <div className="cd" data-drag=""><div className="cx">{line(s)}</div><div className="ct"><span className="cv" ref={cv}>0</span><small>{PRICE.cur}</small></div><div className="cn">Estimate · the final price comes with the brief</div></div>
      <div className="ck">
        <div className="cl">Shoot</div><div className="crow">{Object.keys(PRICE.shoot).map(t => <Key key={t} on={s.type === t} sub={'from ' + fmtN(PRICE.shoot[t])} onClick={() => up({ type: t })}>{t}</Key>)}</div>
        <div className="cl">Hours on set</div><div className="crow"><button className="k op" aria-label="Fewer hours" onClick={() => up({ hours: Math.max(1, s.hours - 1) })}>−</button><span className="kv hv">{s.hours + (s.hours === 1 ? ' hour' : ' hours')}</span><button className="k op" aria-label="More hours" onClick={() => up({ hours: Math.min(10, s.hours + 1) })}>+</button></div>
        <div className="cl">Edited photos</div><div className="crow">{PRICE.photoSteps.map(n => <Key key={n} on={s.photos === n} onClick={() => up({ photos: n })}>{n}</Key>)}</div>
        <div className="cl">Extras</div><div className="crow">{Object.keys(PRICE.extras).map(x => <Key key={x} on={s.extras.includes(x)} sub={'+' + fmtN(PRICE.extras[x])} onClick={() => up({ extras: s.extras.includes(x) ? s.extras.filter(y => y !== x) : [...s.extras, x] })}>{x}</Key>)}
          <Key on={s.express} sub={'+' + Math.round(PRICE.express * 100) + '%'} onClick={() => up({ express: !s.express })}>Express</Key></div>
        <div className="cl">Location</div><div className="crow r3">{Object.keys(PRICE.loc).map(l => <Key key={l} on={s.loc === l} sub={PRICE.loc[l] ? '+' + fmtN(PRICE.loc[l]) : 'no fee'} onClick={() => up({ loc: l })}>{l}</Key>)}</div>
        <button className="k eq" onClick={() => openMail({ subject: 'Quote request — ' + s.type, shoot: SHOOTS.includes(s.type) ? s.type : '', body: `Hi Anastasia,\n\nI'd like to book a shoot:\n${line(s)}\nEstimate from the calculator: ${fmtN(total)} ${PRICE.cur}\n\nA few words about the idea: ` })}>= Request this quote</button>
      </div>
    </div>
  );
}
