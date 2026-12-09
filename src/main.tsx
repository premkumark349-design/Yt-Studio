/// <reference types="vite-plugin-pwa/client" />
import {registerSW} from 'virtual:pwa-register';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import LicenseGate from './license/LicenseGate';
import AdminApp from './license/AdminApp';
import './index.css';

// Register the PWA worker explicitly so installed Chrome apps check for and
// activate new deployments instead of remaining on an older cached bundle.
registerSW({immediate: true});

const isAdminRoute = window.location.pathname.replace(/\\/+$/, '') === '/admin';
createRoot(document.getElementById('root')!).render(isAdminRoute ? <AdminApp /> : <LicenseGate />);
