import { describe, expect, it } from "vitest"
import * as fc from "fast-check"
import type { Suggestion, SuggestionStatus } from "./data"
import { applySuggestionEvent, rowToSuggestion } from "./sync"
import type { RtEvent, SuggestionRow } from "./sync"

const statusArb = fc.constantFrom<SuggestionStatus>("nova", "vista", "virou_issue", "descartada")
const idArb = fc.constantFrom("a", "b", "c", "d", "e")
const createdArb = fc
  .integer({ min: 946684800000, max: 1893456000000 })
  .map((t) => new Date(t).toISOString())

const rowArb: fc.Arbitrary<SuggestionRow> = fc.record({
  id: idArb,
  name: fc.string({ maxLength: 20 }),
  text: fc.string({ maxLength: 50 }),
  status: statusArb,
  created: createdArb,
})

const eventArb: fc.Arbitrary<RtEvent<SuggestionRow>> = fc.record({
  action: fc.constantFrom<"create" | "update" | "delete">("create", "update", "delete"),
  record: rowArb,
})

const legacyArb: fc.Arbitrary<Suggestion> = fc.record({
  name: fc.string({ maxLength: 20 }),
  text: fc.string({ maxLength: 50 }),
  date: fc.string({ maxLength: 20 }),
})

// Lista inicial: linhas do servidor com ids únicos + sugestões antigas sem id.
const initialArb = fc
  .tuple(fc.uniqueArray(rowArb, { selector: (r) => r.id }), fc.array(legacyArb, { maxLength: 4 }))
  .map(([rows, legacy]) => [...legacy, ...rows.map(rowToSuggestion)])

function reference(initial: Suggestion[], events: RtEvent<SuggestionRow>[]): Map<string, Suggestion> {
  const m = new Map<string, Suggestion>()
  for (const s of initial) if (s.id) m.set(s.id, s)
  for (const ev of events) {
    const id = ev.record.id
    if (ev.action === "create") {
      if (!m.has(id)) m.set(id, rowToSuggestion(ev.record))
    } else if (ev.action === "update") {
      m.set(id, rowToSuggestion(ev.record))
    } else {
      m.delete(id)
    }
  }
  return m
}

const applyAll = (list: Suggestion[], events: RtEvent<SuggestionRow>[]) =>
  events.reduce((acc, ev) => applySuggestionEvent(acc, ev), list)

describe("applySuggestionEvent", () => {
  // Feature: kanban-pocketbase-sync, Property 4
  // Validates: Requirements 5.4, 6.3
  it("converge para o modelo de referência, sem duplicar ids nem tocar itens sem id", () => {
    fc.assert(
      fc.property(initialArb, fc.array(eventArb, { maxLength: 30 }), (initial, events) => {
        const result = applyAll(initial, events)
        const expected = reference(initial, events)

        const withId = result.filter((s) => s.id)
        const ids = withId.map((s) => s.id!)
        expect(new Set(ids).size).toBe(ids.length)
        expect(new Map(withId.map((s) => [s.id!, s]))).toEqual(expected)

        const legacyBefore = initial.filter((s) => !s.id)
        expect(result.filter((s) => !s.id)).toEqual(legacyBefore)
      }),
      { numRuns: 100 },
    )
  })

  // Feature: kanban-pocketbase-sync, Property 4
  // Validates: Requirements 5.4, 6.3
  it("reaplicar um create já aplicado não altera a lista", () => {
    fc.assert(
      fc.property(initialArb, rowArb, (initial, row) => {
        const ev: RtEvent<SuggestionRow> = { action: "create", record: row }
        const once = applySuggestionEvent(initial, ev)
        expect(applySuggestionEvent(once, ev)).toEqual(once)
      }),
      { numRuns: 100 },
    )
  })

  it("delete de id inexistente mantém a lista", () => {
    const list = [rowToSuggestion({ id: "a", name: "n", text: "t", status: "nova", created: "2024-01-01T00:00:00Z" })]
    const row = { id: "zz", name: "", text: "", status: "nova" as const, created: "" }
    expect(applySuggestionEvent(list, { action: "delete", record: row })).toEqual(list)
  })
})
