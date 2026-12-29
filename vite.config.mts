// Plugins
import vue from '@vitejs/plugin-vue'
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

// Utilities
import { defineConfig, type Plugin } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// Strip legacy .eot/.woff/.ttf declarations from @mdi/font CSS before Vite's
// asset resolver runs so only the modern .woff2 font is bundled into dist/.
function mdiWoff2Only(): Plugin {
  const mdiCssRe = /@mdi[/\\]font[/\\]css[/\\]materialdesignicons(?:\.min)?\.css(?:$|\?)/
  const fontFaceRe = /@font-face\s*\{[^}]*\}/
  const woff2UrlRe = /url\((["']?)([^"')]+\.woff2(?:\?[^"')]+)?)\1\)\s*format\((["']?)woff2\3\)/
  return {
    name: 'mdi-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!mdiCssRe.test(id)) return null
      const rewritten = code.replace(fontFaceRe, (block) => {
        const woff2 = block.match(woff2UrlRe)
        if (!woff2) return block
        return [
          '@font-face {',
          '  font-family: "Material Design Icons";',
          `  src: url("${woff2[2]}") format("woff2");`,
          '  font-weight: normal;',
          '  font-style: normal;',
          '}',
        ].join('\n')
      })
      return { code: rewritten, map: null }
    },
  }
}

import { sanitizeOutputFileName } from './src/plugins/outputFileName.mts'

export default defineConfig({
  base: '',
  plugins: [
    mdiWoff2Only(),
    vue({
      template: { transformAssetUrls },
    }),
    vuetify({
      autoImport: true,
    }),
  ],
  build: {
    manifest: false,
    outDir: 'dist',
    chunkSizeWarningLimit: 2500,
    rolldownOptions: {
      output: {
        sanitizeFileName: sanitizeOutputFileName,
        entryFileNames: 'assets/index-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.names.some(name => name.endsWith('.css'))) {
            return 'assets/[name]-[hash].css'
          }
          return 'assets/[name][extname]'
        },
        codeSplitting: {
          groups: [
            { name: 'vue-vendor', test: /node_modules\/(vue|@vue|vue-router|pinia|vue-i18n|@intlify|notivue|axios)\// },
            { name: 'vuetify', test: /node_modules\/vuetify\// },
            { name: 'charts', test: /node_modules\/(chart\.js|vue-chartjs)\// },
            { name: 'datetime', test: /node_modules\/(vue3-persian-datetime-picker|moment|moment-jalaali)\// },
            { name: 'yaml', test: /node_modules\/yaml\// },
          ],
        },
      },
    },
  },
  define: { 'process.env': {} },
  optimizeDeps: {
    exclude: ['vue-i18n'],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: ['.js', '.json', '.jsx', '.mjs', '.ts', '.tsx', '.vue'],
  },
  server: {
    port: 3000,
    proxy: {
      '/app/api': {
        target: 'http://localhost:2095',
        changeOrigin: false,
      },
    },
  }
})
