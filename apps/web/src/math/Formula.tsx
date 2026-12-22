import { useMemo } from 'react'
import katex from 'katex'

export function Formula({ source }: { source: string }) {
  const math = useMemo(
    () => katex.renderToString(source, { displayMode: true, throwOnError: false, strict: 'ignore' }),
    [source],
  )
  return <div className="mx-equation" dangerouslySetInnerHTML={{ __html: math }} />
}
