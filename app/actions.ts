'use server'

// Server actions: they run on the server, read SPECSTREAM_API_KEY there, and return plain data to the page.
import { extract, SpecStreamError, webSearch, type Page } from '../lib/specstream'
import { safeHref } from '../lib/links'

export type ShownSource = {
  href: string | null
  url: string
  title: string
  site: string
  snippet: string
  published: string | null
  cited: boolean
}
export type SearchState = {
  q: string
  answer: { value: string; href: string | null } | null
  sources: ShownSource[]
  priceUsd: number | null
  tookMs: number | null
  error: string | null
}
export type ExtractState = { url: string; page: (Page & { href: string | null }) | null; error: string | null }

function explain(error: unknown): string {
  if (error instanceof SpecStreamError) {
    if (error.status === 402) return 'The SpecStream balance is too low for this call. Add credit at https://specstream.ai/workspace'
    if (error.status === 401) return 'SpecStream did not accept the key in SPECSTREAM_API_KEY.'
    return error.message
  }
  return 'SpecStream could not be reached. Try again.'
}

export async function searchAction(_: SearchState, form: FormData): Promise<SearchState> {
  const q = String(form.get('q') ?? '').trim().slice(0, 2000)
  const empty: SearchState = { q, answer: null, sources: [], priceUsd: null, tookMs: null, error: null }
  if (!q) return { ...empty, error: 'Ask a question.' }
  try {
    const found = await webSearch(q, { fast: form.get('tier') !== 'default' })
    return {
      ...empty,
      answer: found.answer ? { value: found.answer.value, href: safeHref(found.answer.page) } : null,
      sources: found.sources.map((s) => ({ ...s, href: safeHref(s.url) })),
      priceUsd: found.priceUsd,
      tookMs: found.tookMs,
    }
  } catch (error) {
    return { ...empty, error: explain(error) }
  }
}

export async function extractAction(_: ExtractState, form: FormData): Promise<ExtractState> {
  const url = String(form.get('url') ?? '').trim()
  if (!safeHref(url)) return { url, page: null, error: 'Paste a full http or https address.' }
  try {
    const [page] = await extract([url])
    if (!page) return { url, page: null, error: 'SpecStream returned no page.' }
    return { url, page: { ...page, href: safeHref(page.url) }, error: null }
  } catch (error) {
    return { url, page: null, error: explain(error) }
  }
}
