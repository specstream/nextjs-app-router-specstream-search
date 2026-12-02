// npm test: runs the server module against a local stand-in for api.specstream.ai, so it needs no key and spends nothing.
// --conditions=react-server lets `server-only` load outside Next, as it does inside a server component.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'

type Seen = { path: string; auth: string; body: Record<string, unknown> }
const seen: Seen[] = []

const server = http.createServer((req, res) => {
  let raw = ''
  req.on('data', (chunk) => (raw += chunk))
  req.on('end', () => {
    const body = JSON.parse(raw || '{}') as Record<string, unknown>
    seen.push({ path: req.url ?? '', auth: req.headers.authorization ?? '', body })
    res.setHeader('Content-Type', 'application/json')
    if (req.headers.authorization === 'Bearer low-balance') {
      res.statusCode = 402
      return res.end(JSON.stringify({ error: { code: 'payment_required', message: 'Add credit.', details: {} } }))
    }
    if (req.url === '/v1/web-search') {
      if (body.q === 'nothing at all') return res.end(JSON.stringify({ data: { answer: null, sources: [], rows: [], took_ms: 410, price_usd: 0.001 } }))
      return res.end(
        JSON.stringify({
          data: {
            kind: 'fact',
            answer: { value: 'Paris', page: 'https://encyclopedia.example/france', sources: [] },
            sources: [
              { url: 'https://encyclopedia.example/france', title: 'France', site: 'encyclopedia.example', snippet: 'Capital: Paris', published: '2026-11-01', cited: true },
              { url: 'javascript:alert(1)', title: null, site: '', snippet: null },
            ],
            took_ms: 937,
            price_usd: 0.001,
          },
        }),
      )
    }
    if (req.url === '/v1/extract') {
      return res.end(
        JSON.stringify({
          data: {
            results: [{ url: 'https://example.com/', status: 'ok', title: 'Example Domain', text: '# Example Domain', published: null, read_from: 'live' }],
            price_usd: 0.0008,
          },
        }),
      )
    }
    res.statusCode = 404
    res.end(JSON.stringify({ error: { code: 'not_found', message: 'Not found', details: {} } }))
  })
})

let lib: typeof import('../lib/specstream.ts')
let links: typeof import('../lib/links.ts')

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  process.env.SPECSTREAM_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  process.env.SPECSTREAM_API_KEY = 'test-key'
  lib = await import('../lib/specstream.ts')
  links = await import('../lib/links.ts')
})
after(() => server.close())

test('web search posts the question on the fast tier with the key from the server environment', async () => {
  const found = await lib.webSearch('capital of France')
  assert.deepEqual(seen.at(-1), { path: '/v1/web-search', auth: 'Bearer test-key', body: { q: 'capital of France', speed: 'fast' } })
  assert.deepEqual(found.answer, { value: 'Paris', page: 'https://encyclopedia.example/france' })
  assert.equal(found.sources.length, 2)
  assert.equal(found.sources[1].title, '')
  assert.equal(found.sources[1].snippet, '')
  assert.equal(found.sources[1].published, null)
  assert.equal(found.tookMs, 937)
})

test('the default tier sends no speed, and no result is not an error', async () => {
  const found = await lib.webSearch('nothing at all', { fast: false })
  assert.deepEqual(seen.at(-1)?.body, { q: 'nothing at all' })
  assert.equal(found.answer, null)
  assert.deepEqual(found.sources, [])
})

test('extract reads Markdown and nullable fields', async () => {
  const [page] = await lib.extract(['https://example.com/'])
  assert.deepEqual(seen.at(-1)?.body, { urls: ['https://example.com/'], format: 'markdown' })
  assert.equal(page.text, '# Example Domain')
  assert.equal(page.published, null)
  assert.equal(page.readFrom, 'live')
})

test('a refused call raises with its status and code', async () => {
  process.env.SPECSTREAM_API_KEY = 'low-balance'
  await assert.rejects(lib.webSearch('q'), (e: InstanceType<typeof lib.SpecStreamError>) => e.status === 402 && e.code === 'payment_required')
  process.env.SPECSTREAM_API_KEY = ''
  await assert.rejects(lib.webSearch('q'), (e: InstanceType<typeof lib.SpecStreamError>) => e.code === 'missing_api_key')
  process.env.SPECSTREAM_API_KEY = 'test-key'
})

test('only http and https links become an href', () => {
  assert.equal(links.safeHref('javascript:alert(1)'), null)
  assert.equal(links.safeHref('not a url'), null)
  assert.equal(links.safeHref('https://example.com/a'), 'https://example.com/a')
})
