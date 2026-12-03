import { Svg } from '../os/ui.jsx';
import { ICO } from '../os/icons.js';
import { CASES, src } from '../data/photos.js';
import { openPreview, openFinder } from '../os/open.js';

/* TextEdit-style "Case notes.txt" for one series */
export default function CaseNotes({ win }) {
  const ci = win.props.ci, c = CASES[ci];
  return (
    <div className="main">
      <div className="tb" data-drag=""><div className="tb-ttl">Case notes.txt<small>{c.t}</small></div><span className="tb-sp" />
        <div className="grp"><button className="tbb op" aria-label="Open the folder" onClick={() => openFinder({ sec: 'case:' + ci })}><Svg html={ICO.folder} /></button></div></div>
      <div className="body te">
        <h2>{c.t}</h2>
        <dl><dt>Type</dt><dd>{c.kind}</dd><dt>Year</dt><dd>{c.year}</dd><dt>Frames</dt><dd>{c.photos.length}</dd></dl>
        <p>{c.txt}</p>
        <div className="strip">{c.photos.map(p => <button key={p.id} aria-label={p.t} onClick={e => openPreview(p.id, e.currentTarget.querySelector('img'))}><img alt="" src={src(p, 480)} loading="lazy" /></button>)}</div>
      </div>
    </div>
  );
}
