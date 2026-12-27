# Solutions: 078 - Safe Actions and Clear Errors

## Decisão

Só frontend, reaproveitando padrões que já existem: a confirmação em linha de `StorePage`, o "Tentar de novo" de Painel e Calendário e `Message`. Entram um componente `LoadError`, uma validação por campo ao lado de `draftToInput` e a reescrita de textos. Descartados: modal e toast (Grill Q1, R6 da spec).

## Contrato de API

Nenhum. Sem mudança em endpoints, cabeçalhos, banco, backend ou `infra/`.

## Dados e segurança

Sem dados novos. Nenhuma mensagem passa a mostrar dado sensível; a remoção continua usando a mesma chamada e as mesmas permissões.

## Componentes

- **`Visual.tsx`:** `LoadError({ message, onRetry, busy })`: `Message tone="error"` (`role="alert"`) mais `Button variant="secondary"` com `t('common.try_again')`. Chave nova `common.try_again` ("Tentar de novo" / "Try again") nos arquivos de `shell`; as chaves por tela já existentes ficam como estão e não são removidas.
- **Telas com carga (R2/US2):** `ShoppingList` (só quando não há lista, `hasList` falso), histórico em `StorePage` e `PurchaseRegistration` (lojas e compras com repetição separada), `PantryPage`, `InsightsPage`, `RecipesPage`, e as de `FamilyPage` (`membersLoadError`, `familyLoadError`), catálogo de produtos e `ReceiptImport` onde houver erro de carga sem botão. Cada tela troca `Message tone="error"` pelo `LoadError`, passando a função de carga que já existe (por exemplo `refresh`, ou a do `useEffect` extraída), que limpa o erro e repete só aquela chamada. Com `authExpired`, mostra a mensagem de sessão vencida sem o botão.
- **`FamilyPage.tsx`:** estado `confirmingMember` (id ou `null`). O botão "Remover" só define `confirmingMember`; a confirmação (`delete-confirmation`, mesma classe de `StorePage`) chama `onRemoveMember(member)`, e "Manter" fecha. Abrir editar fecha a confirmação, abrir a confirmação fecha a edição. `App.tsx` e `member.ts` não mudam. Chaves novas: `family.remove_question` (com `{name}`), `family.remove_confirm`, `family.remove_confirm_aria`, `family.keep`, `family.keep_aria` (pt e en).
- **`PurchaseFormFields.tsx`:** nova função `validateDraft(draft, stores, products): DraftErrors` (`{ date?, store?, items: { product?, quantity?, unitPrice? }[] }` com chaves de i18n) que usa as mesmas regras de `draftToInput`; `draftToInput` passa a chamar `validateDraft` e devolver `null` se houver erro. O componente recebe `errors?: DraftErrors` e mostra, por campo, `aria-invalid` e a mensagem embaixo (`<span id>` ligado por `aria-describedby`, `role="alert"` só no primeiro). `Field` ganha `error?: string` opcional (mostra a mensagem e liga `aria-invalid` e `aria-describedby`; sem `error`, igual a hoje). `ProductSearchBox` e o `select` de mercado recebem o mesmo tratamento.
- **`PurchaseRegistration.tsx` e `PurchaseList.tsx` (edição):** estado `attempted` e `errors`; ao enviar, calcula `validateDraft`; se há erros, grava, foca o primeiro campo inválido (`querySelector('[aria-invalid="true"]')`, `focus()` e `scrollIntoView({ block: 'center' })`) e não chama o servidor. Depois da primeira tentativa, cada mudança recalcula só os erros do campo alterado. `blankDraft` passa a trazer a data de hoje (função de data local já usada pelo app; se a data de hoje já vem de outro lugar, reaproveitar). `invalidPurchaseMessage` e `purchase.invalid` saem.
- **CSS (`App.css`):** `.field-error` (cor de erro do tema, tamanho pequeno) e `scroll-margin-bottom` mais `padding-bottom` no formulário de compra manual com a altura do botão flutuante (Grill Q5).
- **i18n:** reescrever os textos das chaves `common.api_unreachable`, `auth.request_failed`, `family.request_failed`, `member.request_failed`, `mutation.unknown`, `mutation.unknown_sign_in`, `app.state_unknown`, `app.state_unknown_sign_in`, `purchase.unknown_access`, `purchase.unknown_session`, `store.unknown_access` e as chaves de erro semelhantes em `pt` e `en` (mesmas chaves nos dois). Textos: sem conexão ("Não foi possível falar com o servidor. Confira a internet e tente de novo."), falha genérica ("Não foi possível concluir. Tente de novo."), estado desconhecido de carga ("Não foi possível carregar. Toque em Tentar de novo."), resultado desconhecido (Grill Q6). Mensagens de campo: `purchase.error_date`, `purchase.error_store`, `purchase.error_product`, `purchase.error_quantity`, `purchase.error_price`.

## Testes

- **Unidade:** `validateDraft` (cada campo, vários juntos, edição) e as chaves de i18n (pt e en têm as mesmas chaves, e nenhum valor tem os termos proibidos: "requisição", "API", "resultado desconhecido", "request", "outcome unknown"), no estilo dos specs sem `page` já existentes.
- **Playwright (360 px, claro e escuro, `page.route`):** remover membro (não chama antes de confirmar; "Manter" não chama; confirmar chama uma vez); "Tentar de novo" em cada tela da US2 (primeira chamada 500 e segunda 200, conferindo que só a chamada que falhou se repete); compra manual (data de hoje, vários campos faltando com mensagem e foco no primeiro, correção limpa o campo, "Ler cupom" não cobre o campo); mensagem de resultado desconhecido pede conferir. Ajustar os testes existentes que usam os textos antigos (Grill K1); a 077 continua passando.
- **Gates:** `tsc`, lint e as suítes de frontend; backend não muda.
