import * as table from './table.jsx';
import * as lines from './darkroom.jsx';
import * as tray from './tray.jsx';
import * as viewfinder from './viewfinder.jsx';
import * as wall from './wall.jsx';

/* versions of the case list — pick with ?v=darkroom | lines | iris | table | wall */
export const LISTS = { darkroom: tray, lines, iris: viewfinder, table, wall };
// the preloader that belongs with each list (override with ?pl=)
export const PAIR = { darkroom: 'darkroom', lines: 'darkroom', iris: 'iris', table: 'iris', wall: 'film' };
export const pickList = () => {
  const q = new URLSearchParams(location.search).get('v');
  return LISTS[q] ? q : 'darkroom';
};
