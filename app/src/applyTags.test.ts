import { describe, it, expect } from "vitest"
import * as fc from "fast-check"
import { FIXED_IDS, isFixed } from "./data"
import type { BoardState, Card } from "./data"
import { applyTags } from "./sync"
import type { TagRow } from "./sync"

const fixedIds = [...FIXED_IDS]

const cardIdArb = fc.oneof(
  fc.constantFrom(...fixedIds),
  fc.string({ minLength: 1, maxLength: 8 }).map((s) => `x-${s}`), // nunca fixo
)

const tagArb = fc.string({ maxLength: 20 })

const stateArb: fc.Arbitrary<BoardState> = fc
  .record({
    ids: fc.uniqueArray(cardIdArb, { maxLength: 12 }),
    tags: fc.array(tagArb, { minLength: 12, maxLength: 12 }),
    split: fc.integer({ min: 1, max: 3 }),
  })
  .map(({ ids, tags, split }) => {
    const cards: Card[] = ids.map((id, i) => ({ id, t: `t${i}`, d: `d${i}`, tag: tags[i] }))
    const cols = Array.from({ length: split }, (_, c) => ({
      name: `col${c}`,
      color: "#000",
      cards: cards.filter((_, i) => i % split === c),
    }))
    return { version: 1, cols, branches: [], suggestions: [] }
  })

const rowsArb: fc.Arbitrary<TagRow[]> = fc.array(
  fc.record({ card_id: cardIdArb, tag: tagArb }),
  { maxLength: 15 },
)

const allCards = (s: BoardState) => s.cols.flatMap((c) => c.cards)

describe("applyTags", () => {
  // Feature: kanban-pocketbase-sync, Property 2
  it("linhas vencem só nos cartões fixos e a aplicação é idempotente", () => {
    fc.assert(
      fc.property(stateArb, rowsArb, (state, rows) => {
        const out = applyTags(state, rows)

        // última linha por card_id fixo
        const expected = new Map<string, string>()
        for (const r of rows) if (isFixed(r.card_id)) expected.set(r.card_id, r.tag)

        const before = allCards(state)
        const after = allCards(out)
        expect(after.length).toBe(before.length)
        before.forEach((k, i) => {
          if (expected.has(k.id)) expect(after[i]).toEqual({ ...k, tag: expected.get(k.id) })
          else expect(after[i]).toEqual(k)
        })

        expect(applyTags(out, rows)).toEqual(out)
      }),
      { numRuns: 200 },
    )
  })
})
