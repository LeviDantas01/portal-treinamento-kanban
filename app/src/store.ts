import { useCallback, useEffect, useState } from "react"
import { type BoardState, STORAGE_KEY, loadState } from "./data"

export function useBoard() {
  const [state, setState] = useState<BoardState>(loadState)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }, [state])
  /** Aplica uma alteração sobre uma cópia do estado. */
  const update = useCallback((fn: (draft: BoardState) => void) => {
    setState((prev) => { const next = structuredClone(prev); fn(next); return next })
  }, [])
  return { state, setState, update }
}
export type BoardApi = ReturnType<typeof useBoard>
