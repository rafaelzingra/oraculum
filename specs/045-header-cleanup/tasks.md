# Tasks: Header Cleanup

**Input**: Documentos em `specs/045-header-cleanup/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/045-header-cleanup`, criada a partir da `spec/045-header-cleanup` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Cabeçalho e menu (US1, US2)

- [x] T001 [US1] **Remoções e logo**: tirar busca, Settings, ícones e CSS sem uso; `Brand` como link à home (Dashboard, ou Família sem família) no menu e no cabeçalho; ajustar o grid do celular ([Solutions, Cabeçalho e menu](solutions.md#cabeçalho-e-menu-layoutlayoutstsx-appcss)).
- [x] T002 [US2] **Avatar e Sair**: avatar com inicial, menu com e-mail e "Sair", fechamento por clique fora e Esc, `expireCookie` vira `signOut`, textos nos dois idiomas, remover `nav.expire_cookie` e `auth.cookie_expired` (sucesso sem aviso), alvo de 44 px no avatar e em "Sair" ([Solutions](solutions.md)).

## Phase 2: Compras (US3)

- [ ] T003 [US3] **Compra recolhida**: resumo como botão com `aria-expanded`, detalhes e ações só na compra aberta, "aberta" calculada na renderização (`openIds` + edição/confirmação), `openIds` zerado só na troca de página ([Solutions, Compras recolhidas](solutions.md#compras-recolhidas-componentspurchaselisttsx)).

## Phase 3: Fechamento

- [ ] T004 **Testes Playwright**: cenários do Solutions (Validação, incluindo a tela de login sem aviso após "Sair") e ajuste dos testes atuais afetados (Expire cookie, busca, itens de compra visíveis).
- [ ] T005 **Celular e gates**: 360 px nos dois idiomas, alvos de 44 px medidos no `summary` do avatar, em "Sair" e no resumo da compra, prints do cabeçalho, do menu do avatar aberto e do histórico recolhido no PR, `tsc`, lint e Playwright verdes.

## Dependências

T001 e T002 antes de T004; T003 independente de T001 e T002; T005 por último.
