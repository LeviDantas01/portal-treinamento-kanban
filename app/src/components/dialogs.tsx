import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Column } from "@/data"

/* ---------- Confirmação (substitui window.confirm) ---------- */
export type ConfirmRequest = { title: string; description: string; confirmLabel?: string; onConfirm: () => void }

export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return (
    <AlertDialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{request?.title}</AlertDialogTitle>
          <AlertDialogDescription>{request?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => { request?.onConfirm(); onClose() }}>{request?.confirmLabel ?? "Excluir"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ---------- Cartão do kanban ---------- */
export type CardDraft = { t: string; d: string; tag: string; col: number }
export type CardDialogRequest = {
  mode: "create" | "edit"; initial: CardDraft; onSave: (v: CardDraft) => void | Promise<void>; onDelete?: () => void
  cardId?: number | string
  /** Etiqueta somente leitura (cartão padrão sem Editor autenticado, com sincronização ativa). */
  tagLocked?: boolean
}

export function CardDialog({ request, cols, onClose }: { request: CardDialogRequest | null; cols: Column[]; onClose: () => void }) {
  const [v, setV] = useState<CardDraft>({ t: "", d: "", tag: "", col: 0 })
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (request) { setV(request.initial); setTouched(false) } }, [request])
  const invalid = !v.t.trim()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true)
    if (invalid || !request) return
    try {
      await request.onSave({ ...v, t: v.t.trim(), d: v.d.trim(), tag: v.tag.trim() })
    } catch { return } // falha ao salvar: o diálogo permanece aberto
    onClose()
  }
  const editing = request?.mode === "edit"
  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar cartão" : "Novo cartão"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize as informações do cartão. As alterações ficam salvas neste navegador." : "Adicione uma entrega, fase ou pendência ao quadro."}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="card-title">Título</Label>
            <Input id="card-title" autoFocus value={v.t} aria-invalid={touched && invalid} placeholder="Ex.: Fase 5 — Exercícios e avaliações" onChange={(e) => setV({ ...v, t: e.target.value })} />
            {touched && invalid && <p className="text-destructive text-xs">Informe um título.</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="card-desc">Descrição</Label>
            <Textarea id="card-desc" rows={3} className="min-h-20" value={v.d} placeholder="Escopo, PR ou issue relacionada…" onChange={(e) => setV({ ...v, d: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="card-tag">Etiqueta</Label>
              <Input id="card-tag" value={v.tag} maxLength={60} readOnly={!!request?.tagLocked} aria-describedby={request?.tagLocked ? "card-tag-hint" : undefined}
                placeholder="Ex.: 15/12, chefia" onChange={(e) => setV({ ...v, tag: e.target.value })} />
              {request?.tagLocked && <p id="card-tag-hint" className="text-muted-foreground text-xs">Entre para editar etiquetas</p>}
            </div>
            <div className="grid gap-2">
              <Label>Coluna</Label>
              <Select value={String(v.col)} onValueChange={(c) => setV({ ...v, col: Number(c) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {cols.map((c, i) => (
                    <SelectItem key={i} value={String(i)}>
                      <span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            {editing && request?.onDelete ? (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => { request.onDelete!() }}>
                <Trash2 /> Excluir
              </Button>
            ) : <span />}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit">{editing ? "Salvar alterações" : "Criar cartão"}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Texto simples (ramos e itens do mapa) ---------- */
export const PALETTE = ["#2563eb", "#16a34a", "#9333ea", "#db2777", "#d97706", "#0891b2", "#dc2626", "#475569"]
export type TextDialogRequest = {
  title: string; description?: string; label: string; initial: string; placeholder?: string
  withColor?: boolean; initialColor?: string; submitLabel?: string
  onSave: (text: string, color: string) => void
}

export function TextDialog({ request, onClose }: { request: TextDialogRequest | null; onClose: () => void }) {
  const [text, setText] = useState("")
  const [color, setColor] = useState(PALETTE[0])
  useEffect(() => { if (request) { setText(request.initial); setColor(request.initialColor ?? PALETTE[0]) } }, [request])
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || !request) return
    request.onSave(text.trim(), color); onClose()
  }
  return (
    <Dialog open={!!request} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[440px]">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{request?.title}</DialogTitle>
            {request?.description && <DialogDescription>{request.description}</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="text-field">{request?.label}</Label>
            <Input id="text-field" autoFocus value={text} placeholder={request?.placeholder} onChange={(e) => setText(e.target.value)} />
          </div>
          {request?.withColor && (
            <div className="grid gap-2">
              <Label>Cor</Label>
              <div className="flex flex-wrap gap-2">
                {PALETTE.map((c) => (
                  <button key={c} type="button" aria-label={`Cor ${c}`} onClick={() => setColor(c)}
                    className="size-7 cursor-pointer rounded-full ring-offset-2 transition-shadow data-[on=true]:ring-2 data-[on=true]:ring-foreground/60"
                    data-on={color === c} style={{ background: c }} />
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={!text.trim()}>{request?.submitLabel ?? "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Login de Editores ---------- */
/** `onSubmit` deve rejeitar quando as credenciais forem inválidas; o diálogo então permanece aberto com erro inline. */
export function LoginDialog({ open, onSubmit, onClose }: {
  open: boolean
  onSubmit: (email: string, password: string) => Promise<void>
  onClose: () => void
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) { setEmail(""); setPassword(""); setError(""); setBusy(false) } }, [open])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) { setError("Informe e-mail e senha."); return }
    setBusy(true); setError("")
    try {
      await onSubmit(email.trim(), password)
      setBusy(false); onClose()
    } catch {
      setBusy(false); setError("E-mail ou senha inválidos.")
    }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Entrar</DialogTitle>
            <DialogDescription>Acesso para editores: etiquetas dos cartões e status das sugestões.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="login-email">E-mail</Label>
            <Input id="login-email" type="email" autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="login-password">Senha</Label>
            <Input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-destructive text-xs">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
