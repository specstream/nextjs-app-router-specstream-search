// SpecStream from the server only. `server-only` makes the build fail if a client component imports this file,
// so SPECSTREAM_API_KEY never reaches a browser bundle.
import 'server-only'

const API = process.env.SPECSTREAM_API_URL ?? 'https://api.specstream.ai'

export type Source = {
  url: string
  title: string
  site: string
  snippet: string
  published: string | null
  cited: boolean
}

export type SearchResult = {
  answer: { value: string; page: string } | null
  sources: Source[]
  priceUsd: number | null
  tookMs: number | null
}

export type Page = {
  url: string
  status: string
  title: string
  text: string
  published: string | null
  readFrom: string | null
}

export class SpecStreamError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

function key(): string {
  const value = process.env.SPECSTREAM_API_KEY ?? ''
  if (!value) throw new SpecStreamError(0, 'missing_api_key', 'Set SPECSTREAM_API_KEY in .env.local. Create a key under Agents & API at https://specstream.ai/workspace')
  return value
}

async function call(path: string, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json', 'User-Agent': 'specstream-nextjs-starter/1.0' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const reply = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown>; error?: { code?: string; message?: string } }
  if (!res.ok || !reply.data) {
    throw new SpecStreamError(res.status, reply.error?.code ?? 'error', reply.error?.message ?? `SpecStream answered ${res.status}`)
  }
  return reply.data
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '')
const textOrNull = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

/** POST /v1/web-search: ranked sources and, for a question with one answer, the answer with its page.
 * fast: $1 per 1,000 searches; otherwise the default search at $5 per 1,000. */
export async function webSearch(q: string, { fast = true }: { fast?: boolean } = {}): Promise<SearchResult> {
  const data = await call('/v1/web-search', { q, ...(fast ? { speed: 'fast' } : {}) })
  const answer = data.answer as { value?: unknown; page?: unknown } | null | undefined
  return {
    answer: answer && text(answer.value) ? { value: text(answer.value), page: text(answer.page) } : null,
    sources: ((data.sources as Record<string, unknown>[] | null) ?? []).map((s) => ({
      url: text(s.url),
      title: text(s.title),
      site: text(s.site),
      snippet: text(s.snippet),
      published: textOrNull(s.published),
      cited: s.cited === true,
    })),
    priceUsd: typeof data.price_usd === 'number' ? data.price_usd : null,
    tookMs: typeof data.took_ms === 'number' ? data.took_ms : null,
  }
}

/** POST /v1/extract: the main text of 1 to 20 pages as Markdown, $0.80 per 1,000 pages. */
export async function extract(urls: string[]): Promise<Page[]> {
  const data = await call('/v1/extract', { urls: urls.slice(0, 20), format: 'markdown' })
  return ((data.results as Record<string, unknown>[] | null) ?? []).map((p) => ({
    url: text(p.url),
    status: text(p.status),
    title: text(p.title),
    text: text(p.text),
    published: textOrNull(p.published),
    readFrom: textOrNull(p.read_from),
  }))
}
