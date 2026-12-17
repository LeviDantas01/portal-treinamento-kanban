# PocketBase do Kanban

Servidor que guarda as etiquetas dos cartões padrão (`card_tags`) e as sugestões (`suggestions`) do Kanban. O front só precisa da URL pública, definida em `VITE_PB_URL` (veja o `README.md` da raiz).

URL de referência neste documento: `https://kanban-api.levidantas.me`. Troque pelo seu domínio se for outro.

## 1. Criar o serviço no Coolify

1. No projeto do Coolify, clique em **+ New Resource**.
2. Escolha **Services** e procure por **PocketBase**. Se o modelo não existir na sua versão do Coolify, use **Docker Image** com uma imagem do PocketBase (por exemplo `ghcr.io/muchobien/pocketbase:latest`) e porta `8090`.
3. Fixe a versão da imagem em vez de `latest` depois do primeiro deploy, para que uma atualização não mude o comportamento das regras sem aviso.
4. Defina o comando de inicialização conforme a seção 5 (CORS).

## 2. Volume persistente para `pb_data`

Sem volume, o banco some a cada novo deploy.

1. Na aba **Storages** (ou **Persistent Storage**) do serviço, adicione um volume.
2. Destino dentro do container: `/pb_data` (nas imagens que usam `/pb/pb_data`, use esse caminho). O destino deve coincidir com o diretório passado em `--dir` no comando de inicialização.
3. Confirme que o volume aparece como persistente antes do primeiro deploy.
4. Faça backup periódico do volume (Coolify: **Backups**, ou copie a pasta `pb_data`).

## 3. Domínio com HTTPS

1. Na aba **Configuration** do serviço, no campo **Domains**, informe `https://kanban-api.levidantas.me`.
2. No DNS, crie um registro `A` (ou `CNAME`) de `kanban-api.levidantas.me` apontando para o servidor do Coolify.
3. Faça o deploy. O proxy do Coolify emite o certificado Let's Encrypt automaticamente.
4. Teste: `curl -i https://kanban-api.levidantas.me/api/health` deve retornar `200`.

## 4. Primeiro acesso, schema e usuários Editor

### Superuser

Abra `https://kanban-api.levidantas.me/_/` e crie o superuser (e-mail e senha forte). Guarde as credenciais fora do repositório. Elas nunca vão para o front.

### Importar o schema

1. No painel: **Settings → Import collections**.
2. Aba **Load from JSON file** e selecione `pocketbase/pb_schema.json`, ou cole o conteúdo na aba de texto.
3. Revise o resumo e clique em **Import**.
4. Confira que existem as coleções `card_tags` e `suggestions`, com as regras:

| Coleção | list/view | create | update | delete |
|---|---|---|---|---|
| `card_tags` | público | `@request.auth.id != ""` | `@request.auth.id != ""` | somente superuser |
| `suggestions` | público | `@request.body.status:isset = false` | `@request.auth.id != ""` | `@request.auth.id != ""` |

Se a sua versão do PocketBase rejeitar a sintaxe `:isset` na importação, ajuste a regra conforme a documentação da versão.

### Criar os usuários Editor

A página não tem cadastro. Cada Editor é criado pelo painel:

1. **Collections → users → New record**.
2. Preencha **email**, **password** e **passwordConfirm**. Preencha também **name**, que aparece para os outros usuários quando alguém altera uma etiqueta.
3. Marque **verified** se a coleção exigir e salve.
4. Entregue a senha por um canal seguro. O Editor entra pelo botão "Entrar" do Kanban.

Para revogar o acesso, apague o usuário ou troque a senha.

## 5. CORS

O PocketBase libera todas as origens por padrão. Restrinja às origens do Kanban com a flag `--origins` no comando de inicialização do serviço:

```
/pocketbase serve --http=0.0.0.0:8090 --dir=/pb_data --origins="https://levidantas.me,http://localhost:5173"
```

Ajuste o caminho do binário e do `--dir` conforme a imagem. No Coolify, o comando fica no campo **Custom Start Command** (ou no `command` do compose do serviço). Redeploy depois de alterar.

Origens permitidas:

- `https://levidantas.me` (site publicado)
- `http://localhost:5173` (desenvolvimento com `npm run dev`)

Teste (a resposta deve conter `access-control-allow-origin` com a origem enviada):

```bash
curl -i -H "Origin: https://levidantas.me" https://kanban-api.levidantas.me/api/health
```

## 6. Rate limit nas sugestões

Limite de 5 envios por minuto por IP em `POST /api/collections/suggestions/records`.

1. No painel: **Settings → Application → Rate limiting** e ative **Enable**.
2. Adicione uma regra:
   - **Label:** `POST /api/collections/suggestions/records`
   - **Max requests:** `5`
   - **Interval:** `60` segundos (1 minuto)
   - **Audience:** `Guest only`, para que Editores autenticados não sejam limitados.
3. Salve.

Como o PocketBase fica atrás do proxy do Coolify, configure o cabeçalho do IP real, senão todos os visitantes parecem ter o mesmo IP e dividem o limite:

- **Settings → Application → User IP proxy headers:** `X-Forwarded-For`.

Teste: a sexta chamada em um minuto retorna `429`.

```bash
for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST \
    -H "Content-Type: application/json" \
    -d '{"name":"teste","text":"teste de limite"}' \
    https://kanban-api.levidantas.me/api/collections/suggestions/records
done
```

Esperado: cinco respostas `200` e a sexta `429`. Apague as sugestões de teste depois, no painel.

## 7. Verificação de segurança com curl

Rode sem login (visitante).

### Visitante não cria nem altera `card_tags` (HTTP 403)

```bash
# criar
curl -i -X POST https://kanban-api.levidantas.me/api/collections/card_tags/records \
  -H "Content-Type: application/json" \
  -d '{"card_id":"fase-0-setup","tag":"hack"}'

# atualizar (troque RECORD_ID por um id real da coleção)
curl -i -X PATCH https://kanban-api.levidantas.me/api/collections/card_tags/records/RECORD_ID \
  -H "Content-Type: application/json" \
  -d '{"tag":"hack"}'
```

Esperado nos dois: `HTTP/2 403`.

### Visitante não define `status` ao criar sugestão

```bash
curl -i -X POST https://kanban-api.levidantas.me/api/collections/suggestions/records \
  -H "Content-Type: application/json" \
  -d '{"name":"teste","text":"tentando definir status","status":"descartada"}'
```

Esperado: resposta de erro (`400` ou `403`) e nenhum registro criado. Confirme no painel ou com a listagem abaixo.

### Leitura pública continua funcionando

```bash
curl -i https://kanban-api.levidantas.me/api/collections/card_tags/records
curl -i https://kanban-api.levidantas.me/api/collections/suggestions/records
```

Esperado: `200`.

### Sugestão sem `status` é aceita

```bash
curl -i -X POST https://kanban-api.levidantas.me/api/collections/suggestions/records \
  -H "Content-Type: application/json" \
  -d '{"name":"teste","text":"sugestão válida"}'
```

Esperado: `200`. Apague o registro de teste depois.

### Editor consegue gravar etiqueta (opcional)

```bash
TOKEN=$(curl -s -X POST https://kanban-api.levidantas.me/api/collections/users/auth-with-password \
  -H "Content-Type: application/json" \
  -d '{"identity":"editor@exemplo.com","password":"SENHA"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')

curl -i -X POST https://kanban-api.levidantas.me/api/collections/card_tags/records \
  -H "Content-Type: application/json" -H "Authorization: $TOKEN" \
  -d '{"card_id":"fase-0-setup","tag":"teste"}'
```

Esperado: `200`. Remova o registro de teste pelo painel (o delete é só de superuser).
