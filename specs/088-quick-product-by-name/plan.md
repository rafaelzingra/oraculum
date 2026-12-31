# Plan: 088 - Quick Product by Name

- **Ordem:** primeiro o back-end (migration, serviço, rotas, testes), porque a tela depende do contrato; depois o cliente e a função pura; depois a busca da lista e a compra manual; por fim o ajuste pós-nota, os testes de tela e os prints.
- **Integração:** na revisão da nota o provisório adota a unidade da linha; a tela chama `quick`, depois o `POST .../shopping-list/items` existente, e em segundo plano `suggest-category`. A nota chama `complete` depois de salvar a compra. Contrato em [Solutions](solutions.md#contrato-de-api).
- **Riscos técnicos:** duplicata por toques simultâneos (trava a família na transação); IA lenta ou fora do ar (nunca bloqueia, falha ignorada); `ProductSearchBox` é compartilhado pelas três telas (a nova prop é opcional e os testes de 075 seguem passando); a busca desligada com catálogo vazio (ajustar a condição em `ShoppingList.tsx`).
- **Validação:** testes do back-end e do front-end, `tsc` e lint; Playwright dos fluxos de [Solutions](solutions.md#testes); prints em 360 px; roteiro à mão no PR: digitar um nome novo na lista, ver o item entrar, importar uma nota com esse produto e ver unidade e categoria corrigidas.
