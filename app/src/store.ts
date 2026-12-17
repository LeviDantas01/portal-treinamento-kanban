import { useCallback, useEffect, useRef, useState } from "react"
import {
  type BoardState, type Suggestion, type SuggestionStatus, STORAGE_KEY, isFixed, loadState, uid,
} from "./data"
import {
  SYNC_ENABLED, type Editor, createSuggestion, currentEditor, fetchSuggestions, fetchTags, logout, onAuthChange,
  onReconnect, saveTag, subscribeSuggestions, subscribeTags, updateSuggestionStatus,
} from "./lib/pb"
import {
  type PendingItem, type PendingStore, type SuggestionRow, applySuggestionEvent, applyTagEvent, applyTags,
  flushPending, isNetworkError, migrateLegacy, rowToSuggestion,
} from "./sync"

export type Connection = "disabled" | "online" | "offline"
export type RemoteTagHandler = (cardId: string, who?: string) => void

export const PENDING_KEY = "portal-kanban-pending"
export const LEGACY_FLAG_KEY = "portal-kanban-legacy-migrated"

function loadPending(): PendingItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "[]")
    return Array.isArray(v) ? v : []
  } catch { return [] }
}

const isUnauthorized = (e: unknown) => (e as { status?: unknown } | null)?.status === 401
const SESSION_EXPIRED = "Sessão expirada, entre novamente"

/** Etiqueta de um cartão no estado, ou undefined se o cartão não existe. */
function tagOf(state: BoardState, cardId: string): string | undefined {
  for (const c of state.cols) for (const k of c.cards) if (k.id === cardId) return k.tag
  return undefined
}

export function useBoard() {
  // Estado local carregado primeiro; o servidor só é consultado depois.
  const [state, setState] = useState<BoardState>(loadState)
  const [connection, setConnection] = useState<Connection>(SYNC_ENABLED ? "offline" : "disabled")
  const [editor, setEditor] = useState<Editor | null>(currentEditor)
  const [pending, setPending] = useState<PendingItem[]>(loadPending)
  const stateRef = useRef(state)
  stateRef.current = state
  const remoteTagHandler = useRef<RemoteTagHandler | null>(null)
  /** Últimas etiquetas gravadas por este navegador (cardId -> tag), para ignorar o eco do realtime. */
  const lastLocalTag = useRef(new Map<string, string>())
  /** Trava que serializa o reenvio da fila (um flush por vez). */
  const flushLock = useRef({ busy: false })
  const migrating = useRef(false)
  const pendingStore = useRef<PendingStore>({
    load: loadPending,
    save: (items) => { localStorage.setItem(PENDING_KEY, JSON.stringify(items)); setPending(items) },
  })

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }, [state])
  useEffect(() => onAuthChange(setEditor), [])

  /** Insere a sugestão criada no servidor; o eco do realtime não duplica (compara por id). */
  const adoptRow = useCallback((row: SuggestionRow) => {
    setState((prev) => ({ ...prev, suggestions: applySuggestionEvent(prev.suggestions, { action: "create", record: row }) }))
  }, [])

  const runFlush = useCallback(async () => {
    if (!SYNC_ENABLED) return
    await flushPending(
      pendingStore.current,
      async (p) => { adoptRow(await createSuggestion(p.name, p.text)) },
      flushLock.current,
    )
  }, [adoptRow])

  const runMigrate = useCallback(async () => {
    if (!SYNC_ENABLED || migrating.current) return
    migrating.current = true
    try {
      const legacy = stateRef.current.suggestions.filter((s) => !s.id)
      await migrateLegacy(
        legacy,
        async (s) => { adoptRow(await createSuggestion(s.name, s.text)) },
        (s) => setState((prev) => {
          const j = prev.suggestions.findIndex(
            (x) => !x.id && x.name === s.name && x.text === s.text && x.date === s.date,
          )
          return j < 0 ? prev : { ...prev, suggestions: prev.suggestions.filter((_, k) => k !== j) }
        }),
        { get: () => localStorage.getItem(LEGACY_FLAG_KEY) === "1", set: () => localStorage.setItem(LEGACY_FLAG_KEY, "1") },
      )
    } finally { migrating.current = false }
  }, [adoptRow])

  useEffect(() => {
    if (!SYNC_ENABLED) return
    let cancelled = false
    const unsubs: Array<() => void> = []

    /** Busca tags e sugestões; em falha mantém o estado local e marca offline. */
    const refetch = async () => {
      try {
        const [tags, rows] = await Promise.all([fetchTags(), fetchSuggestions()])
        if (cancelled) return
        setState((prev) => {
          const withTags = applyTags(prev, tags)
          const legacy = withTags.suggestions.filter((s) => !s.id)
          return { ...withTags, suggestions: [...rows.map(rowToSuggestion), ...legacy] }
        })
        setConnection("online")
      } catch {
        if (!cancelled) setConnection("offline")
        return
      }
      if (cancelled) return
      // Antigas e fila só sobem depois de o estado do servidor ter sido adotado.
      await runMigrate()
      await runFlush()
    }

    const track = (p: Promise<() => void>) => {
      p.then((u) => { if (cancelled) void u(); else unsubs.push(u) }).catch(() => {})
    }

    void refetch()
    track(subscribeTags((ev) => {
      const id = ev.record.card_id
      if (ev.action !== "delete" && isFixed(id)) {
        const cur = tagOf(stateRef.current, id)
        const mine = lastLocalTag.current.get(id)
        if (cur !== undefined && cur !== ev.record.tag && mine !== ev.record.tag) {
          remoteTagHandler.current?.(id, ev.record.updated_by_name)
        }
      }
      setState((prev) => applyTagEvent(prev, ev))
    }))
    track(subscribeSuggestions((ev) => {
      setState((prev) => ({ ...prev, suggestions: applySuggestionEvent(prev.suggestions, ev) }))
    }))
    unsubs.push(onReconnect(() => { void refetch() }))
    const onOnline = () => { void refetch(); void runFlush() }
    window.addEventListener("online", onOnline)

    return () => {
      cancelled = true
      window.removeEventListener("online", onOnline)
      for (const u of unsubs.splice(0)) void u()
    }
  }, [runFlush, runMigrate])

  /** Registra uma sugestão: servidor, fila offline (erro de rede) ou só local (sem servidor). */
  const registerSuggestion = useCallback(async (name: string, text: string): Promise<"sent" | "queued" | "local"> => {
    const date = new Date().toLocaleString("pt-BR")
    if (!SYNC_ENABLED) {
      setState((prev) => ({ ...prev, suggestions: [...prev.suggestions, { name, text, date }] }))
      return "local"
    }
    try {
      adoptRow(await createSuggestion(name, text))
      return "sent"
    } catch (e) {
      if (!isNetworkError(e)) throw e
      pendingStore.current.save([...loadPending(), { clientId: uid(), name, text, date }])
      return "queued"
    }
  }, [adoptRow])

  const setSuggestionStatus = useCallback(async (id: string, status: SuggestionStatus): Promise<void> => {
    try {
      await updateSuggestionStatus(id, status)
    } catch (e) {
      if (isUnauthorized(e)) { logout(); throw new Error(SESSION_EXPIRED) }
      throw e
    }
    setState((prev) => ({
      ...prev,
      suggestions: prev.suggestions.map((s): Suggestion => (s.id === id ? { ...s, status } : s)),
    }))
  }, [])

  /** Grava a etiqueta de um cartão fixo no servidor; o chamador atualiza o estado local depois. */
  const saveCardTag = useCallback(async (cardId: string, tag: string): Promise<void> => {
    const prevMine = lastLocalTag.current.get(cardId)
    lastLocalTag.current.set(cardId, tag)
    try {
      await saveTag(cardId, tag)
    } catch (e) {
      if (prevMine === undefined) lastLocalTag.current.delete(cardId)
      else lastLocalTag.current.set(cardId, prevMine)
      if (isUnauthorized(e)) { logout(); throw new Error(SESSION_EXPIRED) }
      throw e
    }
  }, [])

  /** Aplica uma alteração sobre uma cópia do estado. */
  const update = useCallback((fn: (draft: BoardState) => void) => {
    setState((prev) => { const next = structuredClone(prev); fn(next); return next })
  }, [])
  /** Registra o handler chamado quando outro navegador altera a etiqueta de um cartão fixo. */
  const onRemoteTag = useCallback((handler: RemoteTagHandler | null) => { remoteTagHandler.current = handler }, [])
  return {
    state, setState, update, connection, onRemoteTag, lastLocalTag,
    editor, pending, registerSuggestion, setSuggestionStatus, saveCardTag,
  }
}
export type BoardApi = ReturnType<typeof useBoard>
