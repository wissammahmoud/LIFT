import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

/** Emits sw.js with the list of built files so the whole app works offline. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [
        './',
        './index.html',
        './manifest.webmanifest',
        './icon.svg',
        './icon-192.png',
        './icon-512.png',
        ...Object.keys(bundle)
          .filter((f) => !f.endsWith('.map') && f !== 'index.html')
          .map((f) => './' + f),
      ]
      const version = createHash('sha1').update(files.join('|')).digest('hex').slice(0, 10)
      const source = readFileSync('scripts/sw-template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  base: './',
  // Shown on the camera screen, so a screenshot says which version of the app is running.
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(5, 16).replace(/[-:T]/g, '')) },
  plugins: [react(), serviceWorker()],
  optimizeDeps: {
    include: [
      'react-native-body-highlighter/dist/assets/bodyFront',
      'react-native-body-highlighter/dist/assets/bodyBack',
      'react-native-body-highlighter/dist/assets/bodyFemaleFront',
      'react-native-body-highlighter/dist/assets/bodyFemaleBack',
    ],
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
})
