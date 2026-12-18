# Solutions: Feature 018 - Family Invitation

**Feature Branch**: `spec/018-family-invitation`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md), [ADR-002](../../docs/adr/ADR-002-serverless-low-cost-hosting.md), código atual de `family`, `federated` e `App.tsx`.

## Objetivo

Definir como gerar, guardar, abrir e aceitar o convite por link, preservar o convite no Google Login e mostrar quem tem acesso, sem mudar as features existentes. As regras de negócio estão na Spec e não são repetidas aqui.

## Decisões Técnicas

### Isolamento por família (K5)

Verificado no código: nenhuma tabela de dados tem `user_id`, e todos os serviços (`FamilyMemberService`, `ProductService`, `StoreService`, `ShoppingListService`, `PantryService`, `PurchaseService`, `ReceiptImportService`) resolvem a família por `user_family`. Um segundo vínculo na mesma família dá acesso a tudo sem mudar nenhuma feature (SC-002). O esquema já permite vários usuários por família, porque `uq_user_family_user` é só sobre `user_id`.

### Valor do convite e armazenamento (K2, K6)

- **Token**: 32 bytes de `SecureRandom`, em Base64 URL sem padding (43 caracteres). Não carrega dados e não pode ser adivinhado (FR-003).
- **No banco fica só o SHA-256 do token** (`token_hash`, hex). Quem lê o banco não consegue montar um link válido.
- **Consequência visível, confirmada na revisão** ([review-notes](review-notes.md)): o link só pode ser mostrado no momento em que é gerado. Depois de recarregar a tela, a família vê "convite ativo até <data e hora>" com "Invalidar" e "Gerar novo link" (que invalida o anterior, FR-005), mas não o link de novo. A alternativa, guardar o token em texto puro para reexibir o link, está em Alternativas.
- O token nunca vai para log nem para mensagem de erro. Valores com formato inválido seguem o mesmo caminho de busca por hash, para que formato inválido, inexistente, expirado, usado e invalidado tenham a mesma resposta e um tempo parecido (FR-010, K6).

### Link e roteamento no frontend

- **Formato:** `<origem>/#invite=<token>`. O fragmento (`#`) não é enviado ao servidor, então o token não aparece em logs do CloudFront nem da Lambda. Ele também não vai no cabeçalho Referer (K2).
- **Ao carregar o app** com `#invite=`, o token vai para o `sessionStorage` (`oraculum.pendingInvite`), e o endereço é trocado por `#invite` com `history.replaceState`. Assim o token sai da barra de endereço e do histórico.
- **Enquanto houver convite pendente,** o app mostra a tela do convite no lugar da tela de login ou da tela da família.

### Google Login sem perder o convite (K4)

- A tela do convite chama o `startFederatedLogin` da 005, sem nenhuma mudança no fluxo OAuth.
- O callback da 005 já volta sempre para `app.frontend-url` com `?federatedSuccess=true`. O token continua no `sessionStorage` da mesma aba, e o app reabre a tela do convite.
- **Nenhum parâmetro de retorno novo é aceito pelo backend:** não existe redirecionamento aberto a validar.

### Endpoints e roteamento (ADR-002)

Os caminhos ficam sob `/families`, que já é encaminhado à API no CloudFront (ADR-002), sem nova regra de origem. A abertura do convite é pública; os demais exigem sessão.

### Contrato da API

Mesmo padrão das features anteriores:
- corpo JSON exato, com campos extras ou query string resultando em `400 INVALID_REQUEST`;
- `403` sem sessão, como nos endpoints anteriores (Spring Security responde `403` para rota autenticada sem cookie; o frontend trata `401` e `403` igual);
- erros no formato `{ "error": "<mensagem>", "code": "<CODE>" }`;
- datas em ISO-8601 com offset.

| Método e caminho | Sessão | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| `POST /families/me/invitations` | sim | vazio | `201 { "token": "<43 chars>", "expiresAt": "..." }` | `409 FAMILY_NOT_FOUND` (sem família), `409 FAMILY_FULL` (2 usuários) |
| `GET /families/me/invitations/active` | sim | — | `200 { "invitation": { "expiresAt": "..." } }` ou `200 { "invitation": null }` | `409 FAMILY_NOT_FOUND` |
| `DELETE /families/me/invitations/active` | sim | — | `204` (também sem convite ativo) | `409 FAMILY_NOT_FOUND` |
| `GET /families/me/users` | sim | — | `200 [ { "email": "..." } ]`, ordenado por entrada na família | `409 FAMILY_NOT_FOUND` |
| `POST /families/invitations/lookup` | não | `{ "token": "..." }` | `200 { "familyName": "...", "expiresAt": "..." }` | `404 INVITATION_INVALID` |
| `POST /families/invitations/accept` | sim | `{ "token": "..." }` | `200 { "id": "...", "name": "..." }` (a família, como `GET /families/me`) | `404 INVITATION_INVALID`, `409 ALREADY_IN_FAMILY`, `409 FAMILY_FULL` |

- O token vai no corpo, não no caminho, para não aparecer em log de URL (K2).
- `lookup` não exige sessão porque a tela do convite mostra o nome da família antes do login (US2-1). Ela não devolve nada além do nome e da validade.
- `GET /families/me/users` devolve só o email (FR-014): sem id de usuário nem data.
- Na tela, o link é montado pelo frontend com o `token` da resposta e a origem atual.

### Persistência

Em `schema.sql`, idempotente como nas features anteriores, enquanto a Feature 022 (migrations) não existe:

```sql
CREATE TABLE IF NOT EXISTS family_invitation (
    id UUID PRIMARY KEY,
    family_id UUID NOT NULL,
    token_hash CHAR(64) NOT NULL,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(10) NOT NULL,
    accepted_by UUID,
    accepted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_family_invitation_token UNIQUE (token_hash),
    CONSTRAINT ck_family_invitation_status CHECK (status IN ('ACTIVE', 'ACCEPTED', 'REVOKED')),
    CONSTRAINT fk_family_invitation_family FOREIGN KEY (family_id) REFERENCES family(id),
    CONSTRAINT fk_family_invitation_created_by FOREIGN KEY (created_by) REFERENCES app_user(id),
    CONSTRAINT fk_family_invitation_accepted_by FOREIGN KEY (accepted_by) REFERENCES app_user(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_family_invitation_active ON family_invitation (family_id) WHERE status = 'ACTIVE';
```

- **Expirado** é `ACTIVE` com `expires_at <= now()`, calculado na consulta, sem job de limpeza.
- **`expires_at = now() + 7 dias`** é gravado pelo banco, para não depender do relógio da Lambda (FR-004).
- **O índice parcial garante no banco** um único convite ativo por família (FR-005).

### Transações e concorrência (K3)

Os dois fluxos que alteram dados travam a família com o `lockFamily` (`SELECT ... FOR UPDATE`) que já existe. Assim, gerar, invalidar e aceitar na mesma família ficam em fila.

- **Gerar:**
  1. Resolve a família do usuário e trava a família.
  2. Conta `user_family`: com 2 usuários, `FAMILY_FULL`.
  3. Marca o convite `ACTIVE` como `REVOKED`.
  4. Insere o convite novo.
- **Aceitar:**
  1. Busca por `token_hash` com `status = 'ACTIVE' AND expires_at > now()`; não achou, `INVITATION_INVALID`.
  2. Trava a família do convite.
  3. Relê o convite com `FOR UPDATE` e confere de novo se ainda vale.
  4. Usuário já tem família: `ALREADY_IN_FAMILY`.
  5. Família com 2 usuários: `FAMILY_FULL`.
  6. Insere em `user_family` e marca o convite `ACCEPTED` com `accepted_by` e `accepted_at`.
  - Com o lock, a segunda aceitação simultânea encontra o convite já `ACCEPTED` e recebe `INVITATION_INVALID` (US2-7).
  - A violação de `uq_user_family_user`, com a mesma pessoa aceitando outro convite ao mesmo tempo, vira `ALREADY_IN_FAMILY`.
  - Tudo na mesma transação: falha em qualquer passo não deixa vínculo nem convite consumido.
- **Invalidar:** marca o convite `ACTIVE` da família como `REVOKED`. É idempotente.

### Interface

Textos em inglês, como no resto do app. Os rótulos da Spec viram:
- "Invite person", "Copy link", "Invalidate" e "Generate new link";
- "People with access";
- "Join family", "Not now" e "Sign in with Google".

**Tela da família** (`FamilyPage`):
- painel "People with access" com `GET /families/me/users`;
- painel de convite com `GET /families/me/invitations/active`.
- Com 2 usuários, o painel explica o limite e não oferece convite.
- Ao gerar, o link aparece com "Copy link" (`navigator.clipboard`) e, quando houver `navigator.share`, com o compartilhamento nativo.

**Tela do convite** (componente novo):
- Chama `lookup` e mostra o nome da família e a validade.
- **Sem sessão:** "Sign in with Google".
- **Com sessão e família:** a mensagem de que a pessoa já pertence a uma família, sem "Join family" (US2-5).
- **Com sessão e sem família:** "Join family" como ação principal em destaque no celular.
- **"Not now":** limpa o convite pendente.

**Resultado da aceitação**, no padrão de `mutation.ts`:
- sucesso: limpa o convite pendente, carrega a família e abre `#family`;
- `404` ou `409`: mensagem específica;
- falha de rede: consulta `GET /families/me`. Se a pessoa agora tem família, trata como sucesso; senão, mostra o erro e permite tentar de novo, sem vínculo duplicado (Edge Cases).

## Validação

- **Unitários:**
  - geração do token e do hash;
  - validação do corpo dos endpoints;
  - mapeamento de exceções para códigos.
- **Integração (PostgreSQL real):**
  - geração com invalidação do anterior e índice parcial;
  - limite de 2 ao gerar e ao aceitar;
  - aceitação concorrente do mesmo convite (uma entra);
  - mesma pessoa aceitando dois convites;
  - expirado, usado, invalidado, inexistente e formato inválido com a mesma resposta, sem o nome da família;
  - `lookup` sem sessão;
  - lista de usuários isolada por família;
  - segundo usuário vendo e alterando os dados de cada área (SC-002).
- **Playwright, viewport de 360 px, com mocks:**
  - gerar, copiar, invalidar e o limite atingido;
  - convite pendente sobrevivendo ao retorno do login (simulado pelo `sessionStorage` e por `?federatedSuccess=true`);
  - confirmar, desistir, convite inválido, pessoa que já tem família e recuperação da falha de rede na aceitação.
- **Playwright com backend real:** dois usuários com conta local (Q7). A gera o link, B abre, aceita e vê os dados de A, e um item criado por B aparece para A.
- **Manual (Rafael, sem bloquear task):** o mesmo fluxo com Google Login real.

## Alternativas

- **Token em texto puro no banco, para reexibir o link:** rejeitado como padrão. Com acesso de leitura ao banco, alguém poderia entrar em uma família que ainda tenha vaga. O custo da escolha é a consequência visível descrita acima, aceita na revisão.
- **Token assinado sem estado (JWT):** rejeitado. Não permite uso único nem invalidação (FR-005, FR-006, US3) sem guardar estado mesmo assim.
- **Token no caminho (`GET /families/invitations/{token}`):** rejeitado. O token apareceria em logs de URL.
- **Convite dentro do `state` do OAuth ou parâmetro de retorno no callback:** rejeitado. Mudaria o fluxo da 005 e abriria espaço para redirecionamento aberto (K4). O `sessionStorage` resolve sem tocar no backend de autenticação.
- **Endpoints fora de `/families`:** rejeitado. Exigiria uma nova regra de origem no CloudFront da ADR-002.

## Riscos Técnicos

- **Navegador embutido de aplicativos de mensagem:** o Google bloqueia login dentro do WebView de alguns apps (`disallowed_useragent`). Quem abrir o link dentro do WhatsApp pode não conseguir entrar com Google ali. O `sessionStorage` também não passa do WebView para o navegador. Mitigação, confirmada na revisão: se o login falhar, a tela do convite orienta a abrir o link no navegador. Validação manual no celular, no plano.
- **Convite pendente em outra aba:** o `sessionStorage` é por aba. Se o login abrir em outra aba, o convite precisa ser aberto de novo pelo link. Aceitável: o fluxo da 005 usa a mesma aba.
- **`schema.sql` sem migrations:** a tabela nova segue o padrão idempotente das features anteriores até a 022.
