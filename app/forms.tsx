'use client'

import { useActionState } from 'react'
import { extractAction, searchAction, type ExtractState, type SearchState } from './actions'

const firstSearch: SearchState = { q: '', answer: null, sources: [], priceUsd: null, tookMs: null, error: null }
const firstExtract: ExtractState = { url: '', page: null, error: null }

export function SearchForm() {
  const [state, action, pending] = useActionState(searchAction, firstSearch)
  return (
    <section>
      <form action={action} className="row">
        <input name="q" defaultValue={state.q} placeholder="Ask anything about the web as it is today" maxLength={2000} required aria-label="Question" />
        <select name="tier" aria-label="Search tier" defaultValue="fast">
          <option value="fast">Fast</option>
          <option value="default">Default</option>
        </select>
        <button disabled={pending}>{pending ? 'Searching' : 'Search'}</button>
      </form>
      {state.error && <p className="error">{state.error}</p>}
      {state.answer && (
        <p className="answer">
          <strong>{state.answer.value}</strong>
          {state.answer.href && (
            <>
              {' '}
              <a href={state.answer.href} target="_blank" rel="noopener noreferrer nofollow">
                source
              </a>
            </>
          )}
        </p>
      )}
      <ol className="sources">
        {state.sources.map((s, i) => (
          <li key={`${s.url}-${i}`}>
            {s.href ? (
              <a href={s.href} target="_blank" rel="noopener noreferrer nofollow">
                {s.title || s.url}
              </a>
            ) : (
              <span>{s.title || s.url}</span>
            )}
            <div className="meta">
              {s.site}
              {s.published ? ` · ${s.published.slice(0, 10)}` : ''}
              {s.cited ? ' · cited' : ''}
            </div>
            {s.snippet && <p>{s.snippet}</p>}
          </li>
        ))}
      </ol>
      {state.tookMs !== null && (
        <p className="meta">
          {state.sources.length} sources in {state.tookMs} ms
          {state.priceUsd !== null ? `, $${state.priceUsd.toFixed(4)}` : ''}
        </p>
      )}
    </section>
  )
}

export function ExtractForm() {
  const [state, action, pending] = useActionState(extractAction, firstExtract)
  return (
    <section>
      <form action={action} className="row">
        <input name="url" type="url" defaultValue={state.url} placeholder="https://example.com/any-page-or.pdf" required aria-label="Page address" />
        <button disabled={pending}>{pending ? 'Reading' : 'Read as Markdown'}</button>
      </form>
      {state.error && <p className="error">{state.error}</p>}
      {state.page && (
        <article>
          <h3>{state.page.title || state.page.url}</h3>
          <p className="meta">
            {state.page.status}
            {state.page.readFrom ? ` · read from ${state.page.readFrom}` : ''}
            {state.page.published ? ` · published ${state.page.published.slice(0, 10)}` : ''}
          </p>
          <pre>{state.page.text || 'No main text on this page.'}</pre>
        </article>
      )}
    </section>
  )
}
