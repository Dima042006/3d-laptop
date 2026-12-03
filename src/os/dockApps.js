import finder from '../assets/icons/finder.png';
import about from '../assets/icons/about.png';
import preview from '../assets/icons/preview.png';
import dark from '../assets/icons/dark.png';
import kf from '../assets/icons/kf.png';
import rec from '../assets/icons/rec.png';
import mail from '../assets/icons/mail.png';
import { DOCK_SVG } from './icons.js';
/* Dock icons & names — edit here */
export const DOCK = [
  { act: 'finder', tip: 'Cases', icon: finder },
  { act: 'about', tip: 'Notes & FAQ', icon: about },
  { act: 'preview', tip: 'Preview', icon: preview, onlyOpen: true },
  { act: 'dark', tip: 'Photoshop', icon: dark, cover: true, bg: '#001e36' },
  { act: 'kf', tip: 'After Effects', icon: kf, cover: true, bg: '#00005b' },
  { act: 'rec', tip: 'Music', icon: rec, cover: true, bg: '#fb3a52' },
  { act: 'mail', tip: 'Mail', icon: mail },
  { act: 'calc', tip: 'Price Calculator', svg: DOCK_SVG.calc, cls: 'calc' },
  { act: 'ig', tip: 'Instagram', svg: DOCK_SVG.cam, cls: 'cam', href: 'https://www.instagram.com/bychudy/' },
  { sep: true },
  { act: 'stand', tip: 'Close laptop', svg: DOCK_SVG.pwr, cls: 'pwr' }
];
export const appOfAct = { finder: 'finder', about: 'notes', preview: 'preview', dark: 'dark', kf: 'kf', rec: 'rec', mail: 'mail', calc: 'calc' };
