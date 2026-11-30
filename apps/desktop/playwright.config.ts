import { defineConfig } from '@playwright/test';

// Recorridos de pantallas en el navegador con el IPC simulado (convenciones.md, «Pruebas»).
export default defineConfig({
  testDir: 'e2e',
  // El guion de comparación con el Figma solo avisa y va aparte (playwright.comparar.config.ts, F6-03).
  testIgnore: 'comparacion.spec.ts',
  // RD-198: las pruebas de geometría miden 1:1 contra el Figma, así que el servidor arranca sin escala del marco.
  webServer: { command: 'pnpm dev', port: 1420, reuseExistingServer: true, env: { VITE_SIN_ESCALA: '1' } },
  use: { baseURL: 'http://localhost:1420' },
});
