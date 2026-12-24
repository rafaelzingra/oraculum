# Tasks: Pantry Action Dialog

**Input**: Documentos em `specs/072-pantry-action-dialog/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/072-pantry-action-dialog`, criada a partir da `spec/072-pantry-action-dialog` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Janela compacta (US1)

- [ ] T001 [US1] **Janela compacta**: propriedade `compact` no `CalendarDayDialog` e CSS `.day-dialog-backdrop--compact` e `.day-dialog--compact`, sobrescrevendo os dois pontos de corte ([Solutions, Janela](solutions.md#janela)).

## Phase 2: Despensa (US1)

- [ ] T002 [US1] **Despensa com a janela**: trocar `ProductActions` por `CalendarDayDialog compact` na `PantryPage`, só com os três botões, fechando no sucesso e mantendo aberta com erro; limpar erro ao fechar; remover o `controls` do cartão; `returnFocus` para o cartão e fechar só se o item ainda for o aberto, com `setOpenId` funcional após o `await` e erro gravado só com a janela do item aberta; foco e rolagem conforme a Spec; remover as chaves `pantry.last_purchase` e `pantry.adjusted` e imports órfãos ([Solutions, Janela e Comportamento](solutions.md#comportamento)).

## Phase 3: Fechamento

- [ ] T003 **Testes e gates**: Playwright e ajuste dos specs do Solutions (janela, ações, fechar sem mudar, erro, foco, `scrollY`, sem rolagem horizontal em 360 e 1440 px, altura em 360 px de no máximo 200 px; botões desabilitados e uma só requisição; fechar durante a ação; erro limpo ao reabrir; ação que falha depois de fechar a janela, sem mensagem ao reabrir; troca de idioma com a janela aberta; "voltar" do celular; `product-grid.spec.ts` sem `aria-controls` na Despensa); tela Produtos intacta; paridade pt/en e `no-literal-text`; prints em 360 px e 1440 px, nos dois temas, da janela aberta e com erro; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T003 por último.
