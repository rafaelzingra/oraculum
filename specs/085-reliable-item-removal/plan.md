# Plan: 085 - Reliable Item Removal

- **Ordem:** primeiro a remoção independente com tratamento de 409 e falha; depois o mesmo 409 no "Fixo" e o filtro das sugestões; por fim testes, gates e prints.
- **Integração:** só front-end (`ShoppingList.tsx` e i18n pt/en); serviço, backend e `infra/` intactos. Detalhes em [Solutions](solutions.md#componentes).
- **Riscos técnicos:** leitura automática e releitura devolvendo o item no meio da remoção (contador de remoções e `mutations`); mensagem de falha com várias remoções (vale a última).
- **Validação:** `tsc`, lint e suítes do front; Playwright com resposta normal, lenta, 409 e falha; prints em 360 px no PR.
