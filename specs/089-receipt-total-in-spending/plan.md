# Plan: 089 - Receipt Total in Spending

- **Ordem:** primeiro dados e backend de compra (coluna, `total` e `undetailed`); depois a leitura da nota e o rascunho; em seguida o endpoint de completar; por fim o front (tipos, insights, Análises, revisão), testes, gates e prints.
- **Integração:** o `PurchaseResponse` é a ponte: o front só lê `total`, `receiptTotal` e `undetailed`. A confirmação devolve o `receiptTotal` do rascunho. Contrato e telas em [Solutions](solutions.md).
- **Riscos técnicos:** marcação do "Valor a pagar" na página real (parser tolerante, fallback para a soma dos itens); regressão dos números de compras sem total (teste de paridade); rota `by-access-key` convivendo com `/{id}` (caminho literal mais específico, coberto por teste); diferenças de centavos aparecendo como linha (aceito, spec).
- **Validação:** testes de unidade e integração do backend, Vitest dos insights, Playwright da revisão, de Análises e do Painel a 360 e 1440 px; `tsc`, lint e Checkstyle; prints no PR. Conferir o "Valor a pagar" na primeira nota real.
