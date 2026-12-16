# Tasks: Dark Theme

**Input**: Documentos em `specs/046-dark-theme/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/046-dark-theme`, criada a partir da `spec/046-dark-theme` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Tokens e cores (US3)

- [x] T001 [US3] **Tokens e cores fixas**: criar os tokens novos e `:root[data-theme="dark"]` com `color-scheme`, migrar as cores fixas de `App.css`, `index.css` e `.tsx` para tokens, separar `--color-primary-ink` e `--color-on-primary`, sem mudança visual no claro; Grep sem hex ou `rgb()` fora de `tokens.css` ([Solutions, Tokens e cores](solutions.md#tokens-e-cores-stylestokenscss-indexcss-appcss)).

## Phase 2: Tema e botão (US1, US2)

- [x] T002 [US1] [US2] **Tema e botão**: `ThemeProvider`, script inicial no `index.html` (conferir o CSP), `ThemeToggle` com ícones `moon`/`sun` ao lado do sino, chaves `theme.*` nos dois idiomas ([Solutions, Tema e persistência](solutions.md#tema-e-persistência-srctheme-indexhtml-maintsx)).

## Phase 3: Fechamento

- [x] T003 **Testes**: contraste dos tokens nos dois temas e Playwright dos cenários do Solutions (Validação), incluindo primeiro acesso claro com sistema escuro e a varredura de telas e estados no escuro.
- [ ] T004 **Celular e gates**: 360 px nos dois idiomas e temas, botão de 44 px, prints de celular do Dashboard e de uma tela com formulário nos dois temas no PR, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T002 e T003; T002 antes de T003; T004 por último.
