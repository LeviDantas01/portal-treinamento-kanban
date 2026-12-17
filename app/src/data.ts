export type Card = { id: string; t: string; d: string; tag: string }
export type Column = { name: string; color: string; cards: Card[] }
export type Branch = { name: string; color: string; items: string[] }
export type SuggestionStatus = "nova" | "vista" | "virou_issue" | "descartada"
export type Suggestion = {
  id?: string; name: string; text: string; date: string
  status?: SuggestionStatus; clientId?: string
}
export type BoardState = { version: number; cols: Column[]; branches: Branch[]; suggestions: Suggestion[] }

export const STORAGE_KEY = "portal-kanban"

// Para publicar uma atualização do quadro: editar o DEFAULT e subir BOARD_VERSION.
export const BOARD_VERSION = 14

type RawCard = Omit<Card, "id"> & { id?: string }
type RawState = Omit<BoardState, "cols"> & { cols: (Omit<Column, "cards"> & { cards: RawCard[] })[] }

export const DEFAULT: RawState = {
  version: BOARD_VERSION,
  cols: [
    { name: "Concluído", color: "#16a34a", cards: [
      { id: "fase-0-setup", t: "Fase 0 — Setup", d: "Next.js, login, banco, CI", tag: "14/12" },
      { id: "fase-1-cursos-admin", t: "Fase 1 — Cursos e admin", d: "Cursos, módulos, aulas, configurações", tag: "14/12" },
      { id: "fase-2-aluno-progresso", t: "Fase 2 — Aluno e progresso", d: "Player, retomada, prazo, expiração", tag: "14/12" },
      { id: "regras-de-negocio", t: "Regras de negócio", d: "Documento atualizado p/ chefia (LMS)", tag: "15/12" },
      { id: "redesenho-das-fases", t: "Redesenho das fases", d: "Prompts 03–09 do Kiro prontos", tag: "15/12" },
      { id: "sincronizacao-documentacao", t: "Sincronização da documentação", d: "PR #8: docs da master na develop, prompts antigos removidos", tag: "15/12" },
      { id: "fase-3-organizacoes-trilhas", t: "Fase 3 — Organizações e trilhas", d: "Papéis, grupos, trilhas, isolamento, arquivar curso (PR #12)", tag: "15/12" },
      { id: "fase-4-tipos-de-aula", t: "Fase 4 — Tipos de aula", d: "SCORM, PDF, Word, imagens, link; arquivo autenticado (PR #23)", tag: "15/12" },
      { id: "correcoes-fase-4", t: "Correções da Fase 4", d: "Acentos do seed, galeria de imagens, status na hora e SCORM sem recarregar (PR #25, issue #24)", tag: "16/12" },
      { id: "correcao-botao-proxima", t: "Correção do botão Próxima", d: "Após concluir aula opcional, o botão aparecia liberado com a próxima obrigatória ainda bloqueada; agora só libera quando a sequência permite (PR #27, issue #26)", tag: "16/12" },
      { id: "primeiro-deploy-mvp", t: "Primeiro deploy (MVP interno)", d: "Fases 0–4 e correções levadas da develop para a master, que agora alimenta a publicação no Coolify (PR #32)", tag: "16/12" },
      { id: "fase-5-exercicios-avaliacoes", t: "Fase 5 — Exercícios e avaliações", d: "Exercícios com feedback, avaliações de módulo e final com marco de reprovação, certificado em PDF com verificação pública e carga horária configurável por curso; correções da revisão incluídas (banco de perguntas em curso publicado, marcos visíveis ao admin da organização em cursos globais e ordem de aulas e exercícios no módulo — issues #29, #30, #31); mesclada na develop (PR #28)", tag: "16/12" },
    ] },
    { name: "Em andamento", color: "#2563eb", cards: [
    ] },
    { name: "Planejado", color: "#9333ea", cards: [
      { id: "fase-6-discussao", t: "Fase 6 — Discussão", d: "Núcleos por tema e curso", tag: "" },
      { id: "fase-7-relatorios", t: "Fase 7 — Relatórios", d: "Por organização/grupo/trilha, CSV", tag: "" },
      { id: "fase-8-convites-emails", t: "Fase 8 — Convites e e-mails", d: "Convite, aviso de prazo", tag: "" },
      { id: "fase-9-release", t: "Fase 9 — Release", d: "Backup testado, Coolify, checklist", tag: "" },
    ] },
    { name: "Aguardando decisão", color: "#d97706", cards: [
      { id: "aviso-de-prazo", t: "Aviso de prazo", d: "Quantos dias antes avisar o aluno?", tag: "chefia" },
      { id: "certificado-de-trilha", t: "Certificado de trilha", d: "Emitir além do certificado de curso?", tag: "chefia" },
      { id: "papel-de-instrutor", t: "Papel de instrutor", d: "Criar se a equipe de conteúdo crescer", tag: "chefia" },
      { id: "modelo-comercial", t: "Modelo comercial", d: "Licença/cobrança p/ outras unidades", tag: "chefia" },
    ] },
  ],
  branches: [
    { name: "Organizações", color: "#2563eb", items: ["Admin da organização", "Grupos", "Isolamento de dados", "Customização (logo/cor)", "Vendável p/ outras unidades"] },
    { name: "Conteúdo", color: "#16a34a", items: ["Cursos e módulos", "Trilhas de conhecimento", "Klingo e KLIS (primeiros)", "Aulas: vídeo, SCORM, Word, PDF, imagens, link"] },
    { name: "Aluno", color: "#9333ea", items: ["Convite e matrícula", "Progresso e prazo de 30 dias", "Exercícios (prática)", "Avaliações (nota e marco)", "Certificado verificável"] },
    { name: "Comunidade", color: "#db2777", items: ["Discussão por tema", "Discussão por curso", "Moderação"] },
    { name: "Gestão", color: "#d97706", items: ["Relatórios por org/grupo/trilha", "Convites e e-mails", "Aviso de prazo", "Backup e release (Coolify)"] },
  ],
  suggestions: [],
}

/** Ids dos cartões do DEFAULT (Fixed_Cards), cuja etiqueta é sincronizada. */
export const FIXED_IDS: ReadonlySet<string> = new Set(
  DEFAULT.cols.flatMap((c) => c.cards.map((k) => k.id).filter((id): id is string => !!id)),
)
export const isFixed = (id: string): boolean => FIXED_IDS.has(id)

export const uid = () => Math.random().toString(36).slice(2, 10)
const HEX = /^#[0-9a-fA-F]{6}$/

const STATUSES: readonly string[] = ["nova", "vista", "virou_issue", "descartada"]

function normalizeSuggestion(x: Suggestion): Suggestion {
  const out: Suggestion = { name: String(x?.name ?? ""), text: String(x?.text ?? ""), date: String(x?.date ?? "") }
  if (x?.id) out.id = String(x.id)
  if (x?.status && STATUSES.includes(x.status)) out.status = x.status
  if (x?.clientId) out.clientId = String(x.clientId)
  return out
}

/** Garante formato válido, cores seguras e id em todos os cartões. */
export function normalize(s: RawState): BoardState {
  return {
    version: s.version ?? 1,
    cols: s.cols.map((c) => ({
      name: String(c.name ?? ""),
      color: HEX.test(c.color ?? "") ? c.color : "#2563eb",
      cards: (Array.isArray(c.cards) ? c.cards : []).map((k) => ({
        id: k.id || uid(), t: String(k.t ?? ""), d: String(k.d ?? ""), tag: String(k.tag ?? ""),
      })),
    })),
    branches: (s.branches ?? []).map((b) => ({
      name: String(b.name ?? ""),
      color: HEX.test(b.color ?? "") ? b.color : "#2563eb",
      items: Array.isArray(b.items) ? b.items.map(String) : [],
    })),
    suggestions: Array.isArray(s.suggestions) ? s.suggestions.map(normalizeSuggestion) : [],
  }
}

export const freshDefault = () => normalize(structuredClone(DEFAULT))

// Versionamento do quadro: quem já abriu/editou a página tem o estado salvo
// no navegador e não veria atualizações publicadas. A cada nova versão
// (BOARD_VERSION), mescla o que falta do DEFAULT — colunas e cartões novos
// entram, cartões conhecidos têm descrição/etiqueta/coluna atualizadas —
// preservando cartões próprios, edições de título, ramos e sugestões locais.
function migrate(state: RawState): RawState {
  if ((state.version || 1) >= BOARD_VERSION) return state
  for (const dc of DEFAULT.cols) {
    let col = state.cols.find((c) => c.name === dc.name)
    if (!col) { col = { name: dc.name, color: dc.color, cards: [] }; state.cols.push(col) }
    for (const dk of dc.cards) {
      const found = state.cols.flatMap((c) => c.cards || []).find((k) => k.t === dk.t)
      if (!found) col.cards.push(structuredClone(dk))
      else {
        found.id = dk.id; found.d = dk.d; found.tag = dk.tag
        const from = state.cols.find((c) => (c.cards || []).includes(found))
        if (from && from !== col) { from.cards = from.cards.filter((k) => k !== found); col.cards.push(found) }
      }
    }
  }
  state.cols = state.cols.filter((c) => c.name !== "Próxima" || (c.cards || []).length > 0)
  state.version = BOARD_VERSION
  return state
}

export function loadState(): BoardState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null")
    if (raw && Array.isArray(raw.cols)) return normalize(migrate(raw))
  } catch { /* estado corrompido: volta ao padrão */ }
  return freshDefault()
}

export function parseImport(text: string): BoardState {
  const s = JSON.parse(text)
  if (!s || !Array.isArray(s.cols) || !Array.isArray(s.branches)) throw new Error("formato")
  return normalize(s)
}

export const REPO_ISSUES = "https://github.com/LeviDantas01/portal-treinamento-kanban/issues/new"
export const NOTION_URL = "https://great-child-6e5.notion.site/Portal-de-Treinamento-LMS-de-Educa-o-Corporativa-437325f02a1780dc99f4e82b9945f261"
