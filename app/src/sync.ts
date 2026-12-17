// Lógica pura de sincronização. Sem dependência de React nem do SDK do PocketBase.
import { isFixed } from "./data"
import type { BoardState, Suggestion, SuggestionStatus } from "./data"

export const LIMITS = { name: 60, tag: 60, text: 2000 } as const

export const withinLimit = (value: string, max: number): boolean => value.length <= max

export type TagRow = { card_id: string; tag: string; updated_by_name?: string }
export type SuggestionRow = { id: string; name: string; text: string; status: SuggestionStatus; created: string }
export type RtEvent<T> = { action: "create" | "update" | "delete"; record: T }

/** Substitui a etiqueta dos cartões fixos que têm linha; os demais ficam intactos. */
export function applyTags(state: BoardState, rows: TagRow[]): BoardState {
  const byId = new Map<string, string>()
  for (const r of rows) if (isFixed(r.card_id)) byId.set(r.card_id, r.tag ?? "")
  if (byId.size === 0) return state
  return {
    ...state,
    cols: state.cols.map((c) => ({
      ...c,
      cards: c.cards.map((k) => (byId.has(k.id) ? { ...k, tag: byId.get(k.id)! } : k)),
    })),
  }
}

/** Eventos create/update de um cartão fixo atualizam a etiqueta; delete é ignorado. */
export function applyTagEvent(state: BoardState, ev: RtEvent<TagRow>): BoardState {
  if (ev.action === "delete") return state
  return applyTags(state, [ev.record])
}

function formatCreated(created: string): string {
  const d = new Date(created.includes("T") ? created : created.replace(" ", "T"))
  return Number.isNaN(d.getTime()) ? created : d.toLocaleString("pt-BR")
}

export function rowToSuggestion(r: SuggestionRow): Suggestion {
  return {
    id: r.id,
    name: r.name ?? "",
    text: r.text,
    date: formatCreated(r.created ?? ""),
    status: r.status || "nova",
  }
}

/** create insere se o id ainda não existe; update substitui; delete remove. Itens sem id ficam intactos. */
export function applySuggestionEvent(list: Suggestion[], ev: RtEvent<SuggestionRow>): Suggestion[] {
  const id = ev.record.id
  const idx = list.findIndex((s) => s.id === id)
  switch (ev.action) {
    case "create":
      return idx >= 0 ? list : [...list, rowToSuggestion(ev.record)]
    case "update": {
      const next = rowToSuggestion(ev.record)
      if (idx < 0) return [...list, next]
      return list.map((s, i) => (i === idx ? next : s))
    }
    case "delete":
      return idx >= 0 ? list.filter((_, i) => i !== idx) : list
  }
}

export function remoteTagMessage(name?: string): string {
  const n = name?.trim()
  return n ? `${n} alterou a etiqueta deste cartão` : "a etiqueta foi alterada"
}

export function connectionLabel(
  enabled: boolean,
  reachable: boolean,
): "sem servidor configurado" | "sincronizado" | "offline — alterações locais" {
  if (!enabled) return "sem servidor configurado"
  return reachable ? "sincronizado" : "offline — alterações locais"
}

const statusOf = (e: unknown): number | undefined => {
  if (typeof e !== "object" || e === null) return undefined
  const s = (e as { status?: unknown }).status
  return typeof s === "number" ? s : undefined
}

/** ClientResponseError do SDK com status 0 (sem resposta do servidor). */
export function isNetworkError(e: unknown): boolean {
  return statusOf(e) === 0
}

/** Status 400 com erro de validação no campo card_id (índice único). */
export function isUniqueViolation(e: unknown): boolean {
  if (statusOf(e) !== 400) return false
  const o = e as { response?: { data?: Record<string, unknown> }; data?: { data?: Record<string, unknown> } }
  const data = o.response?.data ?? o.data?.data
  return !!data && typeof data === "object" && "card_id" in data
}

// Contratos usados pelas tarefas 3.2/3.3 (implementação pendente).
export type TagBackend = {
  findByCardId(cardId: string): Promise<{ id: string } | null>
  create(row: { card_id: string; tag: string; updated_by?: string; updated_by_name?: string }): Promise<void>
  update(id: string, patch: { tag: string; updated_by?: string; updated_by_name?: string }): Promise<void>
}

/**
 * Grava a etiqueta de um cartão: update se a linha existe, senão create.
 * Se o create falhar por violação do índice único (corrida), refaz a busca e atualiza.
 */
export async function upsertTag(
  b: TagBackend,
  cardId: string,
  tag: string,
  who?: { id: string; name: string },
): Promise<void> {
  const patch = who ? { tag, updated_by: who.id, updated_by_name: who.name } : { tag }
  const existing = await b.findByCardId(cardId)
  if (existing) return b.update(existing.id, patch)
  try {
    await b.create({ card_id: cardId, ...patch })
  } catch (e) {
    if (!isUniqueViolation(e)) throw e
    const again = await b.findByCardId(cardId)
    if (!again) throw e
    await b.update(again.id, patch)
  }
}

export type PendingItem = { clientId: string; name: string; text: string; date: string }
export type PendingStore = { load(): PendingItem[]; save(items: PendingItem[]): void }

/**
 * Reenvia a fila offline, um item por vez. Serializado por `lock`: se já houver
 * um envio em andamento, retorna sem fazer nada. Para no primeiro erro de rede;
 * itens rejeitados por erro não-rede são descartados para não travar a fila.
 */
export async function flushPending(
  store: PendingStore,
  send: (p: PendingItem) => Promise<void>,
  lock: { busy: boolean },
): Promise<{ sent: number; remaining: number }> {
  if (lock.busy) return { sent: 0, remaining: store.load().length }
  lock.busy = true
  let sent = 0
  try {
    let queue = store.load()
    for (const item of [...queue]) {
      try {
        await send(item)
        sent++
      } catch (e) {
        if (isNetworkError(e)) break
        console.error("Item da fila descartado (erro não-rede):", e)
      }
      queue = queue.filter((q) => q.clientId !== item.clientId)
      store.save(queue)
    }
    return { sent, remaining: queue.length }
  } finally {
    lock.busy = false
  }
}

/**
 * Migra as sugestões antigas (sem id) para o servidor. Respeita a flag, envia em
 * ordem, chama `onSent` a cada sucesso e só grava a flag quando todas foram enviadas.
 * Qualquer erro interrompe a migração sem gravar a flag.
 */
export async function migrateLegacy(
  legacy: Suggestion[],
  send: (s: Suggestion) => Promise<void>,
  onSent: (s: Suggestion) => void,
  flag: { get(): boolean; set(): void },
): Promise<void> {
  if (flag.get()) return
  for (const s of legacy) {
    try {
      await send(s)
    } catch {
      return
    }
    onSent(s)
  }
  flag.set()
}
