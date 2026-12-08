import { describe, it, expect } from 'vitest'
import { normalizeWords } from './normalizeWords'
import { STARTER_WORDS } from './starterWords'

describe('normalizeWords', () => {
  it('trims, drops blanks, dedupes case-insensitively keeping first', () => {
    expect(normalizeWords('  Cat \r\ncat\n\nDog\n DOG \nBird')).toEqual(['Cat', 'Dog', 'Bird'])
  })
  it('starter words are plentiful and already unique', () => {
    expect(STARTER_WORDS.length).toBeGreaterThanOrEqual(150)
    expect(normalizeWords(STARTER_WORDS.join('\n')).length).toBe(STARTER_WORDS.length)
  })
})
