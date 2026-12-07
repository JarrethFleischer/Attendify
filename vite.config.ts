import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = path.dirname(fileURLToPath(import.meta.url))
const mapboxDist = path.resolve(root, 'node_modules/mapbox-gl/dist')

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^mapbox-gl$/, replacement: path.join(mapboxDist, 'mapbox-gl.js') },
      { find: 'mapbox-gl/dist/mapbox-gl.css', replacement: path.join(mapboxDist, 'mapbox-gl.css') },
    ],
  },
})
