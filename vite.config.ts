import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages sirve el sitio bajo /journalcrisma/; la misma ruta debe usarse en el manifiesto y el service worker (Fase 6).
// Línea base de compatibilidad (Paso 20): Safari 16.4+ (iOS/iPadOS) y Chrome 111+ (Android); fijada para que no cambie con Vite.
const COMPATIBILITY_TARGETS = ['chrome111', 'edge111', 'firefox114', 'safari16.4']

export default defineConfig({
  base: '/journalcrisma/',
  plugins: [react()],
  build: {
    target: COMPATIBILITY_TARGETS,
  },
})
