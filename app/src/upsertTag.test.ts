import { describe, expect, it } from "vitest"
import * as fc from "fast-check"
import { upsertTag, type TagBackend } from "./sync"

type Row = { id: string; card_id: string; tag: string; updated_by?: string; updated_by_name?: string }

// Coleção em memória com índice único em card_id. Se `raceNext` estiver ativo, uma linha concorrente
// surge logo depois de uma busca que não encontrou nada (entre a busca e a criação).
function makeCollection() {
  const rows: Row[] = []
  let seq = 0
  const state = { raceNext: false, races: 0 }
  const backend: TagBackend = {
    async findByCardId(cardId) {
      const found = rows.find((r) => r.card_id === cardId)
      if (!found && state.raceNext) {
        state.raceNext = false
        state.races++
        rows.push({ id: `r${++seq}`, card_id: cardId, tag: "outro-cliente" })
      }
      return found ? { id: found.id } : null
    },
    async create(row) {
      if (rows.some((r) => r.card_id === row.card_id)) {
        throw { status: 400, response: { data: { card_id: { code: "validation_not_unique" } } } }
      }
      rows.push({ id: `r${++seq}`, ...row })
    },
    async update(id, patch) {
      const r = rows.find((x) => x.id === id)
      if (!r) throw { status: 404 }
      Object.assign(r, patch)
    },
  }
  return { rows, state, backend }
}

const call = fc.record({
  cardId: fc.constantFrom("a", "b", "c"),
  tag: fc.string({ maxLength: 20 }),
  race: fc.boolean(),
  who: fc.option(fc.record({ id: fc.string({ minLength: 1, maxLength: 8 }), name: fc.string({ maxLength: 10 }) }), {
    nil: undefined,
  }),
})

describe("upsertTag", () => {
  // Feature: kanban-pocketbase-sync, Property 5
  // **Validates: Requirements 7.1, 7.2, 7.3, 7.5**
  it("mantém no máximo uma linha por card_id com a tag da última chamada, mesmo com corridas", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(call, { minLength: 1, maxLength: 30 }), async (calls) => {
        const { rows, state, backend } = makeCollection()
        const last = new Map<string, string>()
        for (const c of calls) {
          state.raceNext = c.race
          await upsertTag(backend, c.cardId, c.tag, c.who)
          state.raceNext = false
          last.set(c.cardId, c.tag)
        }
        for (const [cardId, tag] of last) {
          const matching = rows.filter((r) => r.card_id === cardId)
          expect(matching).toHaveLength(1)
          expect(matching[0].tag).toBe(tag)
        }
        expect(rows.length).toBe(last.size)
      }),
      { numRuns: 100 },
    )
  })

  it("recupera de uma corrida atualizando a linha concorrente", async () => {
    const { rows, state, backend } = makeCollection()
    state.raceNext = true
    await upsertTag(backend, "a", "nova", { id: "u1", name: "Ana" })
    expect(state.races).toBe(1)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ card_id: "a", tag: "nova", updated_by: "u1", updated_by_name: "Ana" })
  })
})
