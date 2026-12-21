import { TOUCH } from '../../lib/device.js';
import * as table from './table.jsx';
import * as lines from './darkroom.jsx';
import * as dryroom from './dryroom.jsx';
import * as tray from './tray.jsx';
import * as catalog from './catalog.jsx';
import * as viewfinder from './viewfinder.jsx';
import * as wall from './wall.jsx';
import * as soft from './soft.jsx';
import * as pilot from './pilot.jsx';

/* versions of the case list — pick with ?v=soft | darkroom | index | tray | lines | iris | table | wall
   darkroom = the 3D room with drying lines on desktop; phones get the 2D lines (no 3D on phones) */
export const LISTS = { pilot, pilot3d: pilot, soft, darkroom: TOUCH ? lines : dryroom, index: catalog, tray, lines, iris: viewfinder, table, wall };
// the preloader that belongs with each list (override with ?pl=)
export const PAIR = { pilot: 'darkroom', pilot3d: 'darkroom', soft: 'soft', darkroom: 'darkroom', index: 'darkroom', tray: 'darkroom', lines: 'darkroom', iris: 'iris', table: 'iris', wall: 'film' };
export const pickList = () => {
  const q = new URLSearchParams(location.search).get('v');
  return LISTS[q] ? q : 'pilot';
};
