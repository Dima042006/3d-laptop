import { createRoot } from 'react-dom/client';
import './styles/mac.css';
import './styles/intro.css';
import { TOUCH } from './lib/device.js';
import App from './App.jsx';

const mount = engine => createRoot(document.getElementById('root')).render(<App engine={engine} />);
const fail = err => {
  console.error(err);
  document.getElementById('root').innerHTML = '<p style="color:#ecece4;font:15px/1.5 system-ui;padding:24px">Couldn’t start the site on this browser. Please update Safari or try another browser.</p>';
};
// phones and tablets get no 3D at all; desktop loads the room (no top-level await: keeps older Safari happy)
if (TOUCH) { try { mount(null); } catch (e) { fail(e); } }
else import('./three/room3d.js').then(m => mount(m.default)).catch(fail);
