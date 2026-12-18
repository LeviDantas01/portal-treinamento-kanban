export type Card = { id: string; t: string; d: string; tag: string }
export type Column = { name: string; color: string; cards: Card[] }
export type Branch = { name: string; color: string; items: string[] }
export type Suggestion = { name: string; text: string; date: string }
export type BoardState = { version: number; cols: Column[]; branches: Branch[]; suggestions: Suggestion[] }

export const STORAGE_KEY = "portal-kanban"

// Para publicar uma atualização do quadro: editar o DEFAULT e subir BOARD_VERSION.
export const BOARD_VERSION = 28

type RawCard = Omit<Card, "id"> & { id?: string }
type RawState = Omit<BoardState, "cols"> & { cols: (Omit<Column, "cards"> & { cards: RawCard[] })[] }

export const DEFAULT: RawState = {
  version: BOARD_VERSION,
  cols: [
    { name: "Concluído", color: "#16a34a", cards: [
      { t: "Fase 0 — Setup", d: "Next.js, login, banco, CI", tag: "14/12" },
      { t: "Fase 1 — Cursos e admin", d: "Cursos, módulos, aulas, configurações", tag: "14/12" },
      { t: "Fase 2 — Aluno e progresso", d: "Player, retomada, prazo, expiração", tag: "14/12" },
      { t: "Regras de negócio", d: "Documento atualizado p/ chefia (LMS)", tag: "15/12" },
      { t: "Redesenho das fases", d: "Prompts 03–09 do Kiro prontos", tag: "15/12" },
      { t: "Sincronização da documentação", d: "PR #8: docs da master na develop, prompts antigos removidos", tag: "15/12" },
      { t: "Fase 3 — Organizações e trilhas", d: "Papéis, grupos, trilhas, isolamento, arquivar curso (PR #12)", tag: "15/12" },
      { t: "Fase 4 — Tipos de aula", d: "SCORM, PDF, Word, imagens, link; arquivo autenticado (PR #23)", tag: "15/12" },
      { t: "Correções da Fase 4", d: "Acentos do seed, galeria de imagens, status na hora e SCORM sem recarregar (PR #25, issue #24)", tag: "16/12" },
      { t: "Correção do botão Próxima", d: "Após concluir aula opcional, o botão aparecia liberado com a próxima obrigatória ainda bloqueada; agora só libera quando a sequência permite (PR #27, issue #26)", tag: "16/12" },
      { t: "Primeiro deploy (MVP interno)", d: "Fases 0–4 e correções levadas da develop para a master, que agora alimenta a publicação no Coolify (PR #32)", tag: "16/12" },
      { t: "Fase 5 — Exercícios e avaliações", d: "Exercícios com feedback, avaliações de módulo e final com marco de reprovação, certificado em PDF com verificação pública e carga horária configurável por curso; correções da revisão incluídas (banco de perguntas em curso publicado, marcos visíveis ao admin da organização em cursos globais e ordem de aulas e exercícios no módulo — issues #29, #30, #31); mesclada na develop (PR #28)", tag: "16/12" },
      { t: "Correção da troca de senha obrigatória", d: "Após redefinir a senha na troca obrigatória do primeiro acesso, o usuário continuava na mesma tela; agora segue direto para a página inicial com os cursos, com teste automatizado do fluxo; mesclada na develop (issue #33, PR #34)", tag: "17/12" },
      { t: "Release de 17/12 (Fase 5 em produção)", d: "Exercícios, avaliações, histórico de reprovações, certificado e a correção da troca de senha levados da develop para a master e publicados no Coolify (PR #36); a partir de agora o release develop → master passa a ser diário, com validação das correções e testes antes de publicar", tag: "17/12" },
      { t: "Fase 6 — Discussão", d: "Núcleos de discussão por curso e por tema, com tópicos e respostas, moderação (fixar, fechar e ocultar, sempre com registro), avisos no sino do cabeçalho, busca dentro dos núcleos que a pessoa pode ver e isolamento por organização; regras da fase registradas na documentação; mesclada na develop e publicada em produção no release da noite de 17/12 (PR #40, PR #41, PR #49)", tag: "17/12" },
      { t: "Revisão geral do portal e do quadro", d: "Conferência item a item da revisão de bugs, segurança e documentação: progresso, exclusão de histórico, login, SCORM isolado, isolamento entre organizações e atualização do quadro resolvidos; o que sobrou (documentação e limpeza) segue em nova issue (issue #9 fechada, #44)", tag: "17/12" },
      { t: "Correção do horário em \"Arquivos da aula\"", d: "O horário de envio dos arquivos aparecia com 3 horas a mais (fuso UTC); agora mostra sempre o horário de Brasília, e uma verificação automática garante que nenhuma outra tela do portal exiba data ou hora sem o fuso de Brasília; a confirmação final é feita em produção (issue #39, PR #48)", tag: "17/12" },
      { t: "Release de 17/12 (noite) — Fase 6 em produção", d: "Núcleos de discussão da fase 6 e as correções da posição do exercício e do horário dos arquivos levados da develop para a master e publicados no Coolify, junto com a atualização do banco da discussão (PR #49)", tag: "17/12" },
      { t: "Testes em produção — release 17/12 (Fase 6)", d: "Roteiro de testes manuais do release da noite conferido por completo no ambiente publicado: atualização do banco, núcleos de discussão, respostas e avisos no sino, fixar e ocultar com registro na moderação, busca, bloqueio para quem não está matriculado, isolamento entre organizações e as correções da posição do exercício para o aluno e do horário dos arquivos — tudo aprovado (issue #50)", tag: "17/12" },
      { t: "Correção da posição do exercício no módulo", d: "Encontrado no teste do release: o exercício movido entre as aulas era liberado na posição certa, mas o aluno o via depois da última aula. Corrigido, publicado e confirmado em produção — o aluno vê o exercício logo depois da aula em que foi colocado, com a aula seguinte bloqueada até concluí-lo (PR #48, PR #49). A tela do módulo no admin e a contagem da aula opcional seguiram para um cartão próprio (issue #38 fechada, #51)", tag: "18/12" },
      { t: "Correção da exclusão de curso", d: "Achado na revisão da fase 6: a exclusão de curso falhava para todo curso criado depois da Discussão. Agora o curso sem conversas é excluído normalmente, junto com o seu núcleo vazio; o curso que já tem discussão não pode ser excluído — o admin vê o aviso e a opção de arquivar, preservando as conversas (issue #45, PR #52)", tag: "18/12" },
      { t: "Correções de permissão na Discussão", d: "Achados na revisão da fase 6: o gestor de uma organização agora modera só os núcleos da própria organização — em temas globais pode ler e responder, mas não fixa, fecha nem oculta — e o administrador geral passou a abrir e moderar os núcleos de discussão de qualquer curso (issues #46, #47, PR #52)", tag: "18/12" },
      { t: "Ajustes de tela da Discussão", d: "Achados no teste da fase 6: o autor não vê mais os botões Editar e Apagar em conteúdo que passou pela moderação, e a fila de moderação mostra \"Resposta oculta\" corretamente (issue #43, PR #52)", tag: "18/12" },
      { t: "Release de 18/12 — correções da Discussão", d: "Correções da exclusão de curso, das permissões de moderação e dos ajustes de tela da Discussão levadas da develop para a master e publicadas no Coolify, sem atualização de banco (PR #53)", tag: "18/12" },
      { t: "Fase 7 — Relatórios", d: "Quatro relatórios para a administração — progresso por organização, grupo, trilha, curso e aluno (matriculados, em andamento, concluídos, expirados, percentual médio, prazo restante e última atividade), avaliações e exercícios (notas, tentativas e marcos de reprovação; exercício só como participação), certificados emitidos com código de verificação e Discussão (núcleos ativos e tópicos recentes, só com contagens, sem expor conteúdo oculto). Filtros por período, organização (só para o administrador geral), grupo, trilha e curso, com paginação, e exportação em planilha CSV igual à tela, abrindo direto no Excel. O percentual de progresso conta só os itens obrigatórios, o mesmo que o aluno vê. A diferença de Sim/Não entre tela e planilha foi corrigida antes do merge; mesclada na develop com a documentação da fase (PR #55, PR #58, issue #56)", tag: "18/12" },
      { t: "Exercícios na tela do módulo do admin", d: "A página do módulo no admin agora lista aulas e exercícios na ordem real, a mesma que o aluno vê; e a contagem de progresso passou a considerar só os itens obrigatórios, igual em todas as telas e nos relatórios. Entrou junto com a Fase 7 (PR #55, issue #51 fechada)", tag: "18/12" },
      { t: "Release de 18/12 (tarde) — Fase 7 em produção", d: "Relatórios da Fase 7, a tela do módulo do admin e a documentação da fase levados da develop para a master e publicados no Coolify, com atualização do banco só para acelerar as consultas dos relatórios, sem mexer em dados (PR #59)", tag: "18/12" },
      { t: "Filtro de trilha no relatório de certificados", d: "Corrigido: com o filtro de trilha, os relatórios de certificados, progresso e avaliações passam a usar o mesmo critério — só entram alunos que receberam a trilha (diretamente, pelo grupo ou pela organização) e que fazem cursos dela. Os resultados de progresso e avaliações continuam iguais; o de certificados deixa de mostrar quem concluiu o curso sem ter a trilha. Mesclado na develop (PR #60) e publicado em produção no release de 18/12 à noite, sem mudança de tela nem de banco (PR #61, issue #57 fechada)", tag: "18/12" },
      { t: "Aviso de prazo", d: "Decidido: o aluno é avisado por e-mail 5 dias antes de o prazo do curso expirar, com a antecedência ajustável no painel. Entra na Fase 8 (convites e e-mails)", tag: "18/12" },
    ] },
    { name: "Em andamento", color: "#2563eb", cards: [
      { t: "Testes em produção — release 17/12", d: "Roteiro de testes manuais do que entrou no release (troca de senha, login dos três papéis, exercícios e avaliações, prazo da matrícula, certificado) sendo conferido no ambiente publicado; o item de ordem no módulo falhou, foi corrigido (PR #48) e publicado no release da noite (issues #37, #38)", tag: "17/12" },
      { t: "Pendências da revisão: documentação e limpeza", d: "A retirada do modelo antigo de quiz da documentação e a marcação dos pontos já decididos nas fases 3 a 6 foram concluídas com a documentação da Fase 7 (PR #58). Seguem pendentes: definir qual é a fonte única das regras e do mapa (hoje em três cópias), apagar branches já mescladas e evitar que \"Comunicar alterações\" falhe com o quadro grande (issue #44)", tag: "18/12" },
    ] },
    { name: "Planejado", color: "#9333ea", cards: [
      { t: "Fase 8 — Convites e e-mails", d: "Escopo detalhado e decisões fechadas, pronta para começar. Convite por e-mail com papel, organização e matrículas já definidos (link de uso único com validade, reenviar e cancelar; quem já tem conta não recebe convite); \"Esqueci a senha\" no login, sem revelar quem tem conta; e-mails de convite, senha, matrícula e trilha atribuída, aviso de prazo (5 dias antes), certificado emitido e resposta na discussão (desligado por padrão, cada pessoa pode ligar), com nome e logo da organização. Envio por um provedor de e-mail transacional; falha no envio não trava o uso, fica registrada e é tentada de novo pela rotina diária, com tela de acompanhamento para a administração geral (PR #62)", tag: "18/12" },
      { t: "Fase 9 — Release", d: "Backup testado, Coolify, checklist", tag: "" },
    ] },
    { name: "Aguardando decisão", color: "#d97706", cards: [
      { t: "Certificado de trilha", d: "Emitir além do certificado de curso?", tag: "chefia" },
      { t: "Papel de instrutor", d: "Criar se a equipe de conteúdo crescer", tag: "chefia" },
      { t: "Modelo comercial", d: "Licença/cobrança p/ outras unidades", tag: "chefia" },
    ] },
  ],
  branches: [
    { name: "Organizações", color: "#2563eb", items: ["Admin da organização", "Grupos", "Isolamento de dados", "Customização (logo/cor)", "Vendável p/ outras unidades"] },
    { name: "Conteúdo", color: "#16a34a", items: ["Cursos e módulos", "Trilhas de conhecimento", "Klingo e KLIS (primeiros)", "Aulas: vídeo, SCORM, Word, PDF, imagens, link"] },
    { name: "Aluno", color: "#9333ea", items: ["Convite e matrícula", "Progresso e prazo de 30 dias", "Exercícios (prática)", "Avaliações (nota e marco)", "Certificado verificável"] },
    { name: "Comunidade", color: "#db2777", items: ["Discussão por tema", "Discussão por curso", "Moderação", "Busca nas discussões", "Avisos no sino"] },
    { name: "Gestão", color: "#d97706", items: ["Relatórios por org/grupo/trilha", "Convites e e-mails", "Aviso de prazo", "Backup e release (Coolify)"] },
  ],
  suggestions: [],
}

export const uid = () => Math.random().toString(36).slice(2, 10)
const HEX = /^#[0-9a-fA-F]{6}$/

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
    suggestions: Array.isArray(s.suggestions) ? s.suggestions : [],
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
        found.d = dk.d; found.tag = dk.tag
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
