import { CalendarDays, ExternalLink, FileText, Info } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { NOTION_URL } from "@/data"

const UPDATED = "18/12/2026"

type Section = { id: string; title: string; body: React.ReactNode }

const S = ({ children }: { children: React.ReactNode }) => <strong className="text-foreground font-semibold">{children}</strong>
const UL = ({ children }: { children: React.ReactNode }) => <ul className="marker:text-muted-foreground/60 ml-5 list-disc space-y-2">{children}</ul>

const sections: Section[] = [
  { id: "plataforma", title: "O que é a plataforma", body: <>
    <p>O Portal de Treinamento é uma plataforma de <S>educação corporativa</S> (um LMS, sistema de gestão de aprendizagem), fácil de usar e robusta, customizável e pensada também para ser oferecida como ferramenta para outras unidades e organizações.</p>
    <p>Os cursos dos sistemas <S>Klingo</S> e <S>KLIS</S> são os primeiros conteúdos, não o limite da plataforma. Cada organização pode criar seus próprios cursos, treinamentos e trilhas de conhecimento.</p>
    <p>A plataforma organiza cursos, módulos, aulas, trilhas, exercícios, avaliações, discussão, progresso, prazos e certificados, para que a empresa saiba quem foi treinado, em quê, até onde cada pessoa avançou e quem concluiu dentro do prazo.</p>
  </> },
  { id: "acesso", title: "Organizações, público e acesso", body: <UL>
    <li>A plataforma atende várias <S>organizações</S> (por exemplo, a Wisetech, clínicas, laboratórios e outras unidades que venham a usar a ferramenta).</li>
    <li>Cada organização tem seu <S>administrador</S>, que cria e mantém os cursos, treinamentos, trilhas, grupos e usuários da própria organização.</li>
    <li>Existe também a <S>administração geral</S> da plataforma, responsável pelas organizações, pelos cursos comuns a todas e pelas configurações gerais. A administração é feita por um grupo, não depende de uma única pessoa.</li>
    <li>O aluno pode ser funcionário de uma organização ou pessoa física avulsa, sem vínculo com organização.</li>
    <li>Os dados de uma organização <S>não são visíveis para outra</S> organização: cursos, trilhas, usuários, discussões e relatórios ficam isolados por organização. Cursos comuns só aparecem para quem foi matriculado neles.</li>
    <li>A plataforma é <S>customizável</S> por organização, por exemplo com nome, logo e cores próprias.</li>
    <li>O cadastro é <S>somente por convite</S>. Não existe cadastro aberto.</li>
    <li>Ter conta não dá acesso automático a nenhum curso. O acesso é sempre por <S>matrícula</S>: cada aluno só enxerga e cursa aquilo em que foi matriculado.</li>
  </UL> },
  { id: "cursos", title: "Cursos, módulos e trilhas", body: <UL>
    <li>O administrador da organização cria novos cursos e treinamentos para a sua organização. A administração geral pode criar cursos comuns, como os de Klingo e KLIS.</li>
    <li>Dentro de cada curso, o conteúdo é dividido em <S>módulos</S>. Nos cursos de sistema, os módulos seguem as funções de trabalho (por exemplo, recepção, laboratório e faturamento).</li>
    <li>Nem todo módulo é obrigatório para todo aluno. Por exemplo, uma recepcionista não precisa concluir o módulo de faturamento.</li>
    <li>Módulos e aulas <S>obrigatórios</S> seguem ordem sequencial: o aluno só avança depois de concluir a etapa anterior. Módulos e aulas <S>opcionais</S> ficam abertos, sem travar o avanço e sem serem exigidos para a conclusão.</li>
    <li><S>Trilhas de conhecimento</S> agrupam cursos em uma sequência de formação. Uma trilha pode ser vinculada a uma <S>organização</S>, a um <S>grupo da organização</S> (por exemplo, recepção ou laboratório) ou a um <S>usuário</S> específico. Quem é alcançado pela trilha é matriculado nos cursos dela.</li>
    <li>No curso de Klingo, a estrutura prevista começa por fundamentos, comum a todos, e segue pelas áreas de trabalho: agendamento, recepção, consultório, autorizações, laboratório e laudos, internação e centro cirúrgico, faturamento, financeiro, suprimentos, relacionamento e gestão, encerrando com configurações, voltado ao perfil mais avançado.</li>
  </UL> },
  { id: "formatos", title: "Formatos de aula", body: <>
    <p>Uma aula pode ser apresentada em diferentes formatos:</p>
    <div className="flex flex-wrap gap-2">
      {["Vídeo, por link", "HTML padrão SCORM (ex.: gerado de apresentação)", "Documento Word", "Documento PDF", "Imagens anexadas à aula", "Link para página externa"].map((f) => (
        <Badge key={f} variant="outline" className="bg-muted/40 px-2.5 py-1 text-[13px] font-normal">{f}</Badge>
      ))}
    </div>
    <p>O progresso e a conclusão são registrados para todos os formatos, respeitando a ordem sequencial dos itens obrigatórios. Cada formato tem sua regra de conclusão, sempre conferida pela plataforma:</p>
    <UL>
      <li><S>Vídeo:</S> concluído quando o aluno assiste a pelo menos 90% do vídeo.</li>
      <li><S>SCORM:</S> concluído quando o próprio conteúdo informa que o aluno terminou ou foi aprovado.</li>
      <li><S>Word, PDF, imagens e link:</S> concluídos quando o aluno marca <S>“Li e entendi”</S>, com registro da data.</li>
    </UL>
    <p>Os arquivos das aulas só podem ser abertos por quem está matriculado no curso, e cada tipo de arquivo tem um tamanho máximo. O conteúdo SCORM roda isolado do restante do portal, sem acesso aos dados do aluno.</p>
  </> },
  { id: "discussao", title: "Núcleos de discussão", body: <UL>
    <li>A plataforma tem <S>núcleos de discussão por tema e por curso</S>, para dúvidas e troca de experiências entre os alunos.</li>
    <li>Só participa quem tem acesso àquele curso ou àquela organização. Discussão de uma organização não é visível para outra.</li>
    <li>No núcleo do curso participa quem está <S>matriculado</S> naquele curso, enquanto o curso estiver publicado. Matrícula ainda não iniciada conta como ativa; quem teve a matrícula <S>expirada continua lendo</S>, mas não publica mais. Aluno sem organização fica fora da discussão.</li>
    <li>Os núcleos por tema ficam na organização; um tema comum só aparece para as organizações liberadas para ele. Não há discussão aberta sem login.</li>
    <li>O texto aceita formatação simples (negrito, itálico, listas e links) e é limpo pela plataforma antes de ser guardado e exibido, sem scripts nem conteúdo perigoso.</li>
    <li>O autor pode <S>editar ou apagar a própria mensagem em até 30 minutos</S>. Ele não apaga um tópico que já tem resposta de outra pessoa nem uma mensagem que passou pela moderação — nesses casos só a moderação age.</li>
    <li>A administração da organização modera os núcleos da própria organização, e a administração geral modera todos: pode <S>fixar, fechar e ocultar</S> tópicos e respostas. Ocultar nunca apaga, e toda ação de moderação fica registrada de forma permanente.</li>
    <li>Para o aluno, a resposta oculta aparece apenas como “mensagem removida pela moderação”, sem o texto, e o tópico oculto some da lista e da busca.</li>
    <li>Quem participa de um tópico recebe um <S>aviso no sino</S> do cabeçalho quando chega resposta nova (sem e-mail nesta versão; com a etapa de convites e e-mails, cada pessoa poderá ligar também o aviso por e-mail, que vem desligado), e a busca procura só nos núcleos que a pessoa pode ver.</li>
  </UL> },
  { id: "avaliacoes", title: "Exercícios e avaliações", body: <>
    <p>Exercícios de aprendizado e avaliações são <S>tópicos distintos</S>:</p>
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-lg border p-4">
        <div className="text-foreground mb-2 font-semibold">Exercício de aprendizado</div>
        <p>Serve para praticar. O aluno recebe retorno imediato, com a explicação das respostas, pode repetir quantas vezes quiser e não é reprovado. Exercício não trava o avanço no curso.</p>
      </div>
      <div className="rounded-lg border p-4">
        <div className="text-foreground mb-2 font-semibold">Avaliação</div>
        <p>Serve para medir e registrar o resultado. Pode existir ao final de um módulo e ao final do curso.</p>
      </div>
    </div>
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-left text-sm">
        <tbody className="divide-y">
          {[
            ["Tipos de pergunta", "Múltipla escolha (uma alternativa correta) e verdadeiro ou falso. Sem dissertativas nesta versão, pois exigiriam correção manual."],
            ["Quantidade", "De 5 a 10 perguntas por avaliação, sorteadas de um banco de perguntas e embaralhadas a cada tentativa."],
            ["Nota mínima", "70%, ajustável pela administração."],
            ["Tentativas", "Ilimitadas dentro do prazo do curso; vale a melhor nota. Ao enviar, o aluno vê a nota e revisa pergunta a pergunta, com a explicação da resposta correta."],
            ["Reprovação", "O aluno refaz a avaliação desde o início. A reprovação fica registrada como marco no histórico (data, avaliação, nota e número da tentativa) e aprovar depois não apaga esse registro."],
          ].map(([k, v]) => (
            <tr key={k} className="align-top">
              <th className="bg-muted/50 text-foreground w-40 px-4 py-3 font-medium">{k}</th>
              <td className="px-4 py-3">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </> },
  { id: "prazo", title: "Prazo, progresso e conclusão", body: <UL>
    <li>Ao iniciar um curso, o aluno tem <S>30 dias</S> para concluí-lo. O prazo é configurável: existe um prazo padrão da plataforma e, quando necessário, um prazo próprio por curso ou trilha.</li>
    <li>O aluno será <S>avisado por e-mail 5 dias antes</S> de o prazo expirar; a antecedência pode ser ajustada no painel. O aviso chega uma única vez por matrícula e só para matrícula e usuário ativos (entra com a etapa de convites e e-mails).</li>
    <li>Se o prazo vencer sem a conclusão, a tentativa expira e o aluno <S>recomeça do zero</S>, apagando todo o progresso da tentativa anterior, inclusive avaliações já aprovadas. O histórico expirado fica guardado só para consulta da administração.</li>
    <li>Um módulo só é concluído quando suas etapas obrigatórias são concluídas e, havendo avaliação do módulo, ela é aprovada.</li>
    <li>O curso só é concluído quando todas as exigências obrigatórias são cumpridas dentro do prazo, incluindo a avaliação final, quando houver.</li>
    <li>Conteúdo opcional não substitui etapa obrigatória pendente.</li>
  </UL> },
  { id: "certificado", title: "Certificado", body: <UL>
    <li>Ao concluir o curso completo dentro do prazo, o aluno recebe um <S>certificado</S> digital com nome do aluno, curso, organização, carga horária, data de conclusão e código de verificação.</li>
    <li>Qualquer pessoa pode conferir a autenticidade pelo código, em página pública da plataforma.</li>
    <li>Não há certificado por módulo avulso.</li>
  </UL> },
  { id: "admin", title: "Administração e relatórios", body: <UL>
    <li>Administração geral: organizações, cursos comuns, configurações gerais e visão de toda a plataforma.</li>
    <li>Administrador da organização: cursos, trilhas, grupos, usuários, matrículas e relatórios <S>somente da própria organização</S>.</li>
    <li>Há quatro <S>relatórios</S>: <S>progresso</S> (por organização, grupo, trilha, curso e aluno: matriculados, em andamento, concluídos, expirados, percentual médio, prazo restante e última atividade), <S>avaliações e exercícios</S> (notas, tentativas e marcos de reprovação; nos exercícios, só se o aluno participou), <S>certificados emitidos</S>, com o código de verificação, e <S>discussão</S> (núcleos ativos e tópicos recentes).</li>
    <li>O percentual de progresso conta só os itens <S>obrigatórios</S> e é o mesmo que o aluno vê na sua área. Matrícula expirada aparece na lista, mas fica fora do percentual médio.</li>
    <li>Os relatórios podem ser filtrados por <S>período</S>, organização (só para a administração geral), grupo, trilha e curso. O período considera a data de referência de cada relatório — início da matrícula, envio da avaliação, emissão do certificado ou criação do tópico — em dias pelo horário de Brasília.</li>
    <li>O administrador da organização vê e exporta só a própria organização; em cursos comuns, vê apenas os alunos da sua organização.</li>
    <li>Cada relatório pode ser <S>exportado em planilha</S> (CSV que abre direto no Excel) com os mesmos filtros, as mesmas linhas e os mesmos textos da tela.</li>
    <li>O relatório de discussão nunca mostra o texto de conteúdo ocultado pela moderação nem o motivo da moderação: exibe só contagens e a situação dos tópicos.</li>
    <li>Nesta versão não há papel separado de instrutor; essa separação só será avaliada se a equipe de conteúdo crescer.</li>
  </UL> },
  { id: "conteudo", title: "Conteúdo e proteção das informações", body: <UL>
    <li>Ainda não há cursos gravados. Existe um vídeo piloto de agendamento no Klingo como exemplo do padrão de aula.</li>
    <li>Conteúdo de sistema deve ser conferido antes da produção, para não ensinar telas ou regras desatualizadas.</li>
    <li>Nenhuma aula pode exibir dados reais de pacientes ou clientes. Quando um fluxo exigir cadastro na tela, usa-se paciente fictício de treinamento e qualquer nome é desfocado.</li>
    <li>O acesso ao conteúdo é restrito a alunos convidados e matriculados.</li>
  </UL> },
  { id: "decidir", title: "Pontos para decidir", body: (
    <div className="grid gap-3 sm:grid-cols-2">
      {[
        ["Certificado de trilha", "Emitir certificado ao concluir uma trilha inteira, além do certificado por curso?"],
        ["Papel de instrutor", "Manter a administração concentrada ou criar papel separado para quem produz conteúdo, se a equipe crescer?"],
        ["Comercial", "Como a ferramenta será oferecida a outras unidades (licença, cobrança e suporte) — não bloqueia a construção, mas o modelo de organizações já nasce preparado para isso."],
      ].map(([t, d]) => (
        <div key={t} className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
          <div className="mb-1 flex items-center gap-2 font-semibold text-amber-900"><span className="size-1.5 rounded-full bg-amber-500" />{t}</div>
          <p className="text-amber-950/80">{d}</p>
        </div>
      ))}
    </div>
  ) },
  { id: "estado", title: "Estado atual", body: <p>Já funcionam o cadastro de cursos, módulos e aulas; a área do aluno, com reprodução das aulas e registro do progresso; as organizações com administração própria, grupos, trilhas e isolamento de dados; e os formatos de aula (vídeo, SCORM, Word, PDF, imagens e link), com a regra de conclusão de cada um. Os ajustes finais dos formatos de aula também foram concluídos: imagens em tamanho legível, status de conclusão atualizado na hora e aula SCORM que não reinicia durante o uso. Os exercícios e avaliações distintos, com marco de reprovação e certificado verificável, já estão em uso. Os núcleos de discussão por curso e por tema, com moderação, avisos e busca, também estão em uso. Os relatórios de progresso, avaliações, certificados e discussão, com exportação em planilha, estão prontos e publicados. As próximas etapas, já planejadas, são: convites e e-mails; e a preparação para uso real.</p> },
]

const KEY_FACTS = [
  ["Acesso", "Somente por convite"],
  ["Prazo padrão", "30 dias"],
  ["Nota mínima", "70%"],
  ["Avaliação", "5 a 10 perguntas"],
]

export function Rules() {
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 grid gap-0.5 text-sm">
          <div className="text-muted-foreground mb-2 px-2 text-xs font-medium tracking-wide uppercase">Sumário</div>
          {sections.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} className="text-muted-foreground hover:bg-muted hover:text-foreground flex gap-2 rounded-md px-2 py-1.5">
              <span className="w-5 tabular-nums opacity-60">{i + 1}.</span>{s.title}
            </a>
          ))}
        </nav>
      </aside>
      <Card className="gap-0 py-0">
        <header className="border-b px-6 py-6 md:px-10">
          <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline" className="gap-1 font-normal"><FileText /> Documento de regras de negócio</Badge>
            <Badge variant="outline" className="gap-1 font-normal"><CalendarDays /> Atualizado em {UPDATED}</Badge>
            <Badge className="bg-amber-100 font-normal text-amber-900">Em discussão</Badge>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Portal de Treinamento — Regras de negócio</h2>
          <p className="text-muted-foreground mt-2 max-w-3xl text-sm leading-relaxed">
            Documento para apresentação e discussão das regras do Portal de Treinamento. Reúne somente as regras de funcionamento da plataforma, sem detalhes técnicos de construção, com a direção de LMS de educação corporativa.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {KEY_FACTS.map(([k, v]) => (
              <div key={k} className="bg-muted/40 rounded-lg border px-4 py-3">
                <div className="text-muted-foreground text-xs">{k}</div>
                <div className="mt-0.5 font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <div className="bg-muted/40 text-muted-foreground mt-5 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm">
            <Info className="size-4 shrink-0" />
            <span className="flex-1">Também disponível no Notion para comentários da equipe.</span>
            <Button asChild variant="outline" size="sm"><a href={NOTION_URL} target="_blank" rel="noreferrer">Abrir no Notion <ExternalLink /></a></Button>
          </div>
        </header>
        <div className="divide-y">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 px-6 py-7 md:px-10">
              <h3 className="mb-4 flex items-baseline gap-3 text-lg font-semibold tracking-tight">
                <span className="text-muted-foreground text-sm font-medium tabular-nums">{String(i + 1).padStart(2, "0")}</span>{s.title}
              </h3>
              <div className="text-muted-foreground space-y-3 text-[15px] leading-relaxed">{s.body}</div>
            </section>
          ))}
        </div>
      </Card>
    </div>
  )
}
