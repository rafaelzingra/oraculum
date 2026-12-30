# Review notes: 088 - Quick Product by Name

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 3fc41e8

1. solutions.md (ReceiptImport) e spec.md (US2.4, R6, C4): a unidade só é corrigida depois de salvar a compra, mas a revisão da nota só preenche quantidade e preço quando a unidade equivale à do produto. Produto provisório nasce "unidade", então linha em kg/l chega sem quantidade e preço e com aviso de unidade → definir que, na revisão, produto `provisional` adota a unidade da linha ao ser escolhido; cobrir dois itens da mesma nota com unidades diferentes para o mesmo provisório; acrescentar aos critérios e testes de tela.
2. solutions.md (ReceiptImport) e spec.md (R6): a categoria sugerida não tem origem para linhas ligadas a produto existente (`p:`). `complete` quase nunca recebe categoria → dizer de onde vem (suggestCategory da 034 sobre a descrição da nota, e/ou resposta da IA da 037), ou retirar a categoria do critério da nota. Ajustar R6, C4 e T008.
3. solutions.md (`suggest-category`): endpoint chama a IA gratuita a pedido do cliente sem limite → registrar limite (só consultar se ainda não houve tentativa, ou reaproveitar a cota da 037) e declarar que a família vem da sessão.
4. solutions.md (`complete`, R5): aceita unidade e categoria em qualquer provisório, sem ligação com compra → declarar que é atalho do próprio cliente da família (filtro por `family_id`), ou exigir ligação com item de compra; dizer o que acontece quando os valores enviados são iguais aos atuais.
5. solutions.md (`quick`) e tasks.md: a trava `FOR UPDATE` só protege chamadas ao `quick`; `ProductService.create` e a criação na importação não travam → declarar que a garantia vale só entre chamadas `quick`, ou usar a mesma trava; pôr o cenário concorrente 201/200 no Solutions e na T002.
