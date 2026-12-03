import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM } from '../lib/device.js';
import { wm } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { ICO } from '../os/icons.js';
import { WALL } from '../data/photos.js';
import { openMail, openCalc, openFinder, MAILTO, INSTAGRAM } from '../os/open.js';
import { TOUCH } from '../lib/device.js';

const Go = ({ to, pri, children }) => <button className={'nbtn' + (pri ? ' pri' : '')} onClick={() => ({ mail: () => openMail(), calc: openCalc, cases: () => openFinder({ sec: 'cases' }) })[to]()}>{children}</button>;

/* About + FAQ, as notes. Edit the texts here. */
export const NOTES = [
  { id: 'about', pin: true, t: 'anastasia', pre: 'Photographer in Warsaw', body: <>
    <div className="av" style={{ backgroundImage: `url(${WALL})` }} />
    <h1>anastasia</h1>
    <p>Photographer based in Warsaw. Portraits, editorial and fashion photography — film and digital. Real people, honest light and a little grain.</p>
    <dl><dt>Mail</dt><dd><a href={`mailto:${MAILTO}`}>{MAILTO}</a></dd><dt>Instagram</dt><dd><a href={INSTAGRAM} target="_blank" rel="noopener">@bychudy</a></dd></dl>
    <div className="nbtns"><Go to="cases">Open cases</Go><Go to="calc">Price calculator</Go><Go to="mail" pri>Write to me</Go></div>
    <p className="help">{TOUCH ? 'Open Cases to see every series and its notes. Tap a photo to open it. Swipe up on the bar at the bottom to close an app.' : 'Open a case folder to see the series and its notes. Double-click any photo to open it in Preview. Esc closes a window; with no windows open it closes the laptop.'}</p>
  </> },
  { id: 'book', t: 'How do I book a shoot?', pre: 'Write a few lines about the idea', body: <>
    <h1>How do I book a shoot?</h1>
    <p>Write a few lines about the idea: what it is for, roughly when and where. I reply within two working days with available dates and a quote.</p>
    <p>A date is held once the deposit is paid.</p>
    <div className="nbtns"><Go to="mail" pri>Write a message</Go></div>
  </> },
  { id: 'incl', t: 'What’s included?', pre: 'Planning, the shoot, a set of edited photos', body: <>
    <h1>What’s included?</h1>
    <ul className="dash"><li>A short call to plan the shoot and the references</li><li>The shoot itself, with the time agreed</li><li>An online gallery with the selected frames</li><li>Edited photos in full resolution, plus versions for the web</li></ul>
    <p>Film, studio rental, make-up and travel are added on request — the calculator shows how each one changes the price.</p>
    <div className="nbtns"><Go to="calc">Open the calculator</Go></div>
  </> },
  { id: 'time', t: 'When will I get the photos?', pre: 'Preview in 48 hours, the set in 2 weeks', body: <>
    <h1>When will I get the photos?</h1>
    <p>A few previews arrive within 48 hours. The full edited set is ready within two weeks; film takes a little longer because of developing and scanning.</p>
    <p>Express delivery — the full set in 3 days — is available as an extra.</p>
  </> },
  { id: 'travel', t: 'Do you travel?', pre: 'Yes — Poland and Europe', body: <>
    <h1>Do you travel?</h1>
    <p>Yes. Shoots in Warsaw have no travel fee; elsewhere in Poland and in Europe travel and accommodation are added to the quote.</p>
  </> },
  { id: 'pay', t: 'Payment & deposit', pre: '30% deposit to hold the date', body: <>
    <h1>Payment &amp; deposit</h1>
    <p>A 30% deposit holds the date; the rest is paid before the photos are delivered. Invoices are issued for companies.</p>
    <p>If the date has to move, the deposit carries over to a new date.</p>
  </> },
  { id: 'rights', t: 'Can I use the photos commercially?', pre: 'Personal use is included, ads need a licence', body: <>
    <h1>Can I use the photos commercially?</h1>
    <p>Personal use and social media are always included. Covers, posters, advertising and press get a licence that depends on where and how long the photos will run — we agree it before the shoot.</p>
  </> },
  { id: 'prep', t: 'How to prepare', pre: 'A small checklist before the day', body: <>
    <h1>How to prepare</h1>
    <p>A small checklist for the day before:</p>
    <ul className="chk">{['Pick 3–5 reference pictures you like', 'Bring two or three outfits', 'Avoid big logos and very thin stripes', 'Sleep well — it shows', 'Bring the music you want on set'].map(t => <li key={t}><label><input type="checkbox" /> {t}</label></li>)}</ul>
  </> }
];
const fT = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

export default function Notes({ win }) {
  const [id, setId] = useState(win.props.note || 'about');
  const [mList, setMList] = useState(false);
  const nd = useRef(null), bodyRef = useRef(null), first = useRef(true);
  const now = useRef(new Date()).current;
  const date = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' }).format(now) + ' at ' + fT.format(now);
  const n = NOTES.find(x => x.id === id) || NOTES[0];
  const show = nid => { setId(nid); setMList(false); };
  useEffect(() => { if (win.props.nav) show(win.props.nav.note); }, [win.props.nav?.n]);
  useEffect(() => {
    wm.title(win.id, n.t);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    if (!first.current && !RM.matches && nd.current) gsap.fromTo(nd.current, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power1.out', clearProps: 'opacity,transform' });
    first.current = false;
  }, [id]);
  const item = x => <button key={x.id} className={'nl-i' + (x.id === id ? ' on' : '')} onClick={() => show(x.id)}><b>{x.t}</b><span><em>{fT.format(now)}</em>{x.pre}</span></button>;
  return (
    <div className={'split' + (mList ? ' m-list' : '')}>
      <aside className="nl" data-drag=""><div className="nl-h">Pinned</div>{NOTES.filter(x => x.pin).map(item)}<div className="nl-h">FAQ</div>{NOTES.filter(x => !x.pin).map(item)}</aside>
      <div className="main">
        <div className="tb" data-drag="">
          <button className="tbb nback" aria-label="All notes" onClick={() => setMList(true)}><Svg html={ICO.back} /><span>Notes</span></button><span className="tb-sp" />
          <div className="grp"><button className="tbb tbn" aria-label="Share" tabIndex={-1}><Svg html={ICO.share} /></button><button className="tbb tbn" aria-label="New note" tabIndex={-1}><Svg html={ICO.compose} /></button><button className="tbb" aria-label="Search" tabIndex={-1}><Svg html={ICO.search} /></button></div>
        </div>
        <div className="body" ref={bodyRef}><div className="nd" ref={nd}><div className="dt">{date}</div>{n.body}</div></div>
      </div>
    </div>
  );
}
