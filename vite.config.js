import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  define: {
    // A constant, so a normal production build drops the mock data entirely.
    __AGENT_DESK_MOCK__: JSON.stringify(mode === 'development' || process.env.VITE_AGENT_DESK_MOCK === '1')
  }
}))
