# Tasks: Compact Receipt Review

**Input**: Documentos em `specs/080-compact-receipt-review/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/080-compact-receipt-review`, criada a partir da `spec/080-compact-receipt-review` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Linha, pendência e resumo (US1)

- [x] T001 [US1] **Antes**: prints da revisão em 360 e 1440 px com cupom de 14 itens, dois com pendência.
- [x] T002 [US1] **Pendência e textos**: `pendingReason` com teste unitário e chaves novas em pt e en ([Solutions, Pendência](solutions.md#pendência)).
- [ ] T003 [US1] **Linha compacta e ordem**: linha com nome, descrição, quantidade e preço; pendentes primeiro com motivo; `rank`; `openId` e o painel aberto da linha ([Solutions, Estado novo e Linha](solutions.md#linha)).
- [ ] T004 [US1] **Resumo**: frase no topo; sai a frase de produtos novos do rodapé ([Solutions, Resumo](solutions.md#resumo)).

## Phase 2: Item aberto (US2)

- [ ] T005 [US2] **Rótulos e foco**: um item por vez (troca e fechamento), rótulos curtos com nome acessível (prop opcional `ariaLabel` em `CategorySelect` e `ProductSearchBox`), "Criar com outros dados", foco após erro de confirmação (`jump`, na sequência fixada no Solutions, incluindo data/mercado) ([Solutions, Painel do item](solutions.md#painel-do-item)).

## Phase 3: Lote e fechamento (US3)

- [ ] T006 [US3] **Lote recolhido**: botão com `aria-expanded` e indicador de estado ([Solutions, Lote](solutions.md#lote)).
- [ ] T007 **Testes e gates**: Playwright e ajuste dos specs do Solutions; prints de depois nos cenários da T001; paridade pt/en, `no-literal-text`, `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T003; T002 antes de T003; T003 antes de T004, T005 e T006; T007 por último.
