import { createPortal } from 'react-dom';
import { TOUCH } from './lib/device.js';
import Intro from './intro/Intro.jsx';
import Stage from './stage/Stage.jsx';
import Mac from './os/Mac.jsx';
import Ios from './os/Ios.jsx';

/* one #mac element for the whole life of the page.
   Desktop: it starts on the 3D laptop's screen and becomes the page. Phones/tablets: no 3D — the intro hands straight over to it. */
const macEl = document.createElement('div');
macEl.id = 'mac';
macEl.setAttribute('aria-label', TOUCH ? 'Phone' : 'Desktop');
if (TOUCH) { macEl.className = 'ios'; macEl.style.visibility = 'hidden'; document.body.classList.add('phone'); document.body.appendChild(macEl); }
else macEl.className = 'inlid noicons';

export default function App({ engine }) {
  return (
    <>
      <Intro engine={engine} macEl={macEl} />
      {!TOUCH && <Stage engine={engine} macEl={macEl} />}
      {createPortal(TOUCH ? <Ios macEl={macEl} /> : <Mac />, macEl)}
    </>
  );
}
