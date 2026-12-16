import { useMemo, useState } from "react"
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type DragStartEvent,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowRightLeft, MoreHorizontal, Pencil, Plus, Tag, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { BoardState, Card, Column } from "@/data"

type Handlers = {
  onAdd: (col: number) => void
  onEdit: (col: number, id: string) => void
  onDelete: (col: number, id: string) => void
  onMove: (from: number, id: string, to: number) => void
}

type Props = Handlers & {
  state: BoardState
  query: string
  setCols: (fn: (cols: Column[]) => Column[]) => void
}

const colId = (i: number) => `col-${i}`

function matches(k: Card, q: string) {
  if (!q) return true
  const s = `${k.t} ${k.d} ${k.tag}`.toLowerCase()
  return q.toLowerCase().split(/\s+/).every((w) => s.includes(w))
}

export function Kanban({ state, query, setCols, ...h }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const filtering = query.trim().length > 0

  const findCol = (id: string, cols: Column[]) => {
    if (id.startsWith("col-")) return Number(id.slice(4))
    return cols.findIndex((c) => c.cards.some((k) => k.id === id))
  }
  const active = useMemo(() => state.cols.flatMap((c) => c.cards.map((k) => ({ k, c }))).find((x) => x.k.id === activeId), [activeId, state.cols])

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id))
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    setCols((cols) => {
      const from = findCol(String(active.id), cols), to = findCol(String(over.id), cols)
      if (from < 0 || to < 0 || from === to) return cols
      const next = cols.map((c) => ({ ...c, cards: [...c.cards] }))
      const idx = next[from].cards.findIndex((k) => k.id === active.id)
      const [card] = next[from].cards.splice(idx, 1)
      const overIdx = next[to].cards.findIndex((k) => k.id === over.id)
      next[to].cards.splice(overIdx < 0 ? next[to].cards.length : overIdx, 0, card)
      return next
    })
  }
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    if (!over) return
    setCols((cols) => {
      const col = findCol(String(active.id), cols)
      if (col < 0 || col !== findCol(String(over.id), cols)) return cols
      const a = cols[col].cards.findIndex((k) => k.id === active.id)
      const b = cols[col].cards.findIndex((k) => k.id === over.id)
      if (a < 0 || b < 0 || a === b) return cols
      return cols.map((c, i) => (i === col ? { ...c, cards: arrayMove(c.cards, a, b) } : c))
    })
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        {state.cols.map((c, ci) => {
          const cards = c.cards.filter((k) => matches(k, query))
          return (
            <ColumnView key={ci} index={ci} col={c} cards={cards} total={c.cards.length} filtering={filtering} cols={state.cols} {...h} />
          )
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 180 }}>
        {active ? <CardView card={active.k} color={active.c.color} overlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}

function ColumnView({ index, col, cards, total, filtering, cols, ...h }: Handlers & { index: number; col: Column; cards: Card[]; total: number; filtering: boolean; cols: Column[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: colId(index), disabled: filtering })
  return (
    <section className={cn("bg-muted/60 flex flex-col rounded-xl border p-2 transition-colors", isOver && "bg-accent ring-ring/40 ring-2")}>
      <header className="flex items-center gap-2 px-2 pt-1.5 pb-3">
        <span className="size-2.5 rounded-full" style={{ background: col.color }} />
        <h3 className="text-sm font-semibold tracking-tight">{col.name}</h3>
        <Badge variant="secondary" className="bg-background rounded-full border px-1.5 tabular-nums">
          {filtering && cards.length !== total ? `${cards.length}/${total}` : total}
        </Badge>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground ml-auto" aria-label={`Adicionar cartão em ${col.name}`} onClick={() => h.onAdd(index)}>
          <Plus />
        </Button>
      </header>
      <SortableContext id={colId(index)} items={cards.map((k) => k.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="flex min-h-24 flex-col gap-2">
          {cards.map((k) => (
            <SortableCard key={k.id} card={k} col={index} color={col.color} cols={cols} disabled={filtering} {...h} />
          ))}
          {cards.length === 0 && (
            <div className="text-muted-foreground flex h-24 items-center justify-center rounded-lg border border-dashed text-xs">
              {filtering ? "Nenhum cartão encontrado" : "Arraste cartões para cá"}
            </div>
          )}
        </div>
      </SortableContext>
      <Button variant="ghost" size="sm" className="text-muted-foreground mt-2 justify-start" onClick={() => h.onAdd(index)}>
        <Plus /> Adicionar cartão
      </Button>
    </section>
  )
}

function SortableCard({ card, col, color, cols, disabled, ...h }: Handlers & { card: Card; col: number; color: string; cols: Column[]; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id, disabled })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} {...attributes} {...listeners}
      className={cn("outline-none", isDragging && "opacity-40")}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e)
        if (e.key === "Enter" && !e.defaultPrevented) h.onEdit(col, card.id)
      }}>
      <CardView card={card} color={color} onOpen={() => h.onEdit(col, card.id)}
        menu={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Ações do cartão"
                className="text-muted-foreground -mr-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onSelect={() => h.onEdit(col, card.id)}><Pencil /> Editar</DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger><ArrowRightLeft /> Mover para</DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {cols.map((c, i) => (
                    <DropdownMenuItem key={i} disabled={i === col} onSelect={() => h.onMove(col, card.id, i)}>
                      <span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => h.onDelete(col, card.id)}><Trash2 /> Excluir</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        } />
    </div>
  )
}

function CardView({ card, color, menu, onOpen, overlay }: { card: Card; color: string; menu?: React.ReactNode; onOpen?: () => void; overlay?: boolean }) {
  return (
    <article onClick={onOpen}
      className={cn(
        "group bg-card relative cursor-grab overflow-hidden rounded-lg border p-3 pl-3.5 shadow-xs transition-all select-none hover:border-foreground/15 hover:shadow-sm active:cursor-grabbing",
        overlay && "rotate-[1.5deg] shadow-lg ring-ring/30 ring-2",
      )}>
      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: color }} />
      <div className="flex items-start gap-2">
        <h4 className="flex-1 text-sm leading-snug font-medium">{card.t}</h4>
        {menu}
      </div>
      {card.d && <p className="text-muted-foreground mt-1 text-[13px] leading-relaxed">{card.d}</p>}
      {card.tag && (
        <Badge variant="outline" className="text-muted-foreground mt-2.5 font-normal">
          <Tag /> {card.tag}
        </Badge>
      )}
    </article>
  )
}
