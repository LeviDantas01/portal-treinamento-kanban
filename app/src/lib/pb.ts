// Adaptador do SDK do PocketBase. Toda regra de negócio fica em ../sync.ts.
// Usa só a URL pública e o token do Editor no authStore padrão; nenhuma chave de admin.
import PocketBase from "pocketbase"
import type { SuggestionStatus } from "../data"
import { upsertTag, type RtEvent, type SuggestionRow, type TagBackend, type TagRow } from "../sync"

export const PB_URL: string = (import.meta.env.VITE_PB_URL ?? "").trim()
export const SYNC_ENABLED: boolean = PB_URL !== ""

export type Editor = { id: string; name: string; email: string }

// Instância criada somente quando o sync está habilitado.
const pb: PocketBase | null = SYNC_ENABLED ? new PocketBase(PB_URL) : null

function client(): PocketBase {
  if (!pb) throw new Error("Sincronização desabilitada (VITE_PB_URL vazio)")
  return pb
}

/** Editor atual a partir do authStore (nome, ou e-mail se o nome estiver vazio). */
function editorFromAuth(): Editor | null {
  if (!pb || !pb.authStore.isValid || !pb.authStore.record) return null
  const r = pb.authStore.record as { id: string; name?: string; email?: string }
  const email = r.email ?? ""
  return { id: r.id, name: (r.name ?? "").trim() || email, email }
}

type TagRecord = TagRow & { id: string }

function tagBackend(c: PocketBase): TagBackend {
  const col = c.collection("card_tags")
  return {
    async findByCardId(cardId) {
      try {
        const rec = await col.getFirstListItem<TagRecord>(c.filter("card_id = {:id}", { id: cardId }))
        return { id: rec.id }
      } catch (e) {
        if ((e as { status?: number })?.status === 404) return null
        throw e
      }
    },
    async create(row) {
      await col.create(row)
    },
    async update(id, patch) {
      await col.update(id, patch)
    },
  }
}

export async function fetchTags(): Promise<TagRow[]> {
  const list = await client().collection("card_tags").getFullList<TagRecord>()
  return list.map((r) => ({ card_id: r.card_id, tag: r.tag ?? "", updated_by_name: r.updated_by_name }))
}

export async function saveTag(cardId: string, tag: string): Promise<void> {
  const c = client()
  const e = editorFromAuth()
  await upsertTag(tagBackend(c), cardId, tag, e ? { id: e.id, name: e.name } : undefined)
}

type SuggestionRecord = {
  id: string
  name?: string
  text: string
  status?: SuggestionStatus
  created: string
}

const toRow = (r: SuggestionRecord): SuggestionRow => ({
  id: r.id,
  name: r.name ?? "",
  text: r.text,
  status: r.status || "nova",
  created: r.created,
})

export async function fetchSuggestions(): Promise<SuggestionRow[]> {
  const list = await client().collection("suggestions").getFullList<SuggestionRecord>({ sort: "created" })
  return list.map(toRow)
}

/** Não envia `status`: a regra de criação pública rejeita o campo. */
export async function createSuggestion(name: string, text: string): Promise<SuggestionRow> {
  const rec = await client().collection("suggestions").create<SuggestionRecord>({ name, text })
  return toRow(rec)
}

export async function updateSuggestionStatus(id: string, status: SuggestionStatus): Promise<void> {
  await client().collection("suggestions").update(id, { status })
}

// ---- Realtime ----

export async function subscribeTags(cb: (ev: RtEvent<TagRow>) => void): Promise<() => void> {
  return client()
    .collection("card_tags")
    .subscribe<TagRecord>("*", (e) => {
      const r = e.record
      cb({
        action: e.action as RtEvent<TagRow>["action"],
        record: { card_id: r.card_id, tag: r.tag ?? "", updated_by_name: r.updated_by_name },
      })
    })
}

export async function subscribeSuggestions(cb: (ev: RtEvent<SuggestionRow>) => void): Promise<() => void> {
  return client()
    .collection("suggestions")
    .subscribe<SuggestionRecord>("*", (e) => {
      cb({ action: e.action as RtEvent<SuggestionRow>["action"], record: toRow(e.record) })
    })
}

/** Chama `cb` a cada (re)conexão do realtime (evento PB_CONNECT). Retorna o cancelamento. */
export function onReconnect(cb: () => void): () => void {
  if (!pb) return () => {}
  let cancelled = false
  let unsub: (() => void) | null = null
  pb.realtime
    .subscribe("PB_CONNECT", () => cb())
    .then((u) => {
      if (cancelled) void u()
      else unsub = u
    })
    .catch(() => {})
  return () => {
    cancelled = true
    if (unsub) {
      void unsub()
      unsub = null
    }
  }
}

// ---- Autenticação (somente login; sem cadastro) ----

export async function login(email: string, senha: string): Promise<Editor> {
  await client().collection("users").authWithPassword(email, senha)
  const e = editorFromAuth()
  if (!e) throw new Error("Falha na autenticação")
  return e
}

export function logout(): void {
  pb?.authStore.clear()
}

export function currentEditor(): Editor | null {
  return editorFromAuth()
}

export function onAuthChange(cb: (e: Editor | null) => void): () => void {
  if (!pb) return () => {}
  return pb.authStore.onChange(() => cb(editorFromAuth()))
}
