# Grill: Feature 062 - Full Interface Review

**Feature Branch**: `spec/062-full-interface-review`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 062, Guardrails), `docs/ui-guidelines.md` ("Padrões no computador"), `ShoppingList.tsx` (menu por nome e deslizar), `tests/mobile-experience.spec.ts`, `playwright.config.ts`, `App.css`.

## Perguntas obrigatórias

- **Dependências reais**: 021, 039, 046, 052, 053, 058, 061, 063, 064, 065, 066, 067 e 068 estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real); os dados fictícios ficam nos testes.

## Limites Já Documentados

- **D1 - Critical**: só interface; sem backend, API, regra de negócio, cor ou texto novo (fora o rótulo do "⋯").
- **D2 - Critical**: a feature só termina com todas as linhas da tabela em "ok".
- **D3 - Important**: dois temas, dois idiomas, alvo de 44 px, contraste.
- **D4 - Important**: corrigir no componente ou estilo compartilhado quando o problema se repete.

## Questões Resolvidas

- **Q1 - Fixar e remover com mouse**: Decidido no modo autônomo (2026-12-24), revisar: opção A, botão "⋯" discreto na ponta da linha, visível sempre, que abre o menu que já existe (o clique no nome continua funcionando). Alternativas: B) "⋯" só ao passar o mouse (não aparece no teclado nem é descoberto); C) dois ícones (fixar e lixeira) por linha (polui a linha limpa da 058).
- **Q2 - Levantamento da tabela**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a tabela foi levantada abrindo o app (build de produção, Chromium, API simulada) em 360, 768 e 1440 px, em pt e en, com dados cheios e vazios, e está na spec; a T001 repete a medição como teste de regressão e junta as capturas. Alternativas: B) deixar o levantamento para a T001 (a spec nasceria sem a lista de trabalho); C) só revisão do código.
- **Q3 - Verificação de rolagem**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o teste "no horizontal scrolling" de `mobile-experience.spec.ts` passa a repetir o percurso em 360, 768 e 1440 px, estendido a todas as telas da lista, sem teste por tela. Alternativas: B) novo arquivo de teste por largura; C) manter só 360.
- **Q4 - Ações só por deslizar**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o levantamento conferiu os deslizares existentes: a agenda do Calendário (057) já tem controle visível com mouse (`usePointerFine`) e não entra; só a lista de compras precisa do "⋯". Alternativas: B) criar controle também na agenda (duplicaria o que já existe).
- **Q5 - Último item atrás da barra**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a regra existente de folga no contêiner de conteúdo no celular basta (nenhuma tela escondeu conteúdo na medição a 360 px) e ganha asserção de regressão; só muda se a T001 achar caso, e então a correção fica no contêiner, não por página. Alternativas: B) margem por página; C) aumentar a folga já (sem problema medido).

- **Q6 - Critério de largura sem medida**: Decidido no modo autônomo (2026-12-24), revisar: opção A, medir o que dá (botão de rótulo curto sem esticar, contêiner principal com pelo menos 60% da largura útil, sem rolagem horizontal, sem palavra partida) e registrar o resto como conferência visual nas capturas da tabela. Alternativas: B) só conferência visual (sem guarda contra regressão); C) medir tudo (falsos positivos, como no levantamento).

## Riscos

- **K1 - Important**: o escopo depende do que o levantamento achar; a spec não sabe de todos os problemas. Mitigação: a tabela cresce na T001 e tudo achado entra nela, sem estender escopo para funcionalidade.
- **K2 - Minor**: tamanho do PR e dos prints; só as telas corrigidas entram, na largura do problema.
- **K3 - Minor**: testes existentes da lista de compras que usam o menu por nome devem continuar passando.
