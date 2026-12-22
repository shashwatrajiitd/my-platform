import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { catalog } from './catalog'
import notes from './notes.json'
import effects from './effects.json'

describe('playground coverage', () => {
  it('pairs every concept with a note and every topic with a preview', () => {
    expect(catalog).toHaveLength(20)
    expect(new Set(catalog.map((item) => item.slug)).size).toBe(20)
    expect(catalog.flatMap((d) => d.techniques)).toHaveLength(404)
    expect(notes).toHaveLength(catalog.length)
    catalog.forEach(({ techniques, slug }, i) => {
      expect(notes[i], slug).toHaveLength(techniques.length)
      techniques.forEach((title, j) => expect(notes[i][j], title).toMatch(/\S.{30,}/))
      expect(existsSync(resolve('public/play', slug + '.webp')), slug).toBe(true)
    })
  })
  it('maps all priority effects to experiments', () => {
    expect(effects).toHaveLength(22)
    expect(catalog.flatMap((item) => item.effects).sort()).toEqual([...effects].sort())
  })
})
