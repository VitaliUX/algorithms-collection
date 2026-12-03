import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/jetbrains-mono/400.css';
import './styles.css';
import './features.css';
import './glass.css';
import App from './App.jsx';
import { applySettings, getSettings } from './lib/settings.js';
import { loadContent } from './lib/content-load.js';
import { registerOffline } from './lib/offline.js';

applySettings();
registerOffline();

// Algorithm content in another language loads before the first render, so
// the page never flashes English.
loadContent(getSettings().lang).finally(() =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
