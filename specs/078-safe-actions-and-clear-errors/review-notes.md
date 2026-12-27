# Review notes: 078 - Safe Actions and Clear Errors

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a352c3d

1. solutions.md (Testes) e spec.md (US4/C5): o teste que proíbe "request" e "API" em todos os valores de i18n reprova `admin.no_requests`; a lista de chaves a reescrever termina em "e as chaves de erro semelhantes" sem fechar o conjunto → fechar a lista de chaves de mensagem de sistema (`family.request_failed`, `member.request_failed`, `auth.request_failed`, `common.api_unreachable`, as de `unknown`, as `*_invalid_response`), limitar o teste a ela (ou exceção explícita para `admin.no_requests`) e reescrever o C5 dizendo o que o teste confere.
2. solutions.md (i18n) e spec.md (R2, casos de borda): `app.state_unknown` promete "Toque em Tentar de novo", mas o botão nem sempre aparece (sessão vencida, Lista de compras com lista guardada) e spec e Solutions divergem → texto que não dependa do botão, ou listar por tela onde há `LoadError`; alinhar spec e Solutions sobre o botão com sessão vencida.
3. solutions.md (PurchaseRegistration/PurchaseList) e grill.md (Q5): `scrollIntoView({block:'center'})` não respeita `scroll-margin-bottom`; Q5 decide outro mecanismo → um mecanismo só (ex.: `focus()` + `scroll-margin-bottom` com a altura do botão), dizer o que acrescenta ao padding-bottom existente em `App.css`, manter teste C4 em 360 px.
4. tasks.md: T003 e US2.3 listam telas que C2 e os testes não cobrem → listar telas/arquivos da US2.3 (`FamilyPage` com `familyLoadError` e `membersLoadError`, `ProductCatalog`, `ProductsTab`, `ShoppingPage`, `PurchaseRegistration`, `ReceiptImport`), dizer quais têm teste Playwright, excluir `AdminPage` e `ReceiptImport` se `receipt.try_again` já cobre.
