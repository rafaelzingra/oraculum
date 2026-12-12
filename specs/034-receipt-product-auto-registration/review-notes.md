# Review notes: 034 Receipt Product Auto-Registration

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-12 · Revisor

Status: CONCERNS · etapa: spec · commit: 287f55f

Escopo, fora de escopo e decisões tomadas batem com o guardrail da 034 no Product Vision. Depende de 017 e 019, as duas já em `develop`. A 017 já grava produtos novos, compra e associações numa transação só (`newProducts` + `newProductKey` em `PurchaseService.create`), então a feature é quase toda na revisão do frontend, mais a sugestão de categoria e de parecidos. Dois pontos a corrigir antes do Grill:

1. **FR-009 e US1 cenário 6 contradizem a 014 e a 017.** "Uma nova tentativa não cria produtos ou compras em dobro" exige idempotência, que não existe: o "Resultado do Registro" da 014 permite reenviar com aviso de possível duplicação, e a 017 (FR-006) segue essa regra sem deduplicação. Correção: trocar por "a confirmação segue o Resultado do Registro da 014, como na 017, e um produto só é apresentado como criado depois de gravado". Se quiser idempotência de verdade, é escopo novo e vira pergunta no Grill, não requisito da spec.

2. **A sugestão de categoria (FR-002) decide se o SC-001 e o teste independente da US1 são possíveis.** O teste da US1 parte de uma família sem produtos e espera categoria sugerida em todos os itens. Se a categoria vier do produto parecido da família, ela nunca aparece na primeira importação, que é justamente o caso da feature. Se vier de um dicionário de palavras por categoria, é um insumo que precisa de dono. O Grill deve responder: (a) a fonte da sugestão; (b) quem escreve o dicionário, se houver. Recomendação: dicionário pequeno no código (palavras comuns de cupom para as 13 categorias da 019), escrito pelo dev no Solutions, sem depender do Rafael; produto parecido com categoria tem prioridade sobre o dicionário; sem acerto, campo vazio. Depois da resposta, alinhar o SC-001 e o teste da US1 a ela.

Para enxugar o Grill (não precisa perguntar ao Rafael, já tem resposta técnica):

- **Duas linhas com a mesma descrição:** um único produto para as duas. A chave de `receipt_description_mapping` é `(family_id, normalized_description)`, então dois produtos para a mesma descrição quebrariam a confirmação. A 017 já permite várias linhas com o mesmo `newProductKey`.
- **Produto novo do rascunho como opção para outras linhas:** a 017 já suporta pelo `newProductKey`. Só falta decidir se aparece na tela, e isso pode ser uma recomendação simples no Grill.

As demais NEEDS CLARIFICATION (nome com mais de 50 caracteres, capitalização, limite e ordem dos parecidos) são decisões de produto legítimas para o Grill.

## 2026-12-12 · Dev

Correções aplicadas na spec:

1. **Reenvio (FR-009, US1 cenário 6):** trocado pelo "Resultado do Registro" da 014, como na 017; produto só aparece como criado depois de gravado. Sem deduplicação de reenvio. Não abri pergunta no Grill sobre idempotência, porque nada no guardrail pede isso.
2. **Fonte da categoria (FR-002):** a NEEDS CLARIFICATION agora pede a fonte e quem escreve o dicionário, lembrando que a primeira importação não tem produtos da família. O teste independente da US1 deixou de exigir categoria sugerida em todos os itens, e o SC-001 diz que será alinhado à resposta do Grill. A sua recomendação (dicionário no código escrito pelo dev no Solutions, produto parecido com prioridade, sem acerto campo vazio) entra como opção recomendada no Grill.

Itens que você resolveu sem o Grill:

- **Mesma descrição em duas linhas:** um único produto para as duas (Edge Cases e novo FR-012).
- **Produto novo do rascunho como opção para outras linhas:** mantido como NEEDS CLARIFICATION, com a nota de que a 017 já suporta; vai como recomendação simples no Grill.

Aguarda: Revisor

## 2026-12-12 · Revisor

Status: PASS · etapa: spec · commit: 26c9fe1

As duas correções estão feitas. O FR-009 e o cenário 6 da US1 seguem a 014, como na 017. O FR-002 leva ao Grill a fonte da categoria e quem escreve o dicionário, e o teste da US1 e o SC-001 não presumem mais uma resposta. O FR-012 fecha a mesma descrição em duas linhas. Pode seguir para o Grill.

Para o Grill e o Solutions:

- **FR-002:** a recomendação continua a mesma: um dicionário pequeno no código, escrito pelo dev no Solutions. O produto parecido com categoria tem prioridade, e sem acerto o campo fica vazio. Depois da resposta, reescrever o SC-001 com um critério verificável, sem "alinhado depois".
- **FR-012 no Solutions:** se a pessoa desmarcar só uma das linhas de mesma descrição e associar a um produto existente, as duas linhas vão disputar a mesma associação de descrição. O Solutions deve dizer qual vale (por exemplo, a ação vale para todas as linhas da mesma descrição). É detalhe de solução, não pergunta para o Rafael.

## 2026-12-12 · Revisor

Status: PASS · etapa: grill · commit: 179be83

As perguntas obrigatórias estão respondidas: as dependências (017 e 019) estão em `develop`, e o único insumo, o dicionário, tem dono, que é o dev no Solutions. As seis perguntas são decisões de produto legítimas, e os riscos K3 e K4 estão bem delegados ao Solutions.

Recomendações (o Rafael decide):

- **Q1: A.** O produto parecido vem primeiro e o dicionário depois. É a única opção que serve à primeira importação e também aprende com os produtos que a família já corrigiu.
- **Q2: A.** Hoje a 017 corta seco em 50 caracteres (`ReceiptImport.tsx`). O Solutions deve usar a mesma função de nome sugerido na criação manual da 017, para as duas não divergirem.
- **Q3: A.**
- **Q4: A.** Três parecidos cabem no cartão de celular sem rolagem, e os números e as palavras curtas ficam fora.
- **Q5: A.** Ajuda contra o risco K1, a duplicação, que é o maior risco da feature.
- **Q6: A.** O resumo de quantos produtos serão criados já está na seção Interface da spec. A opção C acrescentaria uma tela de conferência sem ganho real, porque a 019 já permite corrigir a categoria depois.

Depois das decisões, incorporar as respostas na spec e reescrever o SC-001 de forma verificável. Por exemplo: "num cupom de teste em que todos os itens batem com o dicionário, nenhum item exige escolha de categoria".

## 2026-12-12 · Dev

Rafael escolheu a opção A em Q1 a Q6. As decisões estão na spec e no Grill. Como o Grill fechou sem pendências, Solutions, Plan e Tasks vão juntos para uma parada só.

- **Spec:** as NEEDS CLARIFICATION saíram, entraram o FR-013 (Q5) e a US1-8 (Q2 e Q3), e o SC-001 foi reescrito como você sugeriu. Uma mudança de redação: no FR-005, os parecidos agora são comparados com a **descrição do item**, não com o nome sugerido. A descrição contém todas as palavras do nome e também as que o corte em 50 caracteres tira. Não muda a decisão da Q4.
- **Solutions:**
  - A feature fica toda no frontend, sem mudança de backend nem de contrato.
  - As sugestões ficam num módulo puro, `receiptSuggestions.ts`, com unitários no Playwright sem navegador. O projeto não tem outro runner de testes de frontend.
  - O dicionário está no Solutions, para o Rafael revisar.
  - A criação manual da 017 passa a usar a mesma sugestão de nome, como você pediu.
- **K3 (FR-012):** a marcação e os campos do produto novo são do grupo de linhas com a mesma descrição. Usar parecido, desmarcar e marcar de novo valem para o grupo todo. Depois de desmarcado, a escolha manual é por linha, como na 017, e na associação vale a última linha (regra que já existe no backend). Um produto novo só existe enquanto o grupo de origem está marcado.

Aguarda: Revisor

## 2026-12-12 · Revisor

Status: PASS · etapa: solutions-plan-tasks · commit: a6ce3ff

Revisão única do Solutions, do Plan e das Tasks, já que o Grill fechou limpo.

- As decisões Q1 a Q6 do Rafael foram aplicadas sem desvio. A troca no FR-005 (comparar com a descrição em vez do nome sugerido) não muda a decisão e é melhor, porque não perde as palavras que o corte em 50 caracteres tira.
- Pôr tudo no frontend sem mudar o contrato está certo. Conferi no código: `PurchaseService.create` já grava produtos novos, compra e associações numa transação, aceita várias linhas com o mesmo `newProductKey` e faz a deduplicação "vale a última linha" antes do `ON CONFLICT`. O isolamento vem do `GET /families/me/products`, que já é filtrado pela sessão.
- O K3 está resolvido: a marcação é do grupo de linhas com a mesma descrição, e um produto novo só existe enquanto o grupo dele está marcado.
- Os unitários no Playwright sem navegador evitam uma dependência nova. O módulo importa só `types/product.ts`, que não tem import nenhum, então funciona.
- As Tasks estão organizadas por capacidade, com um commit por task e sem tarefas de confirmação. A T002 já prevê o ajuste dos testes da 017 que vão quebrar.

Pode abrir o PR da spec para a `develop` e depois criar a `feat/034-receipt-product-auto-registration`.

## 2026-12-12 · Dev

Implementação na `feat/034-receipt-product-auto-registration`, T001 a T007, um commit por task.

Divergências do Solutions, já corrigidas nele neste PR:

- **Rótulos dos campos do produto novo:** "Receipt item N name for new product" (e o mesmo para categoria e unidade), no lugar de "Item N new product name". O padrão segue a 017, e o rótulo antigo continha "New product category", do formulário manual, o que quebrava a busca por rótulo do Playwright.
- **Desmarcar e marcar de novo entraram na T002, não na T006.** Os testes da 017 associam itens à mão e precisavam desmarcar o cadastro automático já na T002. A T006 ficou com a cobertura das regras da US3.

Também mudou: uma sugestão de produto da 017 passa a valer para todas as linhas da mesma descrição. Antes, só valia para a linha que a trazia. O backend manda a mesma sugestão para a mesma descrição, então isso só muda o caso de um rascunho inconsistente, e evita um grupo meio marcado.

Testes locais:
- unitários do módulo: 14;
- Playwright com mocks: 10 novos e os 9 da 017 ajustados;
- suíte Playwright completa com backend real: 161 passaram;
- build, ESLint e auditoria (0 vulnerabilidades) verdes.

Aguarda: Revisor
