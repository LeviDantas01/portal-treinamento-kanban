# portal-treinamento-kanban

Kanban, mapa mental e regras de negócio do Portal de Treinamento (LMS de educação corporativa).
Publicado no GitHub Pages: https://levidantas.me/portal-treinamento-kanban/

## Como funciona

- O `index.html` da raiz é **gerado** — não edite à mão. O código-fonte fica em `app/`
  (Vite + React + TypeScript + Tailwind + shadcn/ui, drag-and-drop com dnd-kit).
- O build gera um único HTML com JS e CSS embutidos, então o Pages continua publicando a raiz da branch `main` sem configuração extra.
- As alterações dos visitantes ficam no `localStorage` (chave `portal-kanban`), com o mesmo formato da versão anterior.

## Desenvolvimento

```bash
cd app
npm install
npm run dev       # servidor local
npm run publish   # checa tipos, gera o build e copia para ../index.html
```

## Publicar uma atualização do quadro

1. Edite o `DEFAULT` em `app/src/data.ts` (colunas, cartões, ramos).
2. Suba `BOARD_VERSION` no mesmo arquivo — quem já abriu a página recebe os cartões novos sem perder os próprios.
3. Rode `npm run publish` e faça commit do `index.html` junto com o código.

## Sincronização (PocketBase)

Com um servidor PocketBase configurado, parte do quadro passa a ser compartilhada entre os visitantes.

**O que sincroniza**

- Etiquetas dos cartões padrão (os que vêm do `DEFAULT` em `app/src/data.ts`).
- Sugestões.

**O que continua local (`localStorage`)**

- Cartões próprios criados pelo visitante.
- Ramos do mapa mental.
- Ordem dos cartões.

**Configuração no build**

Defina `VITE_PB_URL` (veja `app/.env.example`) **antes** de rodar `npm run publish`. O valor é embutido no `index.html` gerado, então mudar a variável depois exige um novo publish. Sem `VITE_PB_URL`, o app funciona só com `localStorage`, sem requisições ao servidor.

```bash
cd app
# defina VITE_PB_URL (ex.: em app/.env.local ou no ambiente)
npm run publish
```

Instalação e configuração do servidor (Coolify, schema, usuários Editor, CORS e rate limit): [pocketbase/README.md](pocketbase/README.md).
