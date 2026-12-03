import { useEffect } from 'react';
import { useWM, wm } from './wm.js';
import { WALL } from '../data/photos.js';
import { menuOpen, closeMenu } from './menu.js';
import { stage } from './stage.js';
import Window from './Window.jsx';
import MenuBar from './MenuBar.jsx';
import Menu from './Menu.jsx';
import Desktop from './Desktop.jsx';
import Dock from './Dock.jsx';
import Notifications from './Notifications.jsx';

/* the macOS-style desktop that lives on the laptop screen (and then becomes the site) */
export function Windows() {
  const { wins } = useWM(), act = wm.active();
  return <div id="wins">{wins.map(w => <Window key={w.id} win={w} active={act && act.id === w.id} />)}</div>;
}
export default function Mac() {
  useEffect(() => {
    const kd = e => {
      if (stage.state !== 'mac' || e.key !== 'Escape' || e.target.matches('input,textarea,select')) return;
      if (menuOpen()) return closeMenu();
      const w = wm.active(); if (w) wm.close(w.id); else stage.standUp();
    };
    let t; const rs = () => { clearTimeout(t); t = setTimeout(() => { if (stage.state === 'mac') wm.replaceAll(); }, 120); };
    document.addEventListener('keydown', kd); addEventListener('resize', rs);
    return () => { document.removeEventListener('keydown', kd); removeEventListener('resize', rs); };
  }, []);
  return <>
    <div id="wall" style={{ backgroundImage: `url(${WALL})` }} />
    <MenuBar />
    <Menu />
    <Desktop />
    <Windows />
    <Dock />
    <Notifications />
  </>;
}
