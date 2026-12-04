# Next.js App Router starter: live web search with sources, and any page as Markdown

A Next.js 16 App Router app that asks [SpecStream](https://specstream.ai/search-api?src=gh-nextjs), the live web data engine, from server actions. Type a question and get the answer with the page it came from and the ranked sources; paste an address and get the page's main text as clean Markdown. Your API key stays on the server: the module that reads it imports `server-only`, so the build fails if a client component ever imports it, and the browser bundle holds neither the key nor the API address.

SpecStream is first on WideSearch and 99 on SimpleQA Verified ([benchmarks](https://specstream.ai/benchmarks)). Its fast tier answers at a 937 ms median over 6,548 live calls in the 7 days to December 1, 2026.

## Run

```bash
git clone https://github.com/specstream/nextjs-app-router-specstream-search
cd nextjs-app-router-specstream-search
npm install
cp .env.example .env.local        # put your key in it: SPECSTREAM_API_KEY=...
npm run dev                       # http://localhost:3000
```

Get a key under Agents & API at [specstream.ai/workspace](https://specstream.ai/workspace). New accounts get $2 of free credit, which is 2,000 fast searches, with no card. Keep the variable name as it is: a `NEXT_PUBLIC_` prefix would ship it to every browser.

## How it works

| File | What it does |
|---|---|
| [`lib/specstream.ts`](lib/specstream.ts) | `webSearch(q)` and `extract(urls)`, with the key from `process.env`. `import 'server-only'` keeps it out of client code. |
| [`app/actions.ts`](app/actions.ts) | `'use server'` actions that check the input, call the module and return plain data. Every link is checked to be `http` or `https` before it reaches an `href`. |
| [`app/forms.tsx`](app/forms.tsx) | The two forms, with `useActionState` for pending, error and result states. |
| [`lib/links.ts`](lib/links.ts) | `safeHref`: a result whose address is `javascript:` or not a URL is shown as text, never as a link. |

```ts
import { webSearch, extract } from '@/lib/specstream'   // server code only

const { answer, sources } = await webSearch('When does the EU AI Act apply to general purpose models?')
// answer: { value, page } when the pages print one; sources: [{ url, title, site, snippet, published, cited }]

const [page] = await extract(['https://example.com/report.pdf'])
// page: { url, status, title, text (Markdown), published, readFrom }
```

The same calls work in a Route Handler (`app/api/.../route.ts`) or a Server Component. `webSearch` sends `POST /v1/web-search` so the question stays out of URL logs.

## Prices

| | Price |
|---|---|
| Fast search, up to 10 results (`speed: 'fast'`, this starter's default) | $1 per 1,000 searches |
| Default search | $5 per 1,000 searches |
| Extract API, any page or PDF as Markdown | $0.80 per 1,000 pages |
| Free credit on sign up | $2, which is 2,000 fast searches, no card |
| [Monthly Pro Pass](https://specstream.ai/v1/billing/credit-plans/checkout?plan=starter) | $49 a month: 5,000 ready list rows a month and $49 of API credit |

## Check

```bash
npm run typecheck                 # tsc, strict
npm test                          # the server module against a local stand-in: no key, no spend
npm run build                     # next build
npm run check:live                # both live routes answer 402 without a key: no search runs, nothing is spent
```

```
POST /v1/web-search  402 without a key: SpecStream Web Search
POST /v1/extract     402 without a key: SpecStream URL to Markdown
Both routes answer. Put SPECSTREAM_API_KEY in .env.local and run npm run dev.
```

Tested with Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 and Node 22.23.5. The tests cover a null title and snippet, a search with no results, a `javascript:` result address, a 402 and a missing key.

## Deploy

On Vercel, Netlify or your own Node host, set `SPECSTREAM_API_KEY` as a server environment variable and deploy as any Next.js app. Give the key only the spending limit the app needs, under Agents & API.

## Links

* Search API: [specstream.ai/search-api](https://specstream.ai/search-api)
* Extract API: [specstream.ai/extract-api](https://specstream.ai/extract-api)
* API docs: [specstream.ai/docs/api](https://specstream.ai/docs/api)
* Prices: [specstream.ai/pricing](https://specstream.ai/pricing)

## Related data and plans

* Side by side: [SerpApi alternative](https://specstream.ai/alternatives/serpapi), [Exa alternative](https://specstream.ai/alternatives/exa), [Tavily alternative](https://specstream.ai/alternatives/tavily), [Firecrawl alternative](https://specstream.ai/alternatives/firecrawl)
* Open samples with DOIs: [SpecStream tools](https://zenodo.org/records/23904369) and [Open Web Authority 100K](https://zenodo.org/records/24798026)
* API reference, quickstarts and the MCP server: [specstream.ai/docs](https://specstream.ai/docs)
* Every request ready to run in Postman: [SpecStream API collection](https://www.postman.com/specstream-9463290/specstream/collection/b1o0cmn/specstream-api)
* Ready datasets searched in plain words: [dataset finder](https://specstream.ai/tools/dataset-finder)
* Current offers: [specstream.ai/deals](https://specstream.ai/deals)
* Monthly plans: Starter $49, Growth $199 and Scale $499, each fee paid back as API credit; Enterprise from $2,500 a month. Every new account starts with $2 of credit, no card: [specstream.ai/pricing](https://specstream.ai/pricing)

## License

MIT
