import { Palette, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { Branch } from "@/data"
import type { BranchHandlers } from "./MindMap"

export function Structure({ branches, ...h }: BranchHandlers & { branches: Branch[] }) {
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground max-w-2xl text-sm">
          Fonte única do mapa mental. Edite ramos e itens aqui ou direto no mapa — os dois ficam sincronizados. Para levar as mudanças ao repositório, use <strong className="text-foreground font-medium">Dados → Comunicar alterações</strong>.
        </p>
        <Button onClick={h.onAddBranch}><Plus /> Novo ramo</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {branches.map((b, bi) => (
          <Card key={bi} className="gap-0 overflow-hidden py-0">
            <CardHeader className="flex flex-row items-center gap-3 border-b px-4 py-3">
              <span className="h-8 w-1 rounded-full" style={{ background: b.color }} />
              <div className="flex-1">
                <div className="font-semibold">{b.name}</div>
                <div className="text-muted-foreground text-xs">{b.items.length} {b.items.length === 1 ? "item" : "itens"}</div>
              </div>
              <Button variant="outline" size="sm" onClick={() => h.onEditBranch(bi)}><Palette /> Editar</Button>
              <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive" aria-label={`Excluir ramo ${b.name}`} onClick={() => h.onDeleteBranch(bi)}><Trash2 /></Button>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y">
                {b.items.map((it, ii) => (
                  <li key={ii} className="group hover:bg-muted/50 flex items-center gap-2 px-4 py-2 text-sm">
                    
                    <Badge variant="secondary" className="w-6 justify-center rounded-full px-0 tabular-nums">{ii + 1}</Badge>
                    <span className="flex-1">{it}</span>
                    <Button variant="ghost" size="icon-sm" className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100" aria-label="Editar item" onClick={() => h.onEditItem(bi, ii)}><Pencil /></Button>
                    <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 focus-visible:opacity-100" aria-label="Excluir item" onClick={() => h.onDeleteItem(bi, ii)}><Trash2 /></Button>
                  </li>
                ))}
                {b.items.length === 0 && <li className="text-muted-foreground px-4 py-4 text-sm">Nenhum item neste ramo.</li>}
              </ul>
              <div className="border-t p-2">
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => h.onAddItem(bi)}><Plus /> Adicionar item</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
