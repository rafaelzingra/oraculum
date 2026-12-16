# Solutions: Feature 041 - Product Photos

**Feature Branch**: `spec/041-product-photos`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q10).

**Provedor**: Open Food Facts desde 2026-12-16 (fotos reais das embalagens, sem chave; antes, Pexels até 2026-12-15 e Pixabay até 2026-12-16; seção "Mudança de provedor" da [Spec](spec.md)). Este Solutions descreve o contrato atual; as versões anteriores ficam no histórico do git.

## Objetivo

Pacote backend `productphoto` (registro por produto, busca no Open Food Facts em lotes, troca e remoção) e miniatura nas telas de catálogo, despensa, lista de compras e revisão do cupom. A miniatura escolhida é baixada e guardada no banco e servida pelo backend.

## Decisões Técnicas

### Dados

**`V11__product_photo.sql`** (idempotente, `CREATE TABLE IF NOT EXISTS`):

- `product_photo`: `product_id` (PK), `family_id`, com FK composta `(family_id, product_id)` → `product(family_id, id)` `ON DELETE CASCADE` (garante que a foto é da mesma família do produto), `status` (`PENDING`, `FOUND`, `NOT_FOUND`, `REMOVED`; CHECK), `photo_url` (anulável), `photographer`, `photographer_url`, `chosen_by_user` (boolean, padrão falso), `claimed_until` (anulável; reserva do lote e espera após erro), `created_at`.
- `photo_search_attempt`: `id`, `product_id` (sem FK, o registro de tentativas sobrevive ao produto), `attempted_at`; índice em `attempted_at`. Cada chamada à API grava uma linha antes de sair, seja do `sync` ou de `photo-options`, com sucesso ou falha.
- `INSERT ... SELECT` com uma linha `PENDING` para cada produto existente (Grill Q9).

**`V12__product_photo_pixabay.sql`** (idempotente):

- `product_photo` ganha `image` (`BYTEA`) e `image_type` (`VARCHAR(20)`): a miniatura baixada e o seu tipo.
- Só na primeira aplicação (se ainda existe `pexels_url`): renomeia a coluna para `source_url` e devolve para `PENDING` as linhas `FOUND` e `NOT_FOUND` do Pexels, limpando os campos de foto e `chosen_by_user`. `REMOVED` continua valendo.

**`V16__product_photo_open_facts_siblings.sql`** (reaplicável): apaga `photo_search_cache` e volta para `PENDING` os `NOT_FOUND` de higiene, pet e limpeza, para buscarem nos projetos irmãos. Escolhas e `REMOVED` continuam valendo.
- `photo_search_cache`: `query` (PK, até 100 caracteres), `photos` (JSON dos resultados), `fetched_at`. Guarda só o termo e dados públicos do provedor, nada da família.

**`V13__product_photo_catalog_search.sql`** (busca "com cara de catálogo" do Pixabay, PR #151): limpou o cache e voltou para pendente as fotos automáticas e os "sem foto". Fica como histórico.

**`V14`** é da 044 (`V14__user_language.sql`).

**`V15__product_photo_open_food_facts.sql`** (reaplicável): apaga `photo_search_cache` e volta para `PENDING` todas as linhas `FOUND` e `NOT_FOUND`, inclusive as escolhidas pela pessoa (o crédito passa a ser do Open Food Facts), limpando foto, imagem, `chosen_by_user` e `claimed_until`. `REMOVED` continua valendo.

**`V16__product_photo_open_facts_siblings.sql`** (reaplicável): apaga `photo_search_cache` e volta para `PENDING` os `NOT_FOUND` de higiene, pet e limpeza, para buscarem nos projetos irmãos. Escolhas e `REMOVED` continuam valendo.

### Open Food Facts (`PhotoSearchClient`, interface)

Implementação real (`OpenFoodFactsPhotoSearchClient`) com `RestTemplate`, sem dependência nova e sem chave:

- **Busca:** `GET https://world.openfoodfacts.org/cgi/search.pl?search_terms=<nome>&search_simple=1&action=process&json=1&page_size=24&cc=br&lc=pt&fields=code,product_name,product_name_pt,brands,image_front_small_url`, termo cortado em 100 caracteres e codificado na URL. Só entram produtos com `code` numérico e `image_front_small_url` (foto da frente, 200 px), até 8. O rótulo da opção é o nome em português (ou o nome padrão) e a primeira marca, até 120 caracteres; a página do produto (`https://world.openfoodfacts.org/product/<code>`) é o crédito e a origem. Resposta sem a lista `products` é erro do provedor.
- **Download** da miniatura: sem seguir redirecionamento, só `image/jpeg`, `image/png` ou `image/webp`, lido em stream até 300 KB (acima disso, recusado). Falha é tratada como erro do provedor.
- **Política de uso** do Open Food Facts: User-Agent `Oraculum/1.0 (<contato>)`, com o contato de `OFF_CONTACT` (sem quebras de linha nem parênteses; vazio fica só `Oraculum/1.0`), e no máximo 10 buscas por minuto por IP.
- Timeout de 8 s. Erros HTTP (429, 5xx), de rede ou de leitura viram "indisponível", sem o corpo da resposta. Os testes usam implementação simulada; o `test.mjs` e a `application.properties` de teste usam `PHOTOS_ENABLED=false`, e desligado o cliente responde "indisponível" sem chamar a rede.

### Configuração

- `app.photos.enabled=${PHOTOS_ENABLED:true}`, `app.photos.contact=${OFF_CONTACT:}` e `app.photos.base-url=${OFF_BASE_URL:https://world.openfoodfacts.org}` em `application.properties`, mais `app.photos.beauty-base-url` (`OBF_BASE_URL`), `app.photos.pet-food-base-url` (`OPFF_BASE_URL`) e `app.photos.products-base-url` (`OPF_BASE_URL`), com os sites públicos como padrão; `compose.yaml` repassa todas ao `backend`; `.env.example` traz `OFF_CONTACT` vazio. `PIXABAY_API_KEY` e `PIXABAY_BASE_URL` saíram.
- `app.photos.per-minute-limit=8`, lido pelo `ProductPhotoService`: uma chamada por produto, abaixo das 10 por minuto da política.
- **Projetos irmãos (pedido do Rafael, 2026-12-16):** a categoria escolhe o projeto (`PhotoSearchClient.Source.of`), todos com o mesmo software e a mesma busca: higiene (`personal_care`) no Open Beauty Facts, pet (`pet`) no Open Pet Food Facts, limpeza (`cleaning`) no Open Products Facts e as demais, inclusive "Other", no Open Food Facts. A página do produto e o host da foto são os do projeto (`world.<projeto>` e `images.<projeto>`). O cache separa por projeto (`off:<projeto>:<nome>`) e a cota de 8 por minuto vale para os quatro juntos. URLs base em `app.photos.beauty-base-url`, `pet-food-base-url` e `products-base-url` (`OBF_BASE_URL`, `OPFF_BASE_URL`, `OPF_BASE_URL`, com os sites públicos como padrão).

### Fluxo

- **Criação:** `ProductRepository.create` insere também a linha `PENDING`, na mesma transação, sem rede (FR-001). Todos os caminhos (manual, cupom, 037) passam por ali.
- **Cache de 24 h** (por termo): antes de buscar, o serviço procura o termo (chave `off:<projeto>:<nome em minúsculas>`, um cache por projeto) em `photo_search_cache` com `fetched_at` nas últimas 24 h. Achou: usa o resultado, sem gastar cota. Não achou: busca e guarda o resultado válido, mesmo vazio. Vale para todas as famílias.
- **Lote:** `POST /families/me/product-photos/sync`, em três passos:
  1. **Reserva** (transação curta): seleciona até 5 linhas `PENDING` da família com `claimed_until` nulo ou vencido, ordenadas por `created_at`, com `FOR UPDATE SKIP LOCKED`, grava `claimed_until = agora + 60 s` e confirma. Um segundo `sync` não pega as mesmas linhas.
  2. **Busca** (fora de transação), para cada linha: usa o cache se houver; senão reserva a cota, contando `photo_search_attempt` do último minuto de todas as famílias (a chave é única) sob `pg_advisory_xact_lock`, e grava a tentativa antes de chamar a API. No teto, para, libera as reservas restantes (`claimed_until = null`) e as devolve como pendentes.
  3. **Resultado** (transação curta): `FOUND` com o primeiro resultado válido (Grill Q4) e a miniatura baixada, ou `NOT_FOUND` (lista vazia), ambos com `claimed_until = null`. Em erro da API ou do download, ou com a busca desligada, **mantém `PENDING`** com `claimed_until = agora + 5 min` (Grill Q10); a tentativa já foi contada.
- **Opções:** `GET /families/me/products/{id}/photo-options` usa o cache ou busca ao vivo pelo nome atual (respeitando a cota e gravando a tentativa), sem mudar estado nem reserva. Devolve até 8 opções, com a miniatura direto do Open Food Facts (só no diálogo).
- **Escolha:** `PUT .../photo` valida a opção (Grill Q6), baixa a miniatura e grava com `chosen_by_user=true`, `FOUND`. **Remoção:** `DELETE .../photo` grava `REMOVED` e limpa os campos de foto e a imagem.
- **`photoUrl`** de uma foto guardada é a rota do backend `/families/me/products/{id}/photo/image?v=<valor novo a cada foto>`, então trocar a foto invalida o cache do navegador.
- **Renomear (019)** não toca em `product_photo` (FR-006).
- **Frontend:** chama `sync` ao abrir catálogo, despensa ou lista quando alguma resposta traz `photoPending: true`, repetindo a cada 5 s enquanto o retorno trouxer `pending > 0` e `processed > 0` (para ao zerar, ao chegar ao teto ou ao sair da tela).

## Contrato de API

Autenticação por cookie JWT, família do JWT, erro padrão do backend. Produto de outra família é 404. Sem sessão, as rotas de foto respondem 401.

| Método e rota | Corpo / parâmetros | Sucesso | Erros |
|---|---|---|---|
| `POST /families/me/product-photos/sync` | | 200 `{processed, pending}` (`pending`: ainda pendentes na família) | nunca 5xx por falha do provedor: devolve `processed: 0` |
| `GET /families/me/products/{id}/photo-options` | | 200 `[{sourceId, url, photographer, photographerUrl, sourceUrl}]` (até 8; `url` é a miniatura no Open Food Facts; `photographer` é o rótulo nome · marca; lista vazia nas categorias sem foto) | 404; 502 `PHOTOS_UNAVAILABLE` (busca desligada, falha ou teto do minuto atingido) |
| `PUT /families/me/products/{id}/photo` | `{url, photographer, photographerUrl, sourceUrl}` (os quatro obrigatórios, nenhum a mais) | 200 `{photoUrl, photographer, photographerUrl}` (`photoUrl` é a rota da imagem guardada) | 400 `INVALID_REQUEST` (corpo ou URL inválidos, regra abaixo); 404; 502 `PHOTOS_UNAVAILABLE` (download falhou) |
| `DELETE /families/me/products/{id}/photo` | | 204 (idempotente) | 404 |
| `GET /families/me/products/{id}/photo/image` | `v` opcional (só esse parâmetro) | 200 com a imagem guardada, `Content-Type` dela, `Cache-Control: private, max-age=31536000, immutable` e `X-Content-Type-Options: nosniff` | 400 outro parâmetro; 404 sem imagem ou produto de outra família |

**Validação das URLs do `PUT` (Grill Q6):** cada URL é analisada com `java.net.URI` (não por prefixo de texto) e só passa se o esquema é `https`, o host é exatamente `images.<projeto>` ou `static.<projeto>` (`url`) ou `world.<projeto>` (`photographerUrl`, `sourceUrl`), onde `<projeto>` é um dos quatro domínios (`openfoodfacts.org`, `openbeautyfacts.org`, `openpetfoodfacts.org`, `openproductsfacts.org`), não há userinfo, a porta é ausente ou 443 e o tamanho é até 500 caracteres. Rótulo (`photographer`) vazio ou com mais de 200 caracteres também é 400.

**Respostas existentes:** as que já trazem um produto (lista de produtos da 019, despensa da 026, lista de compras da 025 e itens da revisão do cupom da 017 com produto associado) ganham `photoUrl` (string ou `null`) e `photoPending` (booleano), obtidos por `LEFT JOIN` com `product_photo`, sem consulta extra por item; produto sem linha em `product_photo` continua na resposta com `photoUrl: null` e `photoPending: false`. A resposta de produto também traz `photographer` e `photographerUrl` para a tela "Photo". Os campos novos são opcionais; clientes antigos não quebram.

**Segurança (`SecurityConfig` termina em `anyRequest().denyAll()`):** as rotas novas são `authenticated()` por matchers explícitos, antes do `denyAll()`, cada uma com o método correto (`/families/me/products/*/photo`, `/families/me/products/*/photo/image`, `/families/me/products/*/photo-options`, `/families/me/product-photos/sync`), e entram no `HttpStatusEntryPoint(401)`. Nenhuma resposta contém o corpo de erro do provedor. O nome do produto vai ao Open Food Facts codificado na URL e nunca é registrado em log junto com dados da família.

## Frontend

- **Miniatura** (`ProductThumb`): `<img>` de 40 px quadrado (e grande nos cartões da 042), `alt=""`, `loading="lazy"`, `referrerPolicy="no-referrer"`; sem `photoUrl` ou em `onError`, mostra o emoji da categoria (mapa dos códigos da 019 em `types/product.ts`, Grill Q8). Usada em `ProductCatalog`, `PantryPage`, `ShoppingList` e na revisão do `ReceiptImport`.
- **Crédito:** "Fotos: Open Food Facts · CC BY-SA" ("Photos:" em inglês, por `t`; os nomes são links para o Open Food Facts e a licença CC BY-SA 3.0) nas quatro telas, só quando há ao menos uma foto exibida, e no diálogo "Photo" enquanto ele mostra opções.
- **Diálogo "Photo"** no catálogo: abre as opções (miniaturas selecionáveis, com nome e marca do produto), "Use icon" e "Remove photo"; erro "Could not load photos. Try again.".
- **Sincronização:** serviço `services/productPhoto.ts` com o laço do Fluxo.

## Validação

- Backend (JUnit, provedor simulado e relógio injetável): criação não chama a API e cria a linha `PENDING` (SC-001); cliente do Open Food Facts (`OpenFoodFactsPhotoSearchClientTest`, contra servidor local): parse, descarte sem código ou sem foto, User-Agent e `cc=br`; higiene, pet e limpeza buscam no projeto irmão, no cliente e no `sync`, com cache separado por projeto; `PhotoUrls` aceita foto (`images.`/`static.`) e página (`world.`) dos quatro projetos e recusa mistura, host forjado, userinfo, `http` e outra porta (`PhotoUrlsTest`); teto de 8 por minuto respeitado entre lotes, contando `photo-options` repetidos e buscas que falharam (SC-002), e o valor vem de `app.photos.per-minute-limit`; busca em cache (24 h, entre famílias) não conta na cota e expira depois de 24 h; `NOT_FOUND` e `REMOVED` não são buscados de novo; erro da API ou do download mantém `PENDING`, conta a tentativa e só repete após 5 min; `chosen_by_user` não é sobrescrito por `sync`; renomear não altera a foto; `PUT` recusa `http`, host estranho, userinfo, porta diferente de 443 e texto inválido; cliente recusa redirecionamento, tipo não permitido e imagem acima de 300 KB; rota da imagem com 401 sem sessão, 404 de outra família e `Cache-Control` privado; isolamento entre famílias; corpo de erro do provedor ausente de respostas e logs; V15 e V16 aplicadas em todos os testes de integração, e a V16 testada à parte (só os "sem foto" das três categorias voltam a pendente, cache limpo, reaplicável); dois `sync` seguidos não buscam o mesmo produto (K2).
- Frontend (Playwright com mocks): miniatura nas quatro telas, ícone sem foto e em `onError`, crédito, trocar e remover, sem rolagem horizontal a 360 px (SC-003 a SC-005).

## Riscos Técnicos

[Grill](grill.md) K1 a K3. Em produção, a Lambda do `sync` espera até 5 buscas e downloads de 5 s: o lote usa timeout total de 20 s. As imagens guardadas ocupam até 300 KB por produto no banco.
