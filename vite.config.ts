import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

// GitHub Pages sirve el sitio bajo /journalcrisma/; la misma ruta debe usarse en el manifiesto y el service worker (Fase 6).
// Línea base de compatibilidad (Paso 20): Safari 16.4+ (iOS/iPadOS) y Chrome 111+ (Android); fijada para que no cambie con Vite.
const COMPATIBILITY_TARGETS = ['chrome111', 'edge111', 'firefox114', 'safari16.4']

function listFiles(dir: string, base = ''): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  return entries.flatMap((entry) => {
    const relative = path.join(base, entry.name)
    return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative) : [relative]
  })
}

// Genera sw.js con la lista de archivos del build y una versión derivada de su contenido.
function serviceWorkerPlugin(): Plugin {
  let outDir = path.resolve('dist')
  let base = '/journalcrisma/'
  return {
    name: 'journalcrisma-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js')
      if (!fs.existsSync(swPath)) return
      const template = fs.readFileSync(swPath, 'utf8')
      if (!template.includes('__SW_VERSION__') || !template.includes('/* __SW_PRECACHE__ */ []')) {
        throw new Error('public/sw.js no tiene los marcadores de versión y precarga')
      }
      const hash = crypto.createHash('sha256').update(template)
      const urls: string[] = []
      const files = listFiles(outDir)
        .filter((relative) => relative !== 'sw.js')
        .sort()
      for (const relative of files) {
        hash.update(relative)
        hash.update(fs.readFileSync(path.join(outDir, relative)))
        urls.push(`${base}${relative.split(path.sep).join('/')}`)
      }
      const version = hash.digest('hex').slice(0, 12)
      const sw = template
        .replace('__SW_VERSION__', version)
        .replace('/* __SW_PRECACHE__ */ []', JSON.stringify(urls))
      fs.writeFileSync(swPath, sw)
    },
  }
}

export default defineConfig({
  base: '/journalcrisma/',
  plugins: [react(), serviceWorkerPlugin()],
  build: {
    target: COMPATIBILITY_TARGETS,
  },
})
