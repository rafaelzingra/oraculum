# Tasks: Cozy Visual Refresh

**Input**: Documentos em `specs/053-cozy-visual-refresh/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/053-cozy-visual-refresh`, criada a partir da `spec/053-cozy-visual-refresh` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Base (US1)

- [x] T001 [US1] **Tokens e fonte**: tokens de cor, raio e sombra nos dois temas, `@fontsource-variable/nunito` em `main.tsx` e `index.css`, fallback e `swap` ([Solutions, Tokens e fonte](solutions.md#tokens-e-fonte)).
- [x] T002 [US1] **Componentes de apresentação**: `Avatar` com `avatars.ts`, `greeting.ts` (sem nome), `eventEmoji.ts` e `AgendaItem`, `ProgressBar`, `StatCard`, com testes unitários da saudação por horário, da estabilidade do bonequinho e do emoji por tipo ([Solutions, Componentes novos](solutions.md#componentes-novos-só-apresentação)).

## Phase 2: Shell e Dashboard (US1, US2)

- [x] T003 [US1] **Shell**: barra inferior flutuante, sidebar em cartão, emojis no menu, cabeçalho da 048 no novo estilo, textos pt/en ([Solutions, Por tela](solutions.md#por-tela)).
- [x] T004 [US2] **Dashboard**: saudação sem nome, quatro cartões, fileira de bonequinhos (`listFamilyMembers`) e "Hoje na família" (`loadToday` com as três fontes e a virada do mês), cada bloco com carregando, erro com "Tentar de novo" e vazio, erro por bloco preservado e textos pt/en ([Solutions, Por tela](solutions.md#por-tela)); teste unitário de `loadToday` (tipos, amanhã na virada do mês, conta com `dueDay` 31 em fevereiro aparecendo no dia 28, falha parcial e total).

## Phase 3: Lista, agenda e demais telas (US3, US1)

- [x] T005 [US3] **Lista de compras**: progresso, fundo pastel por categoria (`ProductThumb` em catálogo, despensa e cupom; o emoji já vem de `categoryEmoji` em `types/product.ts`), "Tudo pronto! 🎉"; teste unitário de que toda categoria de `productCategories` tem emoji e fundo pastel.
- [x] T006 [US3] **Agenda**: emoji nos dias com item e lista "Vem aí ✨" (até 5, só dados já carregados, sem mês seguinte).
- [x] T007 [US1] **Demais telas**: Despensa, Compras Realizadas, Mercados, Análises, Receitas, Família, Notificações, login e convite no novo estilo; remover subtítulos redundantes e suas chaves de texto.

## Phase 4: Fechamento

- [ ] T008 **Testes**: Playwright das telas novas e dos casos do Solutions (Validação, incluindo estados da fileira de bonequinhos e de "Hoje na família") e ajuste dos specs que dependiam dos textos e do menu antigos; paridade pt/en e `no-literal-text`.
- [ ] T009 **Contraste, celular e gates**: contraste nos dois temas, 360 px sem rolagem horizontal nos dois idiomas, prints de celular dos dois temas no PR, atualizar em `docs/ui-guidelines.md` a frase "Até a 053 ser concluída, tela nova segue o padrão das telas existentes", suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T002; T002 antes de T003 a T007; T003 antes de T004; T008 e T009 por último.
