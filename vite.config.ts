import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/** Used for canonical URLs until the real address is set in VITE_SITE_URL (see .env.example). */
const PLACEHOLDER_SITE_URL = 'https://flowboard.example'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // index.html reads %VITE_SITE_URL%. Give it a value (without a trailing slash) so the build never
  // outputs an empty URL, and warn when the placeholder is still in use for a production build.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = (env.VITE_SITE_URL || PLACEHOLDER_SITE_URL).replace(/\/+$/, '')
  process.env.VITE_SITE_URL = siteUrl
  if (mode === 'production' && siteUrl === PLACEHOLDER_SITE_URL) {
    console.warn(`\n[flowboard] VITE_SITE_URL is not set; canonical links use the placeholder ${PLACEHOLDER_SITE_URL}.\n`)
  }

  return {
    plugins: [react()],
  }
})
