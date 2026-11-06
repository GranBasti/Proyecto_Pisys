import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Limpia el DOM y el almacenamiento entre pruebas
afterEach(() => {
  cleanup();
  try { localStorage.clear(); sessionStorage.clear(); } catch { /* sin storage */ }
});
