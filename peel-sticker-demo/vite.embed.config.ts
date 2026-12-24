import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// builds the PeelSticker into one ES module for the static portfolio: ../assets/peel-sticker.js
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: { entry: 'src/embed.tsx', formats: ['es'], fileName: () => 'peel-sticker.js' },
    outDir: '../assets', emptyOutDir: false, minify: true,
  },
})
