import { afterEach, beforeEach, describe, expect, it } from "vitest"
import * as fc from "fast-check"
import { BOARD_VERSION, STORAGE_KEY, loadState, type BoardState } from "./data"

// localStorage falso (ambiente de teste é node)
function installFakeStorage() {
  const mem = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => { mem.set(k, String(v)) },
    removeItem: (k: string) => { mem.delete(k) },
    clear: () => mem.clear(),
  }
}

const hex = fc.integer({ min: 0, max: 0xffffff }).map((n) => "#" + n.toString(16).padStart(6, "0"))
const text = fc.string({ maxLength: 20 })
const idStr = fc.stringMatching(/^[a-z0-9]{4,12}$/)

const card = fc.record({ id: idStr, t: text, d: text, tag: text })
const column = fc.record({ name: text, color: hex, cards: fc.array(card, { maxLength: 5 }) })
const branch = fc.record({ name: text, color: hex, items: fc.array(text, { maxLength: 5 }) })
const suggestion = fc.record(
  {
    id: idStr,
    name: text,
    text,
    date: text,
    status: fc.constantFrom("nova", "vista", "virou_issue", "descartada"),
    clientId: idStr,
  },
  { requiredKeys: ["name", "text", "date"] },
)

const boardState: fc.Arbitrary<BoardState> = fc.record({
  version: fc.constant(BOARD_VERSION),
  cols: fc.array(column, { maxLength: 5 }),
  branches: fc.array(branch, { maxLength: 4 }),
  suggestions: fc.array(suggestion, { maxLength: 5 }),
})

describe("persistência do estado", () => {
  beforeEach(installFakeStorage)
  afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage })

  // Feature: kanban-pocketbase-sync, Property 9: Persistência do estado em ida e volta
  // **Validates: Requirements 5.5**
  it("serializar no localStorage e carregar com loadState devolve o estado original", () => {
    fc.assert(
      fc.property(boardState, (state) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
        expect(loadState()).toEqual(state)
      }),
      { numRuns: 100 },
    )
  })
})
