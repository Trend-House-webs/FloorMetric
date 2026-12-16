import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import { loadRouteRenderer } from './lib/routeChunks.ts';
import './index.css';

async function bootstrap() {
  const rootEl = document.getElementById('root')!;
  const initialPath = window.location.pathname;
  const initialRenderer = await loadRouteRenderer(initialPath);

  if (rootEl.hasChildNodes()) {
    hydrateRoot(rootEl, <App initialPath={initialPath} initialRenderer={initialRenderer} />);
  } else {
    createRoot(rootEl).render(<App initialPath={initialPath} initialRenderer={initialRenderer} />);
  }
}

bootstrap();
