import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from '@/ui/components/ErrorBoundary';
import { registerBuiltInWidgets } from '@/widgets';
import { App } from './App';
import './ui/styles/tokens.css';
import './ui/styles/base.css';
import './ui/styles/workspace.css';

registerBuiltInWidgets();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
