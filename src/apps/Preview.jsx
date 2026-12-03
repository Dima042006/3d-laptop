import { useEffect, useRef } from 'react';
import { wm } from '../os/wm.js';
import { Svg } from '../os/ui.jsx';
import { ICO } from '../os/icons.js';
import { PHOTOS, CASES, photoById, src, srcSet } from '../data/photos.js';
import { previewSize } from '../os/open.js';

/* Preview: one photo, stepping through its series */
export default function Preview({ win }) {
  const p = photoById(win.props.pid), c = CASES[p.ci], ref = useRef(null);
  const step = d => {
    const list = PHOTOS.filter(x => x.ci === p.ci);
    let i = p.i;
    for (let n = 0; n < list.length; n++) { i = (i + d + list.length) % list.length; if (!wm.byKey('p:' + list[i].id)) break; }
    const np = list[i];
    wm.addRecent(np.id);
    wm.update(win.id, { key: 'p:' + np.id, props: { pid: np.id } });
    const s = previewSize(np); wm.resize(win.id, s.w, s.h);
  };
  useEffect(() => { wm.title(win.id, p.t); }, [p.id]);
  useEffect(() => {
    const el = ref.current.closest('.win');
    const k = e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
    el.addEventListener('keydown', k); return () => el.removeEventListener('keydown', k);
  });
  return (
    <div className="main" ref={ref}>
      <div className="tb" data-drag="">
        <div className="tb-ttl"><span className="pt">{p.t}</span><small className="pc">{`${p.i + 1} of ${c.photos.length} · ${c.t}`}</small></div><span className="tb-sp" />
        <div className="grp"><button className="tbb" aria-label="Previous photo" onClick={() => step(-1)}><Svg html={ICO.back} /></button><button className="tbb" aria-label="Next photo" onClick={() => step(1)}><Svg html={ICO.fwd} /></button></div>
        <div className="grp"><button className="tbb" disabled aria-label="Info"><Svg html={ICO.info} /></button><button className="tbb" disabled aria-label="Zoom in"><Svg html={ICO.zoomin} /></button><button className="tbb" disabled aria-label="Share"><Svg html={ICO.share} /></button></div>
      </div>
      <div className="pv">
        <img key={p.id} alt={p.t} src={src(p, 960)} srcSet={srcSet(p)} sizes="(max-width: 640px) 100vw, 70vw" style={{ backgroundImage: `url(${p.blur})`, backgroundSize: 'cover' }} />
      </div>
    </div>
  );
}
