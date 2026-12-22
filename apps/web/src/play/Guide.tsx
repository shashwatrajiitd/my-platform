import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'
import { catalog } from './catalog'
import notes from './notes.json'

export default function Guide({ index, close, query }: { index: number; close: () => void; query: string }) {
  const modal = useRef<HTMLDialogElement>(null)
  const entry = catalog[index]
  const [search, set] = useState(query)
  const [effects, filter] = useState(false)
  const q = search.trim().toLowerCase()
  const matched = catalog.flatMap((item, i) => {
    if (entry && index !== i) return []
    const list = effects ? item.effects : item.techniques
    const titles = list.map((title, j) => ({ title, note: effects ? item.hint : notes[i]?.[j] }))
    const matches = titles.filter((d) =>
      [
        item.name,
        item.topic,
        item.tools,
        ...(effects ? [] : item.effects),
        d.title,
        effects ? undefined : d.note,
      ].some((s) => s?.toLowerCase().includes(q)),
    )
    return matches.length || (item.tools?.toLowerCase().includes(q) && !effects) ? [{ item, matches }] : []
  })
  useEffect(() => {
    const d = modal.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={'pg-guide' + (!entry ? ' index-guide' : '')}
      aria-label={entry ? 'Field notes' : 'Concept index'}
      ref={modal}
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close()
      }}
    >
      <div>
        <div className="guide-cap">
          <button className="circle close" aria-label="Close field notes" onClick={close}>
            <X />
          </button>
          <p className="mono accent">
            {entry ? 'Field notes / ' + entry.number : 'Playground / Concept index'}
          </p>
          <h3>{entry?.topic || 'Explore the collection'}</h3>
          {entry?.effects.length > 0 && <p>In this experiment · {entry.effects.join(' · ')}</p>}
          {entry ? (
            <p>Related techniques and tools</p>
          ) : (
            <div className="pg-groups">
              <button aria-pressed={!effects} onClick={() => filter(false)}>
                404 technique notes
              </button>
              <button aria-pressed={effects} onClick={() => filter(true)}>
                22 live effects
              </button>
            </div>
          )}
          <input
            type="search"
            aria-label="Filter field notes"
            placeholder={effects ? 'Find an effect' : 'Search techniques or tools'}
            value={search}
            onChange={(e) => {
              set(e.target.value)
              if (modal.current) modal.current.scrollTop = 0
            }}
          />
        </div>
        {!matched.length && <p>No matches. Try a shorter term.</p>}
        {matched.map(({ item, matches }) => (
          <div key={item.slug} className="note-group">
            {!entry && (
              <div className="note-title">
                <h4>
                  {item.number} · {item.topic}
                </h4>
                <a href={'#' + item.slug} onClick={close}>
                  {item.name} <ArrowUpRight size={15} />
                </a>
              </div>
            )}
            {matches.map((d) => (
              <article key={d.title}>
                <strong>{d.title}</strong>
                <p>{d.note}</p>
                {effects && (
                  <a href={'#' + item.slug} onClick={close}>
                    Open experiment <ArrowUpRight size={15} />
                  </a>
                )}
              </article>
            ))}
            {!effects && item.tools && <p>Tools · {item.tools}</p>}
          </div>
        ))}
      </div>
    </dialog>
  )
}
