import { describe, expect, it } from "vitest"
import * as fc from "fast-check"
import { migrateLegacy } from "./sync"
import type { Suggestion } from "./data"

// Feature: kanban-pocketbase-sync, Property 8
// **Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.5, 11.6**
describe("migrateLegacy", () => {
  it("Property 8: migração das sugestões antigas é única", async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 8 }),
        // Padrão de falhas: para cada tentativa, uma lista de resultados de envio (true = falha de rede).
        fc.array(fc.array(fc.boolean(), { maxLength: 10 }), { minLength: 1, maxLength: 6 }),
        async (n, attempts) => {
          const initial: Suggestion[] = Array.from({ length: n }, (_, i) => ({
            name: `n${i}`, text: `t${i}`, date: `d${i}`, clientId: `c${i}`,
          }))
          let local = [...initial]
          let flagSet = false
          let flagWrites = 0
          const flag = { get: () => flagSet, set: () => { flagSet = true; flagWrites++ } }
          const successes = new Map<string, number>()
          let sendCalls = 0

          const runAttempt = async (pattern: boolean[]) => {
            let i = 0
            const flagBefore = flagSet
            const callsBefore = sendCalls
            await migrateLegacy(
              [...local],
              async (s) => {
                sendCalls++
                const fail = pattern[i++ % Math.max(pattern.length, 1)] ?? false
                if (fail) throw { status: 0 }
                successes.set(s.clientId!, (successes.get(s.clientId!) ?? 0) + 1)
              },
              (s) => { local = local.filter((x) => x.clientId !== s.clientId) },
              flag,
            )
            // Com a flag presente nenhum envio ocorre.
            if (flagBefore) expect(sendCalls).toBe(callsBefore)
          }

          for (const pattern of attempts) {
            await runAttempt(pattern)

            const sentIds = new Set(successes.keys())
            // A lista local restante é exatamente a das não enviadas.
            expect(local.map((s) => s.clientId)).toEqual(
              initial.filter((s) => !sentIds.has(s.clientId!)).map((s) => s.clientId),
            )
            // A flag só existe quando todas foram enviadas.
            expect(flagSet).toBe(local.length === 0)
          }
          // No máximo um envio bem-sucedido por sugestão.
          for (const c of successes.values()) expect(c).toBeLessThanOrEqual(1)
          expect(flagWrites).toBeLessThanOrEqual(1)

          // Tentativa extra com a flag presente (se houver): nenhum envio.
          if (flagSet) {
            const before = sendCalls
            await runAttempt([false])
            expect(sendCalls).toBe(before)
          }
        },
      ),
      { numRuns: 100 },
    )
  })
})
