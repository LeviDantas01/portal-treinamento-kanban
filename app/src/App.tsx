import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import {
  Download, FileText, GraduationCap, KanbanSquare, ListTree, MessageSquare, MoreHorizontal, Network, Plus, RotateCcw, Search, Send, Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toaster } from "@/components/ui/sonner"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { CardDialog, ConfirmDialog, LoginDialog, TextDialog, type CardDialogRequest, type ConfirmRequest, type TextDialogRequest } from "@/components/dialogs"
import { Kanban } from "@/components/Kanban"
import { MindMap, type BranchHandlers } from "@/components/MindMap"
import { Structure } from "@/components/Structure"
import { Rules } from "@/components/Rules"
import { Suggestions } from "@/components/Suggestions"
import { REPO_ISSUES, freshDefault, isFixed, parseImport, uid } from "@/data"
import { useBoard } from "@/store"
import { SYNC_ENABLED, login, logout } from "@/lib/pb"
import { connectionLabel, remoteTagMessage } from "@/sync"

const TABS = ["kanban", "mapa", "estrutura", "regras", "sugestoes"] as const
type TabId = (typeof TABS)[number]
const initialTab = (): TabId => {
  const h = location.hash.slice(1) as TabId
  return TABS.includes(h) ? h : "kanban"
}

export default function App() {
  const { state, setState, update, editor, pending, registerSuggestion, setSuggestionStatus, connection, saveCardTag, onRemoteTag } = useBoard()
  const [loginOpen, setLoginOpen] = useState(false)
  const openCardId = useRef<string | null>(null)
  const label = connectionLabel(SYNC_ENABLED, connection === "online")

  useEffect(() => {
    onRemoteTag((cardId, who) => { if (openCardId.current === cardId) toast(remoteTagMessage(who)) })
    return () => onRemoteTag(null)
  }, [onRemoteTag])
  const closeCard = () => { openCardId.current = null; setCardReq(null) }
  const [tab, setTab] = useState<TabId>(initialTab)
  const [query, setQuery] = useState("")
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null)
  const [cardReq, setCardReq] = useState<CardDialogRequest | null>(null)
  const [textReq, setTextReq] = useState<TextDialogRequest | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const changeTab = (t: string) => { setTab(t as TabId); history.replaceState(null, "", `#${t}`) }

  /* ---------- Cartões ---------- */
  const askDeleteCard = (ci: number, id: string) => {
    const card = state.cols[ci]?.cards.find((k) => k.id === id)
    closeCard()
    setConfirm({
      title: "Excluir cartão?",
      description: `“${card?.t ?? ""}” será removido do quadro neste navegador. Você pode restaurar o quadro original pelo menu Dados.`,
      onConfirm: () => { update((s) => { s.cols[ci].cards = s.cols[ci].cards.filter((k) => k.id !== id) }); toast.success("Cartão excluído") },
    })
  }
  const addCard = (col = Math.min(2, state.cols.length - 1)) => setCardReq({
    mode: "create", initial: { t: "", d: "", tag: "", col },
    onSave: (v) => { update((s) => { s.cols[v.col].cards.push({ id: uid(), t: v.t, d: v.d, tag: v.tag }) }); toast.success("Cartão criado", { description: `em ${state.cols[v.col].name}` }) },
  })
  const editCard = (ci: number, id: string) => {
    const k = state.cols[ci].cards.find((x) => x.id === id)
    if (!k) return
    openCardId.current = id
    setCardReq({
      mode: "edit", initial: { t: k.t, d: k.d, tag: k.tag, col: ci }, cardId: id,
      tagLocked: SYNC_ENABLED && isFixed(id) && !editor,
      onSave: async (v) => {
        if (SYNC_ENABLED && isFixed(id) && editor) {
          try { await saveCardTag(id, v.tag) }
          catch (e) {
            toast.error("Não foi possível salvar a etiqueta", { description: e instanceof Error ? e.message : undefined })
            throw e
          }
        }
        update((s) => {
          const from = s.cols[ci], idx = from.cards.findIndex((x) => x.id === id)
          const card = { ...from.cards[idx], t: v.t, d: v.d, tag: v.tag }
          if (v.col === ci) from.cards[idx] = card
          else { from.cards.splice(idx, 1); s.cols[v.col].cards.push(card) }
        })
        toast.success("Alterações salvas")
      },
      onDelete: () => askDeleteCard(ci, id),
    })
  }
  const moveCard = (from: number, id: string, to: number) => {
    update((s) => {
      const idx = s.cols[from].cards.findIndex((k) => k.id === id)
      const [card] = s.cols[from].cards.splice(idx, 1)
      s.cols[to].cards.push(card)
    })
    toast(`Movido para ${state.cols[to].name}`)
  }

  /* ---------- Ramos e itens ---------- */
  const branchHandlers: BranchHandlers = {
    onAddBranch: () => setTextReq({
      title: "Novo ramo", label: "Nome do ramo", initial: "", placeholder: "Ex.: Integrações", withColor: true, submitLabel: "Criar ramo",
      onSave: (name, color) => update((s) => { s.branches.push({ name, color, items: [] }) }),
    }),
    onEditBranch: (bi) => setTextReq({
      title: "Editar ramo", label: "Nome do ramo", initial: state.branches[bi].name, withColor: true, initialColor: state.branches[bi].color,
      onSave: (name, color) => update((s) => { s.branches[bi].name = name; s.branches[bi].color = color }),
    }),
    onDeleteBranch: (bi) => setConfirm({
      title: "Excluir ramo?", description: `O ramo “${state.branches[bi].name}” e seus ${state.branches[bi].items.length} itens serão removidos do mapa e da estrutura.`,
      onConfirm: () => { update((s) => { s.branches.splice(bi, 1) }); toast.success("Ramo excluído") },
    }),
    onAddItem: (bi) => setTextReq({
      title: "Novo item", description: `Ramo: ${state.branches[bi].name}`, label: "Item", initial: "", submitLabel: "Adicionar",
      onSave: (t) => update((s) => { s.branches[bi].items.push(t) }),
    }),
    onEditItem: (bi, ii) => setTextReq({
      title: "Editar item", description: `Ramo: ${state.branches[bi].name}`, label: "Item", initial: state.branches[bi].items[ii],
      onSave: (t) => update((s) => { s.branches[bi].items[ii] = t }),
    }),
    onDeleteItem: (bi, ii) => setConfirm({
      title: "Excluir item?", description: `“${state.branches[bi].items[ii]}” será removido do ramo ${state.branches[bi].name}.`,
      onConfirm: () => update((s) => { s.branches[bi].items.splice(ii, 1) }),
    }),
  }

  /* ---------- Dados ---------- */
  const exportJSON = () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }))
    a.download = "portal-kanban-alteracoes.json"; a.click()
    toast.success("Arquivo exportado")
  }
  const importJSON = async (f?: File) => {
    if (!f) return
    try { setState(parseImport(await f.text())); toast.success("Quadro importado") }
    catch { toast.error("Arquivo inválido", { description: "Esperado um JSON exportado desta página." }) }
    if (fileRef.current) fileRef.current.value = ""
  }
  const resetAll = () => setConfirm({
    title: "Restaurar quadro original?", description: "Todas as alterações locais (cartões, ramos e sugestões) serão apagadas deste navegador.", confirmLabel: "Restaurar",
    onConfirm: () => { setState(freshDefault()); toast.success("Quadro restaurado") },
  })
  const changesIssue = () => {
    const body = "Alterações feitas no kanban/mapa mental (exportadas da página pública) para observação e incorporação ao repositório principal portal-treinamento:\n\n```json\n" + JSON.stringify(state, null, 2) + "\n```"
    window.open(`${REPO_ISSUES}?title=${encodeURIComponent("Kanban/Mapa: alterações para incorporar")}&body=${encodeURIComponent(body)}`, "_blank")
  }
  const suggestionIssue = (text: string) =>
    window.open(`${REPO_ISSUES}?title=${encodeURIComponent("Sugestão Kanban/Mapa: " + text.slice(0, 60))}&body=${encodeURIComponent(text)}`, "_blank")

  /* ---------- Indicadores ---------- */
  const stats = useMemo(() => {
    const total = state.cols.reduce((n, c) => n + c.cards.length, 0)
    const done = state.cols.find((c) => c.name === "Concluído")?.cards.length ?? 0
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0 }
  }, [state.cols])

  return (
    <div className="min-h-screen">
      <header className="bg-background/85 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 md:px-8">
          <div className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-lg"><GraduationCap className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] leading-tight font-semibold tracking-tight">Portal de Treinamento</h1>
            <p className="text-muted-foreground truncate text-xs">LMS de Educação Corporativa · Painel do projeto</p>
          </div>
          <span role="status" className="text-muted-foreground flex items-center gap-1.5 text-xs" title={label}>
            {label !== "sem servidor configurado" && (
              <span className={`size-2 rounded-full ${label === "sincronizado" ? "bg-emerald-500" : "bg-gray-400"}`} />
            )}
            <span className="hidden md:inline">{label}</span>
          </span>
          {SYNC_ENABLED && (editor
            ? <>
                <span className="hidden max-w-32 truncate text-xs sm:inline">{editor.name}</span>
                <Button variant="outline" size="sm" onClick={() => { logout(); toast("Você saiu") }}>Sair</Button>
              </>
            : <Button variant="outline" size="sm" onClick={() => setLoginOpen(true)}>Entrar</Button>)}
          <Button onClick={() => addCard()} className="hidden sm:inline-flex"><Plus /> Novo cartão</Button>
          <Button onClick={() => addCard()} size="icon" className="sm:hidden" aria-label="Novo cartão"><Plus /></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline"><MoreHorizontal /><span className="hidden sm:inline">Dados</span></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel>Alterações salvas neste navegador</DropdownMenuLabel>
              <DropdownMenuItem onSelect={exportJSON}><Download /> Exportar (JSON)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => fileRef.current?.click()}><Upload /> Importar (JSON)</DropdownMenuItem>
              <DropdownMenuItem onSelect={changesIssue}><Send /> Comunicar alterações ao repositório</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={resetAll}><RotateCcw /> Restaurar original</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => importJSON(e.target.files?.[0])} />
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <Tabs value={tab} onValueChange={changeTab} className="gap-6">
          <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <TabsList className="h-10">
              <TabsTrigger value="kanban" className="px-4"><KanbanSquare /> Kanban</TabsTrigger>
              <TabsTrigger value="mapa" className="px-4"><Network /> Mapa mental</TabsTrigger>
              <TabsTrigger value="estrutura" className="px-4"><ListTree /> Estrutura</TabsTrigger>
              <TabsTrigger value="regras" className="px-4"><FileText /> Regras de negócio</TabsTrigger>
              <TabsTrigger value="sugestoes" className="px-4">
                <MessageSquare /> Sugestões
                {state.suggestions.length > 0 && <Badge variant="secondary" className="ml-0.5 rounded-full px-1.5 tabular-nums">{state.suggestions.length}</Badge>}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="kanban" className="grid gap-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
              <div className="bg-card rounded-xl border p-4 shadow-xs col-span-2 lg:col-span-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-muted-foreground text-xs font-medium">Progresso geral</span>
                  <span className="text-xs tabular-nums"><span className="text-base font-semibold">{stats.pct}%</span></span>
                </div>
                <div className="bg-muted mt-3 h-2 overflow-hidden rounded-full">
                  <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${stats.pct}%` }} />
                </div>
                <div className="text-muted-foreground mt-2 text-xs tabular-nums">{stats.done} de {stats.total} cartões concluídos</div>
              </div>
              {state.cols.map((c, i) => (
                <div key={i} className="bg-card rounded-xl border p-4 shadow-xs">
                  <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium"><span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}</div>
                  <div className="mt-1.5 text-2xl font-semibold tabular-nums">{c.cards.length}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar cartões, PRs, etiquetas…" className="bg-card pl-9" />
              </div>
              <span className="text-muted-foreground text-xs">
                {query ? "Busca ativa: arrastar fica desabilitado até limpar o filtro." : "Arraste para mover entre colunas · clique no cartão para editar"}
              </span>
            </div>
            <Kanban
              state={state} query={query}
              setCols={(fn) => setState((s) => ({ ...s, cols: fn(s.cols) }))}
              onAdd={addCard} onEdit={editCard} onDelete={askDeleteCard} onMove={moveCard}
            />
          </TabsContent>

          <TabsContent value="mapa"><MindMap branches={state.branches} {...branchHandlers} /></TabsContent>
          <TabsContent value="estrutura"><Structure branches={state.branches} {...branchHandlers} /></TabsContent>
          <TabsContent value="regras"><Rules /></TabsContent>
          <TabsContent value="sugestoes">
            <Suggestions
              suggestions={state.suggestions} pending={pending} editor={!!editor}
              onRegister={registerSuggestion} onStatusChange={setSuggestionStatus}
              onIssue={suggestionIssue}
            />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="text-muted-foreground mx-auto max-w-[1400px] px-4 pb-8 text-xs md:px-8">
        As alterações ficam salvas neste navegador e podem ser exportadas pelo menu Dados.
      </footer>

      <CardDialog request={cardReq} cols={state.cols} onClose={closeCard} />
      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} onSubmit={async (email, pw) => { await login(email, pw); toast.success("Você entrou") }} />
      <TextDialog request={textReq} onClose={() => setTextReq(null)} />
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
      <Toaster position="bottom-right" richColors />
    </div>
  )
}
