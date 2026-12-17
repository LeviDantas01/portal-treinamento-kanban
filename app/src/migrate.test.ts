import { afterEach, describe, expect, it } from "vitest"
import * as fc from "fast-check"
import { BOARD_VERSION, DEFAULT, STORAGE_KEY, loadState, type BoardState } from "./data"

const defaults = DEFAULT.cols.flatMap((c) => c.cards.map((k) => ({ id: k.id as string, t: k.t })))
const defaultColNames = DEFAULT.cols.map((c) => c.name)

const hex = fc.integer({ min: 0, max: 0xffffff }).map((n) => "#" + n.toString(16).padStart(6, "0"))
const text = fc.string({ maxLength: 20 })

type OldCard = { id: string; t: string; d: string; tag: string }
type OldState = {
  version: number
  cols: { name: string; color: string; cards: OldCard[] }[]
  branches: { name: string; color: string; items: string[] }[]
  suggestions: never[]
}

// Estado salvo numa versão anterior: cartões do DEFAULT com ids aleatórios (e
// edições do usuário), cartões próprios, colunas (do DEFAULT e próprias) e ramos.
const oldState = fc
  .record({
    version: fc.integer({ min: 1, max: BOARD_VERSION - 1 }),
    extraCols: fc.uniqueArray(fc.string({ minLength: 1, maxLength: 12 }), { maxLength: 3 })
      .map((names) => names.filter((n) => !defaultColNames.includes(n) && n !== "Próxima")),
    keepDefaultCols: fc.subarray(defaultColNames),
    defaultCards: fc.subarray(defaults).chain((subset) =>
      fc.tuple(...subset.map((d) => fc.record({ d: text, tag: text, col: fc.nat() })))
        .map((edits) => subset.map((s, i) => ({ ...s, ...edits[i] }))),
    ),
    ownCards: fc.uniqueArray(
      fc.record({ t: fc.string({ minLength: 1, maxLength: 15 }).map((s) => "own:" + s), d: text, tag: text, col: fc.nat() }),
      { selector: (c) => c.t, maxLength: 6 },
    ),
    branches: fc.array(
      fc.record({ name: text, color: hex, items: fc.array(text, { maxLength: 4 }) }),
      { maxLength: 4 },
    ),
    colColor: hex,
  })
  .map((g): OldState => {
    const names = [...g.keepDefaultCols, ...g.extraCols]
    if (names.length === 0) names.push("Extra")
    const cols = names.map((name) => ({ name, color: g.colColor, cards: [] as OldCard[] }))
    let n = 0
    for (const k of g.defaultCards) cols[k.col % cols.length].cards.push({ id: `rnd_${n++}`, t: k.t, d: k.d, tag: k.tag })
    for (const k of g.ownCards) cols[k.col % cols.length].cards.push({ id: `own_${n++}`, t: k.t, d: k.d, tag: k.tag })
    return { version: g.version, cols, branches: g.branches, suggestions: [] }
  })

function fakeStorage(initial: Record<string, string> = {}) {
  const m = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

const g = globalThis as unknown as { localStorage?: unknown }
const original = g.localStorage
afterEach(() => { g.localStorage = original })

function load(raw: unknown): BoardState {
  g.localStorage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(raw) })
  return loadState()
}

describe("migração de ids", () => {
  // Feature: kanban-pocketbase-sync, Property 1: Migração atribui ids fixos e preserva o conteúdo do usuário
  // **Validates: Requirements 1.4, 1.5, 1.7**
  it("Property 1: ids fixos, preservação do conteúdo próprio e idempotência", () => {
    fc.assert(
      fc.property(oldState, (old) => {
        const snapshot = JSON.parse(JSON.stringify(old)) as OldState
        const result = load(old)
        const cards = result.cols.flatMap((c) => c.cards)

        // 1.4: todo cartão do DEFAULT (presente ou não no estado antigo) existe uma vez, com id fixo
        for (const d of defaults) {
          const matches = cards.filter((k) => k.t === d.t)
          expect(matches).toHaveLength(1)
          expect(matches[0].id).toBe(d.id)
        }

        // 1.5: cartões próprios mantêm id, título, descrição e etiqueta
        const defaultTitles = new Set(defaults.map((d) => d.t))
        const ownBefore = snapshot.cols.flatMap((c) => c.cards).filter((k) => !defaultTitles.has(k.t))
        for (const o of ownBefore) {
          const after = cards.filter((k) => k.id === o.id)
          expect(after).toHaveLength(1)
          expect(after[0]).toEqual(o)
        }
        expect(cards.filter((k) => !defaultTitles.has(k.t))).toHaveLength(ownBefore.length)

        // ramos preservados
        expect(result.branches).toEqual(snapshot.branches)
        expect(result.version).toBe(BOARD_VERSION)

        // 1.7: idempotência (recarregar o resultado já migrado não muda nada)
        expect(load(result)).toEqual(result)
        // e migrar o mesmo estado antigo outra vez dá o mesmo resultado
        expect(load(snapshot)).toEqual(result)
      }),
      { numRuns: 100 },
    )
  })

  it("exemplo: cartão do DEFAULT com id aleatório recebe o id fixo", () => {
    const first = defaults[0]
    const result = load({
      version: 1,
      cols: [{ name: "Concluído", color: "#16a34a", cards: [{ id: "abc12345", t: first.t, d: "x", tag: "y" }] }],
      branches: [],
      suggestions: [],
    })
    expect(result.cols.flatMap((c) => c.cards).find((k) => k.t === first.t)?.id).toBe(first.id)
  })
})
