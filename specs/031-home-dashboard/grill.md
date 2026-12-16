# Grill: Feature 031 - Home Dashboard

**Feature Branch**: `spec/031-home-dashboard`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 031, Guardrails), specs 020, 025, 026 e 028, `App.tsx`, `Layouts.tsx`, `services/insights.ts`, `services/calendar.ts`, controllers de compras, lista e despensa, e o mock `dashboard.png`.

## Perguntas obrigatórias

- **Dependências reais**: 020 (compras com total), 025 (lista), 026 (despensa) e 028 (Calendar) estão concluídas e em `develop`. Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum. Não há credencial, dado real nem decisão do Rafael pendente. A 028 já tem a validação real do Google como aceite próprio (T010); o dashboard é testado com respostas simuladas. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Só dados derivados das features existentes; sem widgets novos, sem personalização (Product Vision).
- **D2 - Important**: Tudo filtrado pela família do JWT, pelas APIs já existentes.
- **D3 - Important**: Custo zero e Lambda sem estado (ADR-002): nada novo no backend.

## Questões Resolvidas

- **Q1 - Tela inicial**: Decidido no modo autônomo (2026-12-14), revisar: opção A, quem tem família abre em `#dashboard` (hash vazio ou desconhecido, e depois do login); quem não tem família continua em "Family". Alternativas: B) manter "Family" como inicial e o dashboard só no menu (o Product Vision chama de "tela inicial"); C) rota `/` separada (o app não tem roteador).
- **Q2 - "Próximos compromissos"**: Decidido no modo autônomo (2026-12-14), revisar: opção A, de hoje até 7 dias à frente (o mock diz "Esta semana"), uma única chamada `events` (`from` hoje, `to` hoje + 7); o bloco "Next events" mostra até 5. Alternativas: B) só a semana de calendário (domingo a sábado, esvazia no sábado); C) 30 dias (a lista fica longa).
- **Q3 - "Itens na lista"**: Decidido no modo autônomo (2026-12-14), revisar: opção A, conta os itens com status `necessary` (faltam comprar). Alternativas: B) todos os itens, inclusive os já marcados `completed` (inflaria o número durante a compra).
- **Q4 - "Produtos acabando"**: Decidido no modo autônomo (2026-12-14), revisar: opção A, soma `running_low` e `out_of_stock` ("precisam de reposição", como no mock), com detalhe "N out of stock" quando houver. Alternativas: B) só `running_low` (esconde o que já acabou).
- **Q5 - "Gasto do mês"**: Decidido no modo autônomo (2026-12-14), revisar: opção A, reutiliza `buildInsights` do Insights sobre a lista de compras (mês atual, variação contra o anterior), para os valores coincidirem. Alternativas: B) endpoint novo de total mensal (backend novo para um número que o frontend já calcula; a 032 decidiu derivar sem agregação).
- **Q6 - "Sugestões para hoje" do mock**: Decidido no modo autônomo (2026-12-14), revisar: opção A, não entra. O resultado esperado do Product Vision lista só os quatro números e os compromissos, e as sugestões de compra já vivem na lista (027); seria widget duplicado. Alternativas: B) repetir as sugestões da 027 no dashboard.
- **Q7 - Falha parcial**: Decidido no modo autônomo (2026-12-14), revisar: opção A, quatro leituras em paralelo, cada cartão com seu carregando, erro e "Try again". Calendário sem conexão (404) ou a reconectar (409) vira estado do cartão com link, não erro. Alternativas: B) uma tela de erro única (uma fonte fora derrubaria tudo).
- **Q8 - Navegação**: Decidido no modo autônomo (2026-12-14), revisar: opção A, cada cartão é um link para a tela de origem; "View calendar" no bloco de eventos. Sem ações de escrita no dashboard. Alternativas: B) cartões estáticos.

## Riscos

- **K1 - Important**: Testes existentes que esperam "Family" como tela após login vão mudar de expectativa (Q1). Tratado na T001 e na T003 do tasks.
- **K2 - Minor**: Carregar todas as compras para somar o mês cresce com o histórico. Aceito: é o que o Insights já faz; se pesar, é feature própria.
- **K3 - Minor**: O mês é o do navegador, como no Insights; perto da meia-noite do dia 1 pode diferir do servidor. Aceito, igual ao Insights.

## Itens para Solutions

- Fonte de cada número e tratamento de erro.
- Hash `#dashboard`, tela inicial e menu.
- Layout a 360 px a partir do mock.

## Recommendation

**Ready for Solutions**

Q1 a Q8 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
