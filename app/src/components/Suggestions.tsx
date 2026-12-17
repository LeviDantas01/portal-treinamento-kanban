import { useState } from "react"
import { toast } from "sonner"
import { CircleDot, MessageSquarePlus, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { Suggestion, SuggestionStatus } from "@/data"
import { LIMITS, type PendingItem, withinLimit } from "@/sync"

export const STATUS_LABELS: Record<SuggestionStatus, string> = {
  nova: "Nova",
  vista: "Vista",
  virou_issue: "Virou issue",
  descartada: "Descartada",
}
const STATUSES = Object.keys(STATUS_LABELS) as SuggestionStatus[]

type Props = {
  /** Sugestões do estado (servidor e antigas locais). */
  suggestions: Suggestion[]
  /** Itens da fila offline, exibidos com o badge "pendente". */
  pending: PendingItem[]
  /** Há Editor autenticado: só ele vê o select de status. */
  editor: boolean
  /** Lança em erro que não seja de rede; o texto digitado é preservado nesse caso. */
  onRegister: (name: string, text: string) => Promise<"sent" | "queued" | "local">
  onStatusChange: (id: string, status: SuggestionStatus) => Promise<void>
  onIssue: (text: string) => void
}

type Row = {
  key: string; name: string; text: string; date: string
  id?: string; status?: SuggestionStatus; pending: boolean
}

const errMsg = (e: unknown) => (e instanceof Error && e.message ? e.message : "Tente novamente.")

export function Suggestions({ suggestions, pending, editor, onRegister, onStatusChange, onIssue }: Props) {
  const [name, setName] = useState("")
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const trimmed = text.trim()
  const invalid = !trimmed || !withinLimit(name.trim(), LIMITS.name) || !withinLimit(trimmed, LIMITS.text)

  const register = async () => {
    if (invalid || busy) return
    setBusy(true)
    try {
      const result = await onRegister(name.trim(), trimmed)
      if (result === "queued") toast.info("Sem conexão: a sugestão será enviada quando o servidor voltar")
      else toast.success("Sugestão registrada")
      setText("")
    } catch (e) {
      toast.error("Não foi possível registrar a sugestão", { description: errMsg(e) })
    } finally { setBusy(false) }
  }

  const changeStatus = async (id: string, status: SuggestionStatus) => {
    try { await onStatusChange(id, status) }
    catch (e) { toast.error("Não foi possível alterar o status", { description: errMsg(e) }) }
  }

  const rows: Row[] = [
    ...[...pending].reverse().map((p): Row => ({ key: `p-${p.clientId}`, name: p.name, text: p.text, date: p.date, pending: true })),
    ...[...suggestions].reverse().map((s, i): Row => ({
      key: s.id ? `s-${s.id}` : `l-${i}`, name: s.name, text: s.text, date: s.date, id: s.id,
      status: s.id ? (s.status ?? "nova") : undefined, pending: false,
    })),
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Nova sugestão</CardTitle>
          <CardDescription>Registre a sugestão para a equipe acompanhar ou abra uma issue no GitHub.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="sug-name">Seu nome <span className="text-muted-foreground font-normal">(opcional)</span></Label>
            <Input id="sug-name" value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Muso" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sug-text">Sugestão</Label>
            <Textarea id="sug-text" rows={5} className="min-h-28" value={text} maxLength={LIMITS.text} onChange={(e) => setText(e.target.value)} placeholder="Descreva a sugestão ou a modificação pedida…" />
            <span className="text-muted-foreground text-right text-xs tabular-nums">{text.length}/{LIMITS.text}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={invalid || busy} onClick={register}><Save /> Registrar</Button>
            <Button variant="outline" disabled={invalid} onClick={() => onIssue(trimmed)}><CircleDot /> Enviar como issue</Button>
          </div>
        </CardContent>
      </Card>
      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-5">
          <CardTitle>Sugestões registradas</CardTitle>
          <CardDescription>{rows.length} {rows.length === 1 ? "sugestão" : "sugestões"}</CardDescription>
        </CardHeader>
        {rows.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center gap-2 px-6 py-14 text-sm">
            <MessageSquarePlus className="size-8 opacity-40" />
            Nenhuma sugestão registrada ainda.
          </div>
        ) : (
          <ul className="divide-y">
            {rows.map((s) => {
              const who = s.name || "Anônimo"
              return (
                <li key={s.key} className="flex gap-3 px-6 py-4">
                  <div className="bg-secondary text-secondary-foreground grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold">{who.slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="font-medium">{who}</span>
                      <span className="text-muted-foreground text-xs">{s.date}</span>
                      {s.pending && <Badge variant="outline">pendente</Badge>}
                      {s.status && <Badge variant="secondary">{STATUS_LABELS[s.status]}</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm break-words whitespace-pre-wrap">{s.text}</p>
                    {editor && s.id && s.status && (
                      <div className="mt-2 w-44">
                        <Select value={s.status} onValueChange={(v) => void changeStatus(s.id!, v as SuggestionStatus)}>
                          <SelectTrigger aria-label="Alterar status" className="h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {STATUSES.map((st) => <SelectItem key={st} value={st}>{STATUS_LABELS[st]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
