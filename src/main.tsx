/// <reference types="vite-plugin-pwa/client" />
import {registerSW} from 'virtual:pwa-register';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register the PWA worker explicitly so installed Chrome apps check for and
// activate new deployments instead of remaining on an older cached bundle.
registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(<App />);
