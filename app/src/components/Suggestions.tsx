import { useState } from "react"
import { CircleDot, MessageSquarePlus, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Suggestion } from "@/data"

type Props = { items: Suggestion[]; onRegister: (name: string, text: string) => void; onIssue: (text: string) => void }

export function Suggestions({ items, onRegister, onIssue }: Props) {
  const [name, setName] = useState("")
  const [text, setText] = useState("")
  const empty = !text.trim()
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Nova sugestão</CardTitle>
          <CardDescription>Registre neste navegador ou abra uma issue no GitHub para a equipe acompanhar.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="sug-name">Seu nome <span className="text-muted-foreground font-normal">(opcional)</span></Label>
            <Input id="sug-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Muso" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sug-text">Sugestão</Label>
            <Textarea id="sug-text" rows={5} className="min-h-28" value={text} onChange={(e) => setText(e.target.value)} placeholder="Descreva a sugestão ou a modificação pedida…" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={empty} onClick={() => { onRegister(name.trim(), text.trim()); setText("") }}><Save /> Registrar</Button>
            <Button variant="outline" disabled={empty} onClick={() => onIssue(text.trim())}><CircleDot /> Enviar como issue</Button>
          </div>
        </CardContent>
      </Card>
      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-5">
          <CardTitle>Registradas neste navegador</CardTitle>
          <CardDescription>{items.length} {items.length === 1 ? "sugestão" : "sugestões"}</CardDescription>
        </CardHeader>
        {items.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center gap-2 px-6 py-14 text-sm">
            <MessageSquarePlus className="size-8 opacity-40" />
            Nenhuma sugestão registrada ainda.
          </div>
        ) : (
          <ul className="divide-y">
            {[...items].reverse().map((s, i) => {
              const who = s.name || "Anônimo"
              return (
                <li key={i} className="flex gap-3 px-6 py-4">
                  <div className="bg-secondary text-secondary-foreground grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold">{who.slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 text-sm"><span className="font-medium">{who}</span><span className="text-muted-foreground text-xs">{s.date}</span></div>
                    <p className="text-muted-foreground mt-1 text-sm whitespace-pre-wrap">{s.text}</p>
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
