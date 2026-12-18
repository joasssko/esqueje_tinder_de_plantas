import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { startAnalytics } from './lib/analytics.js';
import { applyTheme } from './lib/theme.svelte.js';

applyTheme();

// Service worker solo para avisos push. Requiere HTTPS (o localhost).
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

startAnalytics();

export default mount(App, { target: document.getElementById('app') });
