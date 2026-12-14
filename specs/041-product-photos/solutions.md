# Solutions: Feature 041 - Product Photos

**Feature Branch**: `spec/041-product-photos`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q10).

## Objetivo

Pacote backend `productphoto` (registro por produto, busca no Pexels em lotes, troca e remoção) e miniatura nas telas de catálogo, despensa, lista de compras e revisão do cupom. Nenhuma imagem é copiada.

## Decisões Técnicas

### Dados (migration `V11__product_photo.sql`)

Migration Flyway idempotente (`CREATE TABLE IF NOT EXISTS`), depois da V7 (fix da 028), V8 (030), V9 (040) e V10 (029); se outra feature ocupar a V11 antes, usar o próximo número livre:

- `product_photo`: `product_id` (PK), `family_id`, com FK composta `(family_id, product_id)` → `product(family_id, id)` `ON DELETE CASCADE` (como `pantry_entry` e `receipt_description_mapping`, garante que a foto é da mesma família do produto), `status` (`PENDING`, `FOUND`, `NOT_FOUND`, `REMOVED`; CHECK), `photo_url` (anulável), `photographer`, `photographer_url`, `pexels_url`, `chosen_by_user` (boolean, padrão falso), `claimed_until` (anulável; reserva do lote e espera após erro), `created_at`.
- `photo_search_attempt`: `id`, `product_id` (sem FK, o registro de tentativas sobrevive ao produto), `attempted_at`; índice em `attempted_at`. Cada chamada ao Pexels grava uma linha antes de sair, seja do `sync`, de `photo-options`, com sucesso ou falha.
- Na mesma migration: `INSERT ... SELECT` com uma linha `PENDING` para cada produto existente (Grill Q9).

### Pexels (`PhotoSearchClient`, interface)

Implementação real com `RestTemplate` (como a 028), sem dependência nova: `GET https://api.pexels.com/v1/search?query=<nome>&locale=pt-BR&per_page=8&orientation=square` com o cabeçalho `Authorization: <chave>`. De cada foto, só `id`, `src.small`, `photographer`, `photographer_url` e `url`. Timeout curto (5 s). Os testes usam implementação simulada e o `test.mjs` e a `application.properties` de teste limpam `PEXELS_API_KEY` (como a 037 faz com a IA).

### Configuração

- `app.photos.api-key=${PEXELS_API_KEY:}` e `app.photos.base-url=${PEXELS_BASE_URL:https://api.pexels.com}` em `application.properties`; `compose.yaml` repassa as duas ao `backend`; `.env.example` lista `PEXELS_API_KEY` só pelo nome. Em produção a chave vem do SSM (023). Sem chave, o cliente responde "indisponível" sem chamar a rede.
- `app.photos.hourly-limit=150` (Grill Q3).

### Fluxo

- **Criação:** `ProductRepository.create` insere também a linha `PENDING`, na mesma transação, sem rede (FR-001). Todos os caminhos (manual, cupom, 037) passam por ali.- **Lote:** `POST /families/me/product-photos/sync`, em três passos:
  1. **Reserva** (transação curta): seleciona até 5 linhas `PENDING` da família com `claimed_until` nulo ou vencido, ordenadas por `created_at`, com `FOR UPDATE SKIP LOCKED`, grava `claimed_until = agora + 60 s` e confirma. A reserva sobrevive à chamada de rede, então um segundo `sync` não pega as mesmas linhas.
  2. **Busca** (fora de transação), para cada linha: confere a cota (`COUNT(*)` de `photo_search_attempt` na última hora, de todas as famílias, pois a chave é única) menor que o teto; no teto, para, libera as reservas restantes (`claimed_until = null`) e devolve-as como pendentes. Com cota, grava a tentativa e chama o Pexels.
  3. **Resultado** (transação curta): `FOUND` (primeiro resultado, Grill Q4) ou `NOT_FOUND` (lista vazia), ambos com `claimed_until = null`. Em erro ou chave ausente, **mantém `PENDING`** com `claimed_until = agora + 5 min` (espera antes de nova tentativa, Grill Q10); a tentativa já foi contada.
- **Opções:** `GET /families/me/products/{id}/photo-options` busca ao vivo pelo nome atual, respeita a cota, grava uma tentativa (mesmo se falhar) e não muda o estado nem a reserva. Devolve até 8 opções.
- **Escolha:** `PUT .../photo` grava a opção validada (Grill Q6) com `chosen_by_user=true`, `FOUND`. **Remoção:** `DELETE .../photo` grava `REMOVED`, limpa os campos de foto.
- **Renomear (019)** não toca em `product_photo` (FR-006).
- **Frontend:** chama `sync` ao abrir catálogo, despensa ou lista quando alguma resposta traz `photoPending: true`, repetindo a cada 5 s enquanto o retorno trouxer `pending > 0` e `processed > 0` (para ao zerar, ao chegar ao teto ou ao sair da tela).

## Contrato de API

Autenticação por cookie JWT, família do JWT, erro padrão do backend. Produto de outra família é 404.

| Método e rota | Corpo / parâmetros | Sucesso | Erros |
|---|---|---|---|
| `POST /families/me/product-photos/sync` | | 200 `{processed, pending}` (`pending`: ainda pendentes na família) | nunca 5xx por falha do Pexels: devolve `processed: 0` |
| `GET /families/me/products/{id}/photo-options` | | 200 `[{pexelsId, url, photographer, photographerUrl, pexelsUrl}]` (até 8; `url` é a miniatura) | 404; 502 `PHOTOS_UNAVAILABLE` (sem chave, falha ou teto da hora atingido) |
| `PUT /families/me/products/{id}/photo` | `{url, photographer, photographerUrl, pexelsUrl}` (todos obrigatórios) | 200 `{photoUrl, photographer, photographerUrl}` | 400 URL inválida (regra abaixo); 404 |
| `DELETE /families/me/products/{id}/photo` | | 204 (idempotente) | 404 |

**Validação das URLs do `PUT` (Grill Q6):** cada URL é analisada com `java.net.URI` (não por prefixo de texto) e só passa se o esquema é `https`, o host é exatamente `images.pexels.com` (`url`) ou `www.pexels.com` (`photographerUrl`, `pexelsUrl`), não há userinfo e a porta é ausente ou 443. Qualquer outra forma, inclusive texto que não analisa, é 400.

**Respostas existentes:** as que já trazem um produto (lista de produtos da 019, despensa da 026, lista de compras da 025 e itens da revisão do cupom da 017 com produto associado) ganham `photoUrl` (string ou `null`) e `photoPending` (booleano), obtidos por `LEFT JOIN` com `product_photo`, sem consulta extra por item; produto sem linha em `product_photo` (por exemplo, inserido por SQL direto nos testes) continua na resposta com `photoUrl: null` e `photoPending: false`. A resposta de produto também traz `photographer` e `photographerUrl` para a tela "Photo". Itens da revisão do cupom sem produto associado vêm com `photoUrl: null`. Os campos novos são opcionais; clientes antigos não quebram.

**Segurança (`SecurityConfig` termina em `anyRequest().denyAll()`):** as quatro rotas novas são `authenticated()` por matchers explícitos, antes do `denyAll()`. O padrão existente `/families/me/products/*` casa um segmento só; por isso entram `/families/me/products/*/photo`, `/families/me/products/*/photo-options` e `/families/me/product-photos/sync`, cada um com o método correto. Nenhuma resposta contém a chave nem o corpo de erro do Pexels. O nome do produto vai ao Pexels codificado na URL e nunca é registrado em log junto com dados da família.

## Frontend

- **Miniatura** (`ProductThumb`): `<img>` de 40 px quadrado, `alt=""`, `loading="lazy"`, `referrerPolicy="no-referrer"`; sem `photoUrl` ou em `onError`, mostra o emoji da categoria (mapa dos códigos da 019 em `types/product.ts`, Grill Q8). Usada em `ProductCatalog`, `PantryPage`, `ShoppingList` e na revisão do `ReceiptImport`.
- **Crédito:** rodapé "Photos: Pexels" (link) nas quatro telas, só quando há ao menos uma foto exibida.
- **Diálogo "Photo"** no catálogo: botão de 44 px por produto; abre as opções (miniaturas selecionáveis, fotógrafo), "Use icon" e "Remove photo"; erro "Could not load photos. Try again.".
- **Sincronização:** serviço `services/productPhoto.ts` com o laço do Fluxo.

## Validação

- Backend (JUnit, Pexels simulado e relógio injetável): criação não chama o Pexels e cria a linha `PENDING` (SC-001); teto de 150 por hora respeitado entre lotes, contando `photo-options` repetidos e buscas que falharam (SC-002); `NOT_FOUND` e `REMOVED` não são buscados de novo; erro do Pexels mantém `PENDING`, conta a tentativa e só repete após 5 min; `chosen_by_user` não é sobrescrito por `sync`; renomear não altera a foto; `PUT` recusa `http`, host estranho, `https://images.pexels.com@evil.example/`, userinfo, porta diferente de 443 e texto inválido; isolamento entre famílias; chave ausente de respostas e logs; dois `sync` seguidos, com o Pexels simulado ainda "em andamento" no primeiro, não buscam o mesmo produto (K2).
- Frontend (Playwright com mocks): miniatura nas quatro telas, ícone sem foto e em `onError`, crédito, trocar e remover, sem rolagem horizontal a 360 px (SC-003 a SC-005).

## Riscos Técnicos

[Grill](grill.md) K1 a K3. Em produção, a Lambda do `sync` espera até 5 buscas de 5 s: o lote usa timeout total de 20 s.
