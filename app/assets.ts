import { createAssetServer } from 'remix/assets'
import { loadConfig } from 'remix/cli'
import { componentHmr } from 'remix/component-hmr/assets'

const nodeEnv = process.env.NODE_ENV ?? 'development'
const isDevelopment = nodeEnv === 'development'
const isProduction = nodeEnv === 'production'
const isHmr = Boolean(isDevelopment && process.env.REMIX_NODE_HMR)

let config = await loadConfig(import.meta.dirname)
if (!config.assets) throw new Error('Missing assets configuration in remix.json')

export const assets = createAssetServer({
  ...config.assets,
  target: { chrome: '109', firefox: '115', safari: '16' },
  sourceMaps: isDevelopment ? 'external' : undefined,
  minify: !isDevelopment,
  fingerprint: isProduction,
  watch: isDevelopment,
  hmr: isHmr
    ? {
        channel: async () => (await import('remix/node-hmr/runtime')).createBrowserHmrChannel(),
        moduleImporter: 'remix/multiple-import-maps-polyfill',
      }
    : undefined,
  scripts: {
    define: { 'process.env.NODE_ENV': JSON.stringify(nodeEnv) },
    loaders: isHmr ? [componentHmr()] : undefined,
  },
  onError(error) {
    console.error('Asset compilation failed', error)
    return new Response('Internal Server Error', { status: 500 })
  },
})

const entry = 'app/actions/public/entry.ts'

export async function getMainScriptEntry() {
  return await assets.getScriptEntry(entry)
}
