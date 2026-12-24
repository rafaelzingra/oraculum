# Grill: Feature 063 - Remove Price Trends

**Feature Branch**: `spec/063-remove-price-trends`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 063, Guardrails), `InsightsPage.tsx`, `services/insights.ts`, `i18n/{pt,en}/insights.ts`, `App.css` (`.insight-sections`), `tests/insights.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 032 (Análises), 036 e 037 (nomes genéricos) estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem AWS, Google ou dado real.

## Limites Já Documentados

- **D1 - Critical**: só frontend; sem banco, API ou migration (Product Vision).
- **D2 - Critical**: o preço pago continua guardado em cada compra; as outras análises não mudam.
- **D3 - Important**: nada de análise nova nem de preço por litro, quilo, marca ou tamanho.

## Questões Resolvidas

- **Q1 - Layout depois da remoção**: Decidido no modo autônomo (2026-12-23), revisar: opção A, "Comprado acima do usual" ocupa a linha inteira (uma coluna) no computador. Alternativas: B) mantê-lo em meia largura com a outra metade vazia (contraria "sem coluna vazia"); C) subir o painel para ao lado de outro (muda a ordem das análises que ficam).
- **Q2 - Aviso de que a tendência saiu**: Decidido no modo autônomo (2026-12-23), revisar: opção A, nenhum aviso; o painel simplesmente some. Alternativas: B) nota temporária explicando (ruído para quem nunca viu o painel).
- **Q3 - Textos e chaves**: Decidido no modo autônomo (2026-12-23), revisar: opção A, remover as seis chaves `insights.trend*`/`insights.no_trends` de pt e en, para a paridade e o `no-literal-text` não acusarem sobra. Alternativas: B) deixar as chaves (lixo morto).

## Riscos

- **K1 - Minor**: `formatCents` e `byLabel` podem ficar sem uso em `InsightsPage` ou `insights.ts` ao tirar a tendência; conferir antes de apagar, e só remover o que ficar sem referência.
