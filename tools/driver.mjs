// Shared browser capture. The only image source is the live, native WebGL canvas.
import { chromium } from 'playwright'
import { existsSync, mkdtempSync, mkdirSync, realpathSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { serve } from './serve.mjs'

const shell = join(
  homedir(),
  'Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell'
)
export async function withGame(run) {
  const exe = process.env.WILDS_CHROMIUM || (existsSync(shell) ? shell : null)
  if (exe && !/^chrome-headless-shell(\.exe)?$/.test(basename(realpathSync(exe)))) {
    throw Error('WILDS_CHROMIUM must point at a Playwright chrome-headless-shell executable')
  }
  const dir = join(homedir(), 'Scratch/codex/wilds-combat')
  mkdirSync(dir, { recursive: true })
  const temp = mkdtempSync(join(dir, 'playwright-'))
  const previous = process.env.TMPDIR
  process.env.TMPDIR = temp
  let server, browser
  try {
    server = await serve(0)
    const url = 'http://127.0.0.1:' + server.address().port
    browser = await chromium.launch({
      executablePath: exe || undefined,
      headless: true,
      env: process.env,
      args: [
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--enable-webgl',
        '--enable-precise-memory-info',
        ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      ],
    })
    const page = await browser.newPage({ viewport: { width: 960, height: 576 }, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.stack || e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    const open = async (query = '?lab=1') => {
      await page.goto(url + '/' + query)
      await page.waitForFunction(() => window.wilds, null, { timeout: 15000 })
    }
    try {
      await open()
      await run({ page, open, errors })
      const status = await page.evaluate(() => {
        const gl = document.querySelector('#world').getContext('webgl2')
        return gl && !gl.isContextLost() && !gl.getError()
      })
      if (!status) errors.push('Missing or unhealthy WebGL2 context')
      if (errors.length) throw Error('Browser checks failed')
    } finally {
      if (errors.length) console.error(errors.join('\n'))
    }
  } finally {
    try {
      await browser?.close()
    } finally {
      server?.close()
      if (previous == null) delete process.env.TMPDIR
      else process.env.TMPDIR = previous
      rmSync(temp, { recursive: true, force: true })
    }
  }
}

export const decode = (url) => Buffer.from(url.split(',')[1], 'base64')
export async function frame(page, options = {}) {
  const { src, state } = await page.evaluate((o) => {
    const g = window.wilds
    if (o.seed != null) g.reset(o.seed)
    if (o.place && g.jump(o.place) === false) throw Error('Unreachable location ' + o.place)
    if (o.day != null) g.day(o.day)
    if (o.view) g.view(o.view)
    if ('gallery' in o) g.gallery(o.gallery)
    if ('tour' in o) g.tour(o.tour)
    if (o.tick) g.tick(o.tick)
    if (o.pan) g.pan(...o.pan)
    g.render()
    const canvas = document.querySelector('#world')
    if (canvas.width !== 480 || canvas.height !== 288) throw Error('Unexpected art grid')
    if (!o.scale) return { src: canvas.toDataURL(), state: g.stats() }
    const copy = document.createElement('canvas')
    copy.width = canvas.width * o.scale
    copy.height = canvas.height * o.scale
    const ctx = copy.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas, 0, 0, copy.width, copy.height)
    return { src: copy.toDataURL(), state: g.stats() }
  }, options)
  return { png: decode(src), state }
}
