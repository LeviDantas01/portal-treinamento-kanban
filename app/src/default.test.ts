import { describe, expect, it } from "vitest"
import { BOARD_VERSION, DEFAULT } from "./data"

const cards = DEFAULT.cols.flatMap((c) => c.cards)

describe("DEFAULT", () => {
  // Validates: Requirements 1.1
  it("todos os cartões têm id não vazio", () => {
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      expect(typeof card.id).toBe("string")
      expect(card.id).toBeTruthy()
    }
  })

  // Validates: Requirements 1.2
  it("os ids dos cartões são únicos", () => {
    const ids = cards.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  // Validates: Requirements 1.6
  it("BOARD_VERSION é maior que 13 e o DEFAULT usa essa versão", () => {
    expect(BOARD_VERSION).toBeGreaterThan(13)
    expect(DEFAULT.version).toBe(BOARD_VERSION)
  })
})
