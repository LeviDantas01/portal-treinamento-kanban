import { describe, expect, it } from "vitest"
import * as fc from "fast-check"
import { DEFAULT, FIXED_IDS, type BoardState } from "./data"
import { applyTagEvent, type RtEvent, type TagRow } from "./sync"

const fixedIds = [...FIXED_IDS]
const text = fc.string({ maxLength: 20 })

// Estado inicial: cartões do DEFAULT com etiquetas arbitrárias, mais um cartão próprio sem id fixo.
const initialState = fc
  .array(text, { minLength: fixedIds.length, maxLength: fixedIds.length })
  .map((tags): BoardState => {
    const tagById = new Map(fixedIds.map((id, i) => [id, tags[i]]))
    return {
      version: 1,
      cols: DEFAULT.cols.map((c, ci) => ({
        name: c.name,
        color: c.color,
        cards: [
          ...c.cards.map((k) => ({ id: k.id as string, t: k.t, d: k.d, tag: tagById.get(k.id as string) ?? "" })),
          ...(ci === 0 ? [{ id: "own-card", t: "próprio", d: "", tag: "x" }] : []),
        ],
      })),
      branches: [],
      suggestions: [],
    }
  })

const event: fc.Arbitrary<RtEvent<TagRow>> = fc.record({
  action: fc.constantFrom("create" as const, "update" as const),
  record: fc.record({
    card_id: fc.oneof(fc.constantFrom(...fixedIds), fc.constantFrom("own-card", "desconhecido")),
    tag: text,
  }),
})

const tagsOf = (s: BoardState) => new Map(s.cols.flatMap((c) => c.cards.map((k) => [k.id, k.tag] as const)))

describe("applyTagEvent", () => {
  // Feature: kanban-pocketbase-sync, Property 3
  // **Validates: Requirements 6.2**
  it("eventos create/update convergem para a tag do último evento por cartão fixo", () => {
    fc.assert(
      fc.property(initialState, fc.array(event, { maxLength: 30 }), (init, events) => {
        const result = events.reduce(applyTagEvent, init)

        const expected = new Map(tagsOf(init))
        for (const ev of events) if (FIXED_IDS.has(ev.record.card_id)) expected.set(ev.record.card_id, ev.record.tag)

        expect(tagsOf(result)).toEqual(expected)
        // estrutura (colunas, ordem e demais campos dos cartões) preservada
        const strip = (s: BoardState) =>
          s.cols.map((c) => ({ ...c, cards: c.cards.map(({ tag: _t, ...rest }) => rest) }))
        expect(strip(result)).toEqual(strip(init))
      }),
      { numRuns: 100 },
    )
  })

  it("evento delete é ignorado", () => {
    fc.assert(
      fc.property(initialState, (state) => {
        const out = applyTagEvent(state, { action: "delete", record: { card_id: fixedIds[0], tag: "zzz" } })
        expect(out).toBe(state)
      }),
      { numRuns: 100 },
    )
  })
})
