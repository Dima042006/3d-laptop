import { createPortal } from 'react-dom';
import { TOUCH } from './lib/device.js';
import Intro from './intro/Intro.jsx';
import Stage from './stage/Stage.jsx';
import Mac from './os/Mac.jsx';
import Ios from './os/Ios.jsx';

/* one #mac element for the whole life of the page: it starts on the 3D screen and becomes the page itself */
const macEl = document.createElement('div');
macEl.id = 'mac'; macEl.className = 'inlid noicons';
macEl.setAttribute('aria-label', TOUCH ? 'Phone' : 'Desktop');

export default function App({ engine }) {
  if (TOUCH) { macEl.classList.add('ios'); document.body.classList.add('phone'); document.documentElement.style.setProperty('--iosr', engine.screenRadius().toFixed(1) + 'px'); }
  return (
    <>
      <Intro engine={engine} />
      <Stage engine={engine} macEl={macEl} />
      {createPortal(TOUCH ? <Ios macEl={macEl} /> : <Mac />, macEl)}
    </>
  );
}
