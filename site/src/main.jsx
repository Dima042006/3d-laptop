import { createRoot } from 'react-dom/client';
import './styles/mac.css';
import './styles/intro.css';
import { TOUCH } from './lib/device.js';
import App from './App.jsx';

const engine = (await (TOUCH ? import('./three/phoneStage.js') : import('./three/room3d.js'))).default;
createRoot(document.getElementById('root')).render(<App engine={engine} />);
