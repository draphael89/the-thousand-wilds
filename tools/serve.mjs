import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, extname } from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
export async function serve(port = 4173) {
  const server = createServer(async (req, res) => {
    try {
      const page = new URL(req.url, 'http://localhost').pathname
      const path = resolve(root, '.' + (page === '/' ? '/index.html' : page))
      if (!path.startsWith(root) || !(path.startsWith(root + 'src/') || path === root + 'index.html')) throw Error()
      const body = await readFile(path)
      res.writeHead(200, {
        'Content-Type': extname(path) === '.js' ? 'text/javascript' : 'text/html',
        'Cache-Control': 'no-store',
      })
      res.end(body)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok))
  return server
}
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const s = await serve(Number(process.argv[2] || 4173))
  console.log('The Thousand Wilds · http://127.0.0.1:' + s.address().port)
}
