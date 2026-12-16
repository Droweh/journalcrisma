import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages sirve el sitio bajo /journalcrisma/; la misma ruta debe usarse en el manifiesto y el service worker (Fase 6).
export default defineConfig({
  base: '/journalcrisma/',
  plugins: [react()],
})
