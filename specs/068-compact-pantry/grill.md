# Grill: Feature 068 - Compact Pantry

**Feature Branch**: `spec/068-compact-pantry`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 068, Guardrails), `specs/042-*`, `PantryPage.tsx`, `ProductCard.tsx`, `ProductCatalog.tsx`, `App.css` (`.product-grid`, `.product-card`, `.pantry-counters`), `i18n/{pt,en}/pantry.ts`, `tests/product-grid.spec.ts`, `tests/pantry-cleanup.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 026, 039, 040, 042, 050 e 053 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google.

## Limites Já Documentados

- **D1 - Critical**: só a apresentação muda; estimativa, status, filtros, busca, ordem, ações e paginação de 20 ficam.
- **D2 - Critical**: cartão inteiro tocável, 44 px no mínimo; status em texto; nome em até duas linhas; nome completo no painel de ações.
- **D3 - Important**: dois temas (046), dois idiomas (044), `docs/ui-guidelines.md`.

## Questões Resolvidas

- **Q1 - Tela Produtos muda junto**: Decidido no modo autônomo (2026-12-23), revisar: opção A, sim; o `ProductCard` é um só e a tela Produtos fica igual, sem status. Alternativas: B) duas variantes do cartão (mais código e telas diferentes para o mesmo conceito).
- **Q2 - Onde ficam os contadores**: Decidido no modo autônomo (2026-12-23), revisar: opção A, o número entra no texto do botão ("Todos 12"), sem elemento extra; o grupo de contadores e seus textos (`pantry.summary`, `pantry.products`) saem. Alternativas: B) número em selo separado dentro do botão (mais marcação para o leitor de tela); C) manter uma linha de texto "12 produtos, 4 acabando" (continua ocupando linha).
- **Q3 - Colunas**: Decidido no modo autônomo (2026-12-23), revisar: opção A, duas colunas fixas até 640 px; acima disso, colunas automáticas de no mínimo 200 px. Alternativas: B) uma coluna no celular (menos produtos por tela, não atinge 8); C) três colunas no celular (nome cortado demais em 360 px).
- **Q4 - Tamanho do ícone**: Decidido no modo autônomo (2026-12-23), revisar: opção A, o `ProductThumb` no tamanho pequeno que já existe (usado nas listas), sem criar tamanho novo; se não existir adequado, 2rem. Alternativas: B) 40 px com fundo colorido (cartão mais alto).
- **Q5 - Linha "Mostrando X de Y"**: Decidido no modo autônomo (2026-12-23), revisar: opção A, fica como está (não é cartão e está fora de escopo); o requisito de 8 produtos é medido com ela. Alternativas: B) esconder sem filtro nem busca (muda a tela além do pedido).
- **Q6 - Ordem do conteúdo no cartão**: Decidido no modo autônomo (2026-12-23), revisar: opção A, nome em cima (até duas linhas) e status embaixo, em uma linha. Alternativas: B) status ao lado do nome (estoura em 360 px).

## Riscos

- **K1 - Minor**: o teste `product-grid.spec.ts` e o `pantry-cleanup.spec.ts` dependem do formato quadrado e dos contadores; devem ser ajustados, sem enfraquecer o que verificam.
- **K2 - Minor**: botões de filtro com número podem quebrar em duas linhas em 360 px no idioma en; aceito, a linha já é `flex-wrap`.
