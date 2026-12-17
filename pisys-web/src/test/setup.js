import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom no implementa scrollTo: se silencia para que no ensucie la salida de los tests
window.scrollTo = () => {};

afterEach(() => {
  cleanup();
  try { sessionStorage.clear(); } catch { /* sin almacenamiento */ }
});
