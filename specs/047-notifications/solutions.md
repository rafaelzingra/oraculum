# Solutions: Feature 047 - Notifications

**Feature Branch**: `spec/047-notifications`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q10).

## Objetivo

Sino funcional. O frontend monta os avisos com as leituras existentes; o backend ganha o autor do item da lista e o estado "lido" por pessoa. Sem biblioteca nova.

## Contrato de API

Todas as rotas exigem sessão (401 sem). Erros seguem `{error, code}` com texto no idioma da pessoa (044).

### Lista de compras (alteração)

`GET /families/me/shopping-list` e a resposta de `POST /families/me/shopping-list/items` ganham em cada item:

- `addedAt`: ISO-8601 UTC ou `null` (itens anteriores à V16).
- `addedByMe`: boolean (o autor é quem chamou).
- `addedByEmail`: e-mail do autor ou `null` (itens anteriores à V16 ou autor removido).

Nada mais muda. O `POST` que encontra o item já existente não altera autor nem data.

### Leituras

- `GET /users/me/notification-reads` -> 200 `{"keys": ["..."]}`: chaves lidas pela pessoa autenticada.
- `PUT /users/me/notification-reads` com `{"keys": ["..."]}` -> 204. Idempotente. 1 a 200 chaves, cada uma de 1 a 200 caracteres, sem vazias nem repetidas; fora disso 400 com `notifications.invalid_keys`. Cada chamada também apaga as leituras da pessoa com mais de 30 dias, só das chaves de tipo com janela (prefixos `event:`, `special:`, `bill:` e `list:`). Chaves `pantry:` e `suggestion:` nunca são apagadas por idade, pois o aviso segue válido enquanto o estado durar.

## Decisões Técnicas

### Banco (migration V16, `backend/src/main/resources/db/migration`)

- `shopping_list_item`: `added_by UUID NULL REFERENCES app_user(id) ON DELETE SET NULL` e `added_at TIMESTAMPTZ NULL`. `insertIfMissing` grava os dois com o usuário e `now()`. Sem preencher itens antigos (Q6).
- Nova tabela `notification_read (user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE, key VARCHAR(200) NOT NULL, read_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, key))`. Escrita com `ON CONFLICT DO NOTHING`. Pacote novo `notification` (controller, serviço, repositório) seguindo o padrão dos demais; a rota é da pessoa, não da família, e funciona sem família.

### Avisos (frontend: `services/notifications.ts`, puro e testável)

Janela de 7 dias: hoje a hoje + 7 em `America/Sao_Paulo`, como `dashboard.ts` (reaproveita `todayKey`, `addDays`, `eventDays`, `billDay`). Cada aviso: `{ key, type, title, at, target, read }`.

| Tipo | Fonte existente | Condição | Chave | `at` |
|---|---|---|---|---|
| `event` | `GET /families/me/calendar/events` | evento com algum dia na janela | `event:<id>:<dia de início>` | início da janela do dia |
| `special` | `.../calendar/special-dates` | data na janela | `special:<data>:<kind>:<title>` | idem |
| `bill` | `GET /families/me/bill-reminders` | vencimento (`billDay`) na janela | `bill:<id>:<data>` | idem |
| `list` | shopping-list | `addedAt` nos últimos 7 dias, `addedByMe` falso, autor conhecido | `list:<id>:<addedAt>` | `addedAt` |
| `pantry` | `GET /families/me/pantry` | `status` `running_low` ou `out_of_stock` | `pantry:<productId>:<status>:<lastPurchaseDate>` | hoje 00:00 |
| `suggestion` | `.../shopping-list/suggestions` | produto sem aviso `pantry` | `suggestion:<productId>` | hoje 00:00 |

- "Início da janela do dia" = dia do fato menos 7 dias, limitado a hoje (00:00 de `America/Sao_Paulo`). A ordem é `at` decrescente; empate por tipo (na ordem da tabela) e título.
- Primeiro vem `GET /users/me/notification-reads`; se falha, o estado é erro e as demais fontes nem são consultadas (sem saber o que é lido, o número seria falso). Sem família, o resultado é zero avisos. Depois cada leitura da família roda isolada em paralelo; falha, 409 ou 404 de calendário desconectado contribui com zero avisos. Só se todas falham o estado é erro.
- `read` = a chave está em `GET /users/me/notification-reads`. Marcar lido chama `PUT` (otimista; em falha desfaz e mostra aviso curto de erro).
- Atualização: ao montar o app logado, em `visibilitychange` para visível e ao abrir o painel; respostas antigas são descartadas (o mais recente vence). Sem polling. Trocar o idioma remonta os textos com os dados já lidos, sem nova leitura (044).

### Sino e painel (`layout/Layouts.tsx`, `components/NotificationBell.tsx`, `App.css`)

- O botão atual desativado vira `NotificationBell`: botão com `aria-label` com o número de não lidos, selo com número (`9+`, oculto em zero ou quando a última leitura falhou) e `aria-expanded`. O painel segue o padrão do menu do avatar da 045: `details` ou popover que fecha por clique fora e Esc; no celular ocupa a largura da tela, no desktop até 360 px de largura, com rolagem interna.
- Cada item do painel mostra o título e a data relativa de `at` (`hoje`, `ontem`, `há N dias`; `today`, `yesterday`, `N days ago`), calculada no montador em America/Sao_Paulo (campo `ago`).
- Cada aviso é um `<a href>` do destino: `event`, `special` e `bill` -> `#calendar`; `list` e `suggestion` -> `#shopping-list`; `pantry` -> `#pantry`. Ao tocar: marca lido, fecha o painel e deixa o hash mudar. Lidos usam peso e cor secundários, nunca só cor (contraste de `ui-guidelines.md`).
- Topo do painel: título e "Marcar todos como lidos" (desabilitado sem não lidos). Estados: carregando, vazio, erro com "Tentar de novo".
- A lista não tem teto: mostra todos os avisos e rola. "Marcar todos como lidos" envia as chaves não lidas em lotes de até 200 (um `PUT` por lote, em sequência; falha em um lote desfaz só as chaves daquele lote e mostra o erro curto).

### Textos (044)

Chaves `notifications.*` nos dois dicionários: rótulos do sino e do painel, estados, "marcar todos", um texto por tipo (com título, dia e e-mail) e as mensagens de erro. Remover `nav.notifications_unavailable`. Mensagem `notifications.invalid_keys` no backend nos dois idiomas.

## Validação

- Backend: `PUT` grava e é idempotente; `GET` devolve só as chaves da pessoa; 400 nos limites; 401; outra pessoa não vê nem apaga as leituras; limpeza de leituras com mais de 30 dias apenas de `event:`, `special:`, `bill:` e `list:` (chave `pantry:` lida há mais de 30 dias continua lida). Lista de compras: `addedAt`, `addedByMe` e `addedByEmail` para quem adiciona e para outro membro; item já existente mantém autor; item antigo com `null`.
- Unidade (frontend): janela de 7 dias e fronteiras, mês curto na conta, evento de vários dias (chave estável: lido hoje continua lido amanhã), `at` e ordem, "Marcar todos" em lotes de 200 com mais de 200 não lidos, item próprio e antigo sem aviso, fusão sugestão x estoque baixo, leitura que falha, `read` pela chave.
- Playwright (celular e desktop): selo com número, 9+ e oculto; abrir, fechar por fora e Esc; tocar leva ao destino e marca lido; "Marcar todos"; vazio, erro e "Tentar de novo"; atualização ao voltar à aba; selo oculto quando a atualização falha depois de um sucesso; data relativa em cada item nos dois idiomas; sem rolagem horizontal a 360 px nos dois idiomas; alvos de 44 px.
- Ajustar testes que esperam o sino desativado. Suíte do backend, `tsc`, lint e Playwright verdes.
