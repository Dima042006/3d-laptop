import { createRoot } from 'react-dom/client';
import './styles/mac.css';
import './styles/intro.css';
import { TOUCH } from './lib/device.js';
import App from './App.jsx';

// no top-level await: keeps the build working on older iPhones (Safari 14–16)
(TOUCH ? import('./three/phoneStage.js') : import('./three/room3d.js'))
  .then(m => createRoot(document.getElementById('root')).render(<App engine={m.default} />))
  .catch(err => {
    console.error(err);
    document.getElementById('root').innerHTML = '<p style="color:#ecece4;font:15px/1.5 system-ui;padding:24px">Couldn’t start the site on this browser. Please update Safari or try another browser.</p>';
  });
