import { ExtractForm, SearchForm } from './forms'

export default function Home() {
  return (
    <main>
      <h1>Live web search with sources</h1>
      <p className="lead">
        Answers from the web as it is today, each with the page it came from, and any page as clean Markdown. Calls run on the
        server with your SpecStream key; the browser never sees it.
      </p>
      <h2>Search</h2>
      <SearchForm />
      <h2>Read a page</h2>
      <ExtractForm />
    </main>
  )
}
