# Grill: Feature 073 - Compact Pagination

**Feature Branch**: `spec/073-compact-pagination`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 073, Guardrails), `specs/039-*`, `specs/062-*`, `specs/070-*`, `Pagination.tsx`, `PagedList.tsx`, `App.css` (`.pagination*`, `.month-selector`, `scroll-padding-bottom`, `.receipt-fab`), `i18n/{pt,en}/family.ts` (`pagination.*`), `frontend/tests/long-lists.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 039, 062, 068, 070 e 071 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google.

## Limites Já Documentados

- **D1 - Critical**: correção única em `Pagination`, sem estilo por tela; nenhum uso do componente muda de chamada.
- **D2 - Critical**: acima de 720 px o controle fica como está; paginação (20 por página), busca, filtros e ordem não mudam.
- **D3 - Important**: anúncio da troca de página (`role="status"`), foco no começo da lista (039) e controle livre da barra inferior e do "Ler cupom" (062) continuam.
- **D4 - Important**: setas desabilitadas ficam visíveis e no mesmo lugar; alvo de 44 px; dois temas e idiomas.

## Questões Resolvidas

- **Q1 - Um DOM ou dois**: Decidido no modo autônomo (2026-12-24), revisar: opção A, um só DOM; o CSS troca a apresentação em 720 px (texto no computador, seta no celular). Alternativas: B) renderizar dois controles e esconder um (duplica `role="status"` e testes); C) decidir por JavaScript (`matchMedia`, pisca na hidratação e foge do padrão do CSS).
- **Q2 - Glifo das setas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, os mesmos caracteres "‹" e "›" da troca de mês (070), com `aria-hidden`, e o nome acessível (`pagination.previous`/`pagination.next`) no `aria-label` dos botões em todas as larguras. Alternativas: B) ícone SVG novo (assets a manter, sem ganho).
- **Q3 - Texto central no celular**: Decidido no modo autônomo (2026-12-24), revisar: opção A, chave nova `pagination.page_short` ("{page} de {count}" / "{page} of {count}") visível até 720 px; o texto longo atual continua no DOM, escondido só visualmente, para o leitor de tela seguir ouvindo "Página 1 de 3". Alternativas: B) trocar o texto longo pelo curto em todas as larguras (muda o computador, fora de escopo).
- **Q4 - Total de itens**: Decidido no modo autônomo (2026-12-24), revisar: opção A, na mesma linha, depois de "·", em texto menor e cor discreta (`--color-muted`). Alternativas: B) segunda linha sob "1 de 3" (cabe em 48 px, mas aperta e destoa da troca de mês).
- **Q5 - Posição das setas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, grade de três colunas (44 px, 1fr, 44 px) com o centro centralizado; as setas ficam nas pontas e não se mexem com a largura do texto. Alternativas: B) flex com `gap` (setas deslizam quando "9 de 10" vira "10 de 10").
- **Q6 - Estilo das setas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, botões redondos de 44 px (menor que os 48 px da troca de mês, para caber em 48 px de controle), borda de 2 px na cor primária quando ativos e borda neutra, sem preenchimento, quando desabilitados, como a 070. Alternativas: B) botões de 48 px (estoura o teto do controle com folga zero).
- **Q7 - Quando a lista tem uma página só**: Decidido no modo autônomo (2026-12-24), revisar: opção A, sem mudança: só o texto do total quando `showTotal` (039). Alternativas: B) mostrar setas desabilitadas (poluição).

## Riscos

- **K1 - Minor**: `long-lists.spec.ts` busca os botões pelo nome ("Next page", "Previous page"); o `aria-label` mantém o nome, e só asserções sobre texto visível mudam, sem enfraquecer.
- **K2 - Minor**: "Ler cupom" (062) é fixo e a barra inferior cobre o fim da página; o espaço já existe (`scroll-padding-bottom`, `padding-bottom` do conteúdo). A task confirma na tela do cupom com 200 itens, sem criar espaço novo.
