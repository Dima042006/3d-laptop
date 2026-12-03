import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from '../lib/gsap.js';
import { RM, isMobileLayout } from '../lib/device.js';
import { wm, useWM } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { ICO, SV, FOLDER_BACK, FOLDER_FRONT, TXT_IC } from '../os/icons.js';
import { CASES, PHOTOS, src, photoById } from '../data/photos.js';
import { openPreview, openCaseNote, openNotes, openCalc, openMail, openPhotoshop, openAfterEffects, openMusic, INSTAGRAM } from '../os/open.js';
import { showMenu } from '../os/menu.js';
import { desktopLayout } from '../os/desktopLayout.js';

const FolderIcon = ({ photos }) => (
  <span className="fold-ic">
    <Svg html={FOLDER_BACK} />
    {photos.slice(0, 3).map(p => <i key={p.id} style={{ backgroundImage: `url(${src(p, 480)})` }} />)}
    <Svg html={FOLDER_FRONT} />
  </span>
);
const secTitle = sec => sec === 'cases' ? ['Cases', ''] : sec.startsWith('case:') ? [CASES[+sec.slice(5)].t, 'Cases'] : [sec === 'recent' ? 'Recents' : 'All photos', ''];

export default function Finder({ win }) {
  const { recent } = useWM();
  const [nav, setNav] = useState({ hist: [win.props.sec || 'cases'], hi: 0 });
  const sec = nav.hist[nav.hi];
  const [view, setView] = useState('grid');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const body = useRef(null), input = useRef(null), lastSec = useRef(null), ptr = useRef('mouse');

  const go = (s, push = true) => setNav(n => {
    if (!push) return n;
    if (s === n.hist[n.hi]) return n;
    const hist = [...n.hist.slice(0, n.hi + 1), s]; return { hist, hi: hist.length - 1 };
  });
  // commands from outside (menus, dock, home screen)
  useEffect(() => { if (win.props.nav) go(win.props.nav.sec); }, [win.props.nav?.n]);
  useEffect(() => { if (win.props.view) setView(win.props.view.v); }, [win.props.view?.n]);
  useEffect(() => { if (win.props.search) { setSearchOpen(true); setTimeout(() => { input.current?.focus(); input.current?.select(); }, 30); } }, [win.props.search]);

  const items = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const photo = p => ({ id: 'p:' + p.id, kind: 'WebP image', size: `${p.w}×${p.h}`, name: p.t, photo: p, open: el => openPreview(p.id, el) });
    const folder = ci => ({ id: 'c' + ci, kind: 'Folder', size: CASES[ci].photos.length + ' items', name: CASES[ci].t, folder: CASES[ci].photos, open: () => go('case:' + ci) });
    if (sec === 'cases') {
      const fs = CASES.map((_, ci) => folder(ci)).filter(f => !ql || f.name.toLowerCase().includes(ql));
      return ql ? fs.concat(PHOTOS.filter(p => p.t.toLowerCase().includes(ql)).map(photo)) : fs;
    }
    if (sec.startsWith('case:')) {
      const ci = +sec.slice(5), c = CASES[ci];
      const list = [{ id: 't' + ci, kind: 'Plain text', size: '1 KB', name: 'Case notes.txt', txt: true, open: () => openCaseNote(ci) }, ...PHOTOS.filter(p => p.ci === ci).map(photo)];
      return ql ? list.filter(x => x.name.toLowerCase().includes(ql)) : list;
    }
    const list = sec === 'recent' ? recent.map(photoById).filter(Boolean) : PHOTOS;
    return list.filter(p => !ql || p.t.toLowerCase().includes(ql)).map(photo);
  }, [sec, q, recent]);

  const [ttl, sub] = secTitle(sec);
  useEffect(() => { wm.title(win.id, ttl); }, [ttl]);
  useLayoutEffect(() => {
    if (!RM.matches && lastSec.current !== sec && body.current) gsap.from(body.current.querySelectorAll('.fit,.flist tbody tr'), { opacity: 0, y: 6, duration: 0.26, stagger: 0.018, ease: 'power1.out', clearProps: 'opacity,transform' });
    lastSec.current = sec;
  }, [sec, view]);

  const nFold = items.filter(x => x.folder).length;
  const foot = sec === 'cases' && !q ? nFold + ' cases' : items.length + (items.length === 1 ? ' item' : ' items');
  const pick = (it, e) => { const el = e.currentTarget; it.open(el.querySelector('img,.fold-ic,.txt-ic')); };
  const itemProps = it => ({
    'data-id': it.id,
    onPointerDown: e => { ptr.current = e.pointerType; setSel(it.id); },
    onClick: e => { if (e.detail === 0 || ptr.current !== 'mouse' || isMobileLayout()) pick(it, e); },
    onDoubleClick: e => pick(it, e),
    onKeyDown: e => { if (e.key === 'Enter') pick(it, e); }
  });
  const big = it => it.folder ? <FolderIcon photos={it.folder} /> : it.txt ? <Svg html={TXT_IC} /> : <img alt="" src={src(it.photo, 480)} loading="lazy" />;
  const small = it => it.folder ? <span className="li f"><Svg html={ICO.folder} /></span> : it.txt ? <span className="li d"><Svg html={ICO.doc} /></span> : <img alt="" src={src(it.photo, 480)} loading="lazy" />;
  const sideSec = sec.startsWith('case:') ? 'cases' : sec;
  const SB = (s, icon, label) => <button className={'sb-i' + (sideSec === s ? ' on' : '')} onClick={() => go(s)}><Svg html={icon} />{label}</button>;
  const SO = (fn, icon, label) => <button className="sb-i" onClick={fn}><Svg html={icon} />{label}</button>;

  return (
    <div className="split">
      <aside className="sb" data-drag="">
        <div className="sb-h">Portfolio</div>
        {SB('cases', ICO.folder, 'Cases')}{SB('all', ICO.photos, 'All photos')}{SB('recent', ICO.clock, 'Recents')}
        <div className="sb-h">Open in</div>
        {SO(() => openPhotoshop(), SV('<circle cx="9" cy="9" r="6.4"/><path d="M9 2.6l2.8 5.2M15.4 9H9.6M12.2 14.6 9.2 9.6M5.8 14.6l3-5M2.6 9h5.8M5.8 3.4l3 5.2"/>', 18), 'Photoshop')}
        {SO(openAfterEffects, SV('<path d="M2.5 13.5h13"/><path d="M5.5 10.6 7.9 13l-2.4 2.4L3.1 13Z M12.5 3.6 14.9 6l-2.4 2.4L10.1 6Z"/>', 18), 'After Effects')}
        {SO(openMusic, SV('<circle cx="9" cy="9" r="6.6"/><circle cx="9" cy="9" r="2"/>', 18), 'Music')}
        <div className="sb-h">Studio</div>
        {SO(() => openNotes(), ICO.doc, 'About & FAQ')}{SO(openCalc, ICO.calc, 'Price Calculator')}
        <div className="sb-h">Contact</div>
        {SO(() => openMail(), ICO.mail, 'Mail')}
        <a className="sb-i" href={INSTAGRAM} target="_blank" rel="noopener"><Svg html={ICO.cam} />Instagram</a>
      </aside>
      <div className="main">
        <div className="tb" data-drag="">
          <div className="grp">
            <button className="tbb nb" aria-label="Back" disabled={nav.hi <= 0} onClick={() => setNav(n => ({ ...n, hi: Math.max(0, n.hi - 1) }))}><Svg html={ICO.back} /></button>
            <button className="tbb nf" aria-label="Forward" disabled={nav.hi >= nav.hist.length - 1} onClick={() => setNav(n => ({ ...n, hi: Math.min(n.hist.length - 1, n.hi + 1) }))}><Svg html={ICO.fwd} /></button>
          </div>
          <div className="tb-ttl ft">{ttl}{sub ? <small>{sub}</small> : null}</div><span className="tb-sp" />
          <div className="grp wide views">
            <button className="tbb pv-view" aria-label="View" onClick={e => showMenu(e.currentTarget, [
              ['as Icons', () => setView('grid'), '', false, view === 'grid' ? 'chk' : 'unchk'],
              ['as List', () => setView('list'), '', false, view === 'list' ? 'chk' : 'unchk']], 4)}><Svg html={(view === 'grid' ? ICO.grid : ICO.list) + ICO.dn} /></button>
            <button className="tbb pv-more" aria-label="Actions" onClick={e => showMenu(e.currentTarget, [
              ['Open selected', () => { const it = items.find(x => x.id === sel); if (it) it.open(); }, '', !items.some(x => x.id === sel)],
              '-', ['Arrange icons on desktop', () => desktopLayout('grid')], ['Scatter icons on desktop', () => desktopLayout('scatter')]], 4)}><Svg html={ICO.more + ICO.dn} /></button>
          </div>
          <div className="grp">
            <button className="tbb" disabled aria-label="Share"><Svg html={ICO.share} /></button>
            <button className="tbb" disabled aria-label="Tags"><Svg html={ICO.tag} /></button>
            <label className={'search' + (searchOpen ? ' open' : '')}>
              <button type="button" aria-label="Search" onClick={() => { setSearchOpen(true); input.current?.focus(); }}><Svg html={ICO.search} /></button>
              <input ref={input} type="search" placeholder="Search" aria-label="Search photos" value={q} onChange={e => setQ(e.target.value)}
                onBlur={() => { if (!q) setSearchOpen(false); }} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') { setQ(''); e.currentTarget.blur(); } }} />
            </label>
          </div>
        </div>
        <div className="body" ref={body} onPointerDown={e => { if (e.target === e.currentTarget || e.target.classList.contains('fgrid')) setSel(null); }}>
          {!items.length ? <div className="empty">{q ? 'Nothing found. Try another name.' : 'Photos you open will show up here.'}</div>
            : view === 'grid' ? (
              <div className={'fgrid' + (sec === 'cases' && !q ? ' cases' : '')}>
                {items.map(it => <button key={it.id} className={'fit' + (it.folder ? ' isf' : '') + (sel === it.id ? ' sel' : '')} {...itemProps(it)}><span className="th">{big(it)}</span><span className="nm">{it.name}</span></button>)}
              </div>
            ) : (
              <table className="flist"><thead><tr><th>Name</th><th>Kind</th><th>Size</th></tr></thead>
                <tbody>{items.map(it => <tr key={it.id} tabIndex={0} className={sel === it.id ? 'sel' : ''} {...itemProps(it)}><td>{small(it)}{it.name}</td><td className="k">{it.kind}</td><td className="k">{it.size}</td></tr>)}</tbody></table>
            )}
        </div>
        <div className="foot">{foot}</div>
      </div>
    </div>
  );
}
