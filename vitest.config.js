import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

export default mergeConfig(
  viteConfig({ mode: 'test' }),
  defineConfig({
    test: {
      include: ['tests/**/*.test.js'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'lcov'],
        include: ['src/**/*.js'],
        // Entry and wiring files; the logic they use is tested directly.
        exclude: ['src/main.js', 'src/router.js']
      }
    }
  })
)
