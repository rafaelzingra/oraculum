# Grill: Feature 026 - Estimated Pantry

**Feature Branch**: `feat/026-estimated-pantry`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 026, Guardrails), spec 015 e seu código (`pantry/`, `PantryPage.tsx`), `schema.sql` (`purchase`, `purchase_item`, `pantry_entry`; hoje migrations Flyway, Feature 022), `ProductRepository`/`ProductService` (uso da despensa), 020 e `docs/ui/mocks/pantry.png`.

## Perguntas obrigatórias

- **Dependências reais**: 014 e 020 estão em `develop` (compras com data e itens, edição e exclusão). A 015 também, e é a substituída. Implementável agora.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: sem controle exato, consumo item a item, validade, lote ou localização (Product Vision).
- **D2 - Critical**: substitui a 015 e aposenta sua tela; a despensa é estimativa e pode errar.
- **D3 - Important**: não há mock com estados além dos três status; "Adicionar produto" e "Essenciais" do mock não estão no resultado esperado.

## Questões Resolvidas

- **Q1 - Como estimar a frequência**: Decidido no modo autônomo (2026-12-13), revisar: opção A, mediana dos intervalos em dias entre datas de compra distintas (últimos 5 intervalos), com 30 dias quando há uma só data. Alternativas: B) média dos intervalos (sensível a uma compra atípica); C) usar quantidade comprada e consumo médio (precisa de consumo, fora de escopo).
- **Q2 - Limiares dos status**: Decidido no modo autônomo (2026-12-13), revisar: opção A, razão dias decorridos / intervalo: abaixo de 0,75 em estoque, até 1,25 acabando, depois sem estoque. Alternativas: B) "acabando" só após 1,0 (avisa tarde); C) limiares configuráveis por família (complexidade sem ganho agora).
- **Q3 - Semântica do ajuste manual**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o ajuste vale até uma compra do produto com data igual ou posterior à do ajuste; "ainda tenho" também reinicia a contagem na data do ajuste. Desempate de mesmo dia (as datas não têm hora): a compra no mesmo dia invalida o ajuste, porque o cenário comum é tocar "Ran out" de manhã e comprar no mesmo dia. Alternativas: A2) só compra com data maior invalida (o ajuste "Ran out" sobreviveria a uma compra feita no mesmo dia, mostrando "sem estoque" para o que acabou de ser comprado; só ganha no caso raro de tocar "Ran out" depois de comprar no mesmo dia); B) o ajuste vale para sempre até outro ajuste (esquece a compra nova); C) o ajuste expira em prazo fixo (regra arbitrária a mais).
- **Q4 - Interface do mock**: Decidido no modo autônomo (2026-12-13), revisar: opção A, manter cartões, contadores (produtos, acabando, sem estoque) e filtros por status; sem "Adicionar produto" nem "Essenciais". Alternativas: B) implementar "Essenciais" marcado pelo usuário (conceito novo, fora do guardrail); C) manter botão de entrada manual (contradiz "aposenta a 015").
- **Q5 - O que fazer com os dados e a API da 015**: Decidido no modo autônomo (2026-12-13), revisar: opção A, remover endpoints, tela, testes e a tabela `pantry_entry` (via `DROP TABLE IF EXISTS`), e remover os bloqueios do catálogo ligados a ela (exclusão de produto com entradas e troca de unidade); entradas manuais não viram compras. Alternativas: B) manter a tabela sem uso (a chave estrangeira para `product` continuaria bloqueando a exclusão de produtos); C) migrar entradas como compras fictícias (inventa dados de compra).
- **Q6 - Onde calcular**: Decidido no modo autônomo (2026-12-13), revisar: opção A, no backend, em uma consulta agregada por família (datas distintas por produto), com a regra em Java puro e `Clock` injetável. Alternativas: B) no navegador a partir de `GET /purchases` (baixa o histórico inteiro, e a 027 precisaria repetir a regra).
- **Q7 - Quantidade e unidade**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só a data da compra importa; a quantidade em estoque não é estimada. Alternativas: B) somar quantidades por unidade (vira estoque exato, fora de escopo).
