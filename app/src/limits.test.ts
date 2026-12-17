import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { withinLimit, LIMITS } from './sync'

// Feature: kanban-pocketbase-sync, Property 6
// **Validates: Requirements 7.11, 9.6, 13.4**
describe('Property 6: Validador de tamanho', () => {
  it('withinLimit é verdadeiro sse length <= max (60 ou 2000)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ maxLength: 2100 }),
          fc.string({ minLength: 55, maxLength: 65 }),
          fc.string({ minLength: 1995, maxLength: 2005 }),
        ),
        fc.constantFrom(60, 2000),
        (value, max) => withinLimit(value, max) === (value.length <= max),
      ),
      { numRuns: 200 },
    )
  })

  it('limites de borda', () => {
    expect(withinLimit('a'.repeat(60), LIMITS.name)).toBe(true)
    expect(withinLimit('a'.repeat(61), LIMITS.tag)).toBe(false)
    expect(withinLimit('a'.repeat(2000), LIMITS.text)).toBe(true)
    expect(withinLimit('a'.repeat(2001), LIMITS.text)).toBe(false)
  })
})
