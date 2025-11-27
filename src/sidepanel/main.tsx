import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const globalAny = globalThis as { process?: { env?: Record<string, string> } };

// Minimal polyfill for process.env expected by some bundled deps
if (!globalAny.process) {
  globalAny.process = { env: { NODE_ENV: 'production' } };
} else if (!globalAny.process.env) {
  globalAny.process.env = { NODE_ENV: 'production' };
} else if (!globalAny.process.env.NODE_ENV) {
  globalAny.process.env.NODE_ENV = 'production';
}

const root = document.getElementById('root');

if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  console.error('Root element not found');
}
