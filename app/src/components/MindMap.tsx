import { GraduationCap, MoreHorizontal, Palette, Pencil, Plus, Trash2, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Branch } from "@/data"

export type BranchHandlers = {
  onAddItem: (bi: number) => void
  onEditItem: (bi: number, ii: number) => void
  onDeleteItem: (bi: number, ii: number) => void
  onEditBranch: (bi: number) => void
  onDeleteBranch: (bi: number) => void
  onAddBranch: () => void
}

export function MindMap({ branches, ...h }: BranchHandlers & { branches: Branch[] }) {
  return (
    <div className="bg-card rounded-xl border p-6 md:p-10">
      <div className="flex flex-col items-center">
        <div className="bg-primary text-primary-foreground flex items-center gap-4 rounded-2xl px-6 py-5 shadow-md">
          <div className="bg-primary-foreground/10 grid size-11 place-items-center rounded-xl"><GraduationCap className="size-6" /></div>
          <div>
            <div className="text-lg font-semibold tracking-tight">LMS de Educação Corporativa</div>
            <div className="text-primary-foreground/70 text-sm">fácil de usar, robusto e customizável</div>
          </div>
        </div>
        <div className="bg-border h-8 w-px" />
      </div>
      <div className="relative">
        <div className="bg-border absolute top-0 right-[10%] left-[10%] hidden h-px lg:block" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:pt-8">
          {branches.map((b, bi) => (
            <div key={bi} className="relative">
              <div className="bg-border absolute -top-8 left-1/2 hidden h-8 w-px lg:block" />
              <div className="bg-background group/branch rounded-xl border shadow-xs">
                <div className="flex items-center gap-2 border-b px-3 py-2.5" style={{ background: `${b.color}0f` }}>
                  <span className="size-2.5 rounded-full" style={{ background: b.color }} />
                  <h3 className="flex-1 text-sm font-semibold" style={{ color: b.color }}>{b.name}</h3>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Ações do ramo ${b.name}`}><MoreHorizontal /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => h.onEditBranch(bi)}><Palette /> Renomear e cor</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => h.onAddItem(bi)}><Plus /> Novo item</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => h.onDeleteBranch(bi)}><Trash2 /> Excluir ramo</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <ul className="p-1.5">
                  {b.items.map((it, ii) => (
                    <li key={ii} className="group hover:bg-muted flex items-start gap-2 rounded-md px-2 py-1.5 text-[13px] leading-snug">
                      <span className="mt-[7px] size-1.5 shrink-0 rounded-full opacity-60" style={{ background: b.color }} />
                      <span className="flex-1">{it}</span>
                      <span className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5" aria-label="Editar item" onClick={() => h.onEditItem(bi, ii)}><Pencil className="size-3.5" /></button>
                        <button className="text-muted-foreground hover:text-destructive cursor-pointer p-0.5" aria-label="Excluir item" onClick={() => h.onDeleteItem(bi, ii)}><X className="size-3.5" /></button>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="px-1.5 pb-1.5">
                  <Button variant="ghost" size="sm" className="text-muted-foreground w-full justify-start" onClick={() => h.onAddItem(bi)}><Plus /> Adicionar item</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="text-muted-foreground mt-6 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span>O mapa é gerado da mesma fonte da aba <Badge variant="outline" className="font-normal">Estrutura</Badge> — alterou lá, o mapa muda junto.</span>
        <Button variant="outline" size="sm" onClick={h.onAddBranch}><Plus /> Novo ramo</Button>
      </div>
    </div>
  )
}
