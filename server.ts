import * as http from 'node:http'
import { createRequestListener, type FetchHandler } from 'remix/node-fetch-server'

import { assets } from './app/assets.ts'
import { appConfig } from './app/config.ts'
import { closeUserStore, initUserStore } from './app/data/users.ts'
import { router } from './app/router.ts'

// Initialize owned resources before accepting traffic. Importing the router
// already validates the session secret (see app/session/index.ts) before listen.
initUserStore()

const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 44100
const hmrProxyPort = process.env.HMR_PROXY_PORT
  ? Number.parseInt(process.env.HMR_PROXY_PORT, 10)
  : null
const isHmr = process.env.REMIX_NODE_HMR === '1'

// With TRUST_PROXY enabled the adapter rewrites the request URL from trusted
// forwarded headers, so CSRF's same-origin check sees the client-facing HTTPS
// origin. The adapter-supplied client address is also the only value the rate
// limiter trusts; forwarded headers sent by clients are never read there.
const handle: FetchHandler = (request, client) => {
  request.headers.set('x-client-address', client.address)
  return router.fetch(request)
}

const server = http.createServer(
  createRequestListener(
    handle,
    { trustProxy: appConfig.trustProxy || isHmr },
  ),
)

server.listen(port, () => {
  if (isHmr) {
    import('remix/node-hmr/runtime').then((nodeHmr) => nodeHmr.emitServerReady())
  }

  console.log(`Server listening on http://localhost:${hmrProxyPort ?? port}`)
})

let shuttingDown = false

function shutdown() {
  if (shuttingDown) {
    return
  }

  shuttingDown = true
  server.close(() => {
    assets
      .close()
      .finally(() => closeUserStore())
      .finally(() => process.exit(0))
  })
  server.closeAllConnections()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
