// npm run check:live: the two routes this starter calls answer live. Spends nothing: with no key,
// SpecStream answers 402 with its pay per call terms (x402) and runs no search and reads no page.
const API = 'https://api.specstream.ai'
const calls = [
  ['POST /v1/web-search', `${API}/v1/web-search`, { q: 'capital of France', speed: 'fast' }],
  ['POST /v1/extract', `${API}/v1/extract`, { urls: ['https://example.com/'], format: 'markdown' }],
]
for (const [label, url, body] of calls) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const reply = await res.json().catch(() => ({}))
  if (res.status !== 402 || !reply.x402Version) throw new Error(`${label} answered ${res.status}: ${JSON.stringify(reply).slice(0, 200)}`)
  console.log(`${label.padEnd(20)} 402 without a key: ${reply.resource?.serviceName ?? ''}`)
}
console.log('Both routes answer. Put SPECSTREAM_API_KEY in .env.local and run npm run dev.')
