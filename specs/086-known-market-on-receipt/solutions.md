# Solutions: 086 - Known Market on Receipt

## Decisão

O servidor calcula o mercado sugerido ao montar o rascunho, a partir da chave de acesso da nota e das compras importadas da família; a tela só preenche o campo. Sem migração, rota nova ou dependência (Grill Q2).

## Contrato de API

`POST` de leitura do rascunho da 017 (`ReceiptImportService.draft`): a resposta `200` ganha um campo, o resto fica como está.

- `suggestedStore`: `{ id, name }` do mercado da família, ou `null`.
- Cliente antigo ignora o campo. A confirmação (`storeId` ou `newStore`) não muda.

## Dados

Sem mudança de esquema. Consulta em `PurchaseRepository`, só leitura, filtrada por `family_id` (usa `idx_purchase_family_access_key`):

- CNPJ da nota = `substring(chave, 7, 14)` (posições 7 a 20), raiz = `substring(chave, 7, 8)`.
- Compras com `access_key IS NOT NULL`, junto com `store` pelo par `(family_id, store_id)`.
- Exato: `substring(access_key, 7, 14) = :cnpj`, ordenado por `purchase_date DESC, created_at DESC`, primeiro resultado.
- Rede (só sem exato): `substring(access_key, 7, 8) = :raiz`, `SELECT DISTINCT store_id`; um resultado devolve o mercado, mais de um devolve vazio (Grill Q1).

## Segurança

Leitura restrita à família do usuário autenticado, como o restante do rascunho. A resposta só traz id e nome de mercado da própria família; nenhum CNPJ é devolvido nem gravado. Sem dado novo persistido.

## Componentes

- **Backend:** `AccessKey` ganha `cnpj(String)` e `cnpjRoot(String)` (puros). `PurchaseRepository.findStoreByCnpj(family, cnpj)` e `findStoresByCnpjRoot(family, root)`. `ReceiptImportService.Draft` ganha `StoreDraft suggestedStore` (record `{ String id, String name }`); a busca roda em `try/catch` e qualquer falha vira `null` (K3). O controller serializa o campo.
- **Frontend:** `types/receipt.ts` (`suggestedStore: { id: string; name: string } | null` em `ReceiptDraft`) e guarda em `services/receipt.ts` (campo aceito como objeto válido ou `null`; ausente vira `null`). Em `ReceiptImport.tsx`, ao entrar na revisão (onde hoje chama `setPhase({ name: 'review', draft })`): se `draft.suggestedStore` existe em `stores`, `setStoreRef('s:<id>')`; senão `setStoreForm({ name: nameSuggestion(draft.issuerName), error: null })` (Q4, R5). Fluxo de troca, cancelar e criar mercado inalterado. Sem texto novo visível.

## Testes

- Backend (integração em PostgreSQL, junto de `ReceiptImportIntegrationTest`): CNPJ exato sugere; dois mercados para o mesmo CNPJ devolve o da compra mais recente; compra antiga (chave já gravada) vale; compra manual e de outra família ignoradas; raiz com um mercado sugere, com dois não, e exato vence a raiz; mercado trocado depois vale o atual; falha simulada na busca devolve `null` e o rascunho segue. Unitários de `AccessKey.cnpj` e `cnpjRoot`.
- Frontend (Playwright, mocks de rede): mercado reconhecido vem selecionado e é trocável; sugerido ausente de `stores` abre "criar mercado"; `null` abre "criar mercado" com o nome da nota, criar e confirmar envia `newStore`; cancelar o formulário volta ao seletor vazio; payload de confirmação inalterado; ajustar todos os specs do Playwright que mockam `receipt-imports` (não só os `receipt-*`: long-lists, mobile-experience, product-icons, product-search-box, product-search-purchase, purchase-management-integration, shopping-menu etc.) e presumiam seletor vazio ou sem formulário aberto, sem enfraquecer.
- Gates: `tsc`, lint, suítes do front e do back.
