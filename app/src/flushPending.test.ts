import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { flushPending } from './sync'
import type { PendingItem, PendingStore } from './sync'

const networkError = () => Object.assign(new Error('network'), { status: 0 })

// Feature: kanban-pocketbase-sync, Property 7
// **Validates: Requirements 10.1, 10.5, 10.6**
describe('Property 7: Fila offline entrega cada sugestão no máximo uma vez', () => {
  it('cada item tem no máximo um envio com sucesso; restante = não enviados, em ordem', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uniqueArray(fc.string({ minLength: 1, maxLength: 8 }), { maxLength: 12 }),
        // resultado de cada chamada a send: true = sucesso, false = erro de rede
        fc.array(fc.boolean(), { minLength: 1, maxLength: 30 }),
        // cada rodada: nº de chamadas simultâneas de flushPending
        fc.array(fc.integer({ min: 1, max: 4 }), { minLength: 1, maxLength: 5 }),
        async (ids, outcomes, rounds) => {
          const initial: PendingItem[] = ids.map((id) => ({
            clientId: id,
            name: 'n',
            text: 't',
            date: 'd',
          }))
          let persisted = [...initial]
          const store: PendingStore = {
            load: () => [...persisted],
            save: (items) => {
              persisted = [...items]
            },
          }
          const successes = new Map<string, number>()
          let calls = 0
          const send = async (p: PendingItem) => {
            const ok = outcomes[calls++ % outcomes.length]
            await Promise.resolve()
            if (!ok) throw networkError()
            successes.set(p.clientId, (successes.get(p.clientId) ?? 0) + 1)
          }
          const lock = { busy: false }

          let totalSent = 0
          for (const n of rounds) {
            const results = await Promise.all(
              Array.from({ length: n }, () => flushPending(store, send, lock)),
            )
            for (const r of results) totalSent += r.sent
          }

          for (const c of successes.values()) expect(c).toBe(1)
          const expectedRemaining = initial.filter((i) => !successes.has(i.clientId))
          expect(persisted).toEqual(expectedRemaining)
          expect(totalSent).toBe(successes.size)
          expect(lock.busy).toBe(false)
        },
      ),
      { numRuns: 200 },
    )
  })

  it('chamada concorrente com lock ocupado não envia nada', async () => {
    const item: PendingItem = { clientId: 'a', name: 'n', text: 't', date: 'd' }
    let persisted = [item]
    const store: PendingStore = { load: () => persisted, save: (i) => (persisted = i) }
    let sends = 0
    const send = async () => {
      sends++
    }
    const lock = { busy: false }
    const [r1, r2] = await Promise.all([
      flushPending(store, send, lock),
      flushPending(store, send, lock),
    ])
    expect(sends).toBe(1)
    expect(r1.sent + r2.sent).toBe(1)
    expect(persisted).toEqual([])
  })
})
