import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Sistema de avaliação de TCC — publicado em <HUB LABIC>/tcc.
// O build vai para public/tcc do HUB, servido pelo Next como arquivo estático.
export default defineConfig({
  base: '/tcc/',
  plugins: [react()],
  envPrefix: ['VITE_', 'TCC_'],
  css: { postcss: { plugins: [] } }, // não herdar o PostCSS/Tailwind do HUB
  build: { outDir: '../../public/tcc', emptyOutDir: true },
})
