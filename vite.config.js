import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ─── DEPLOYMENT TARGET ────────────────────────────────────────────────────────
// Vercel / Netlify: leave base as '/'  (default, no change needed)
// GitHub Pages:     set base to '/up-and-add-em/' (your repo name)
// ─────────────────────────────────────────────────────────────────────────────
const GITHUB_PAGES_REPO_NAME = '' // e.g. 'up-and-add-em' — leave empty for Vercel/Netlify

export default defineConfig({
  plugins: [react()],
  base: GITHUB_PAGES_REPO_NAME ? `/${GITHUB_PAGES_REPO_NAME}/` : '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
