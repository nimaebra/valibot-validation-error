import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { stripBase } from './lib/router';

const root = document.getElementById('root');
if (root) {
  const app = (
    <StrictMode>
      <App />
    </StrictMode>
  );
  // The 404 page also answers old URLs such as /playground/, so only hydrate matching markup.
  if (root.dataset.route === stripBase(window.location.pathname)) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
