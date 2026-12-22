# Grill: Feature 058 - Fewer Boxes

**Feature Branch**: `spec/058-fewer-boxes`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 058, Guardrails), `docs/ui-guidelines.md`, `ShoppingList.tsx`, `DashboardPage.tsx`, `services/dashboard.ts`, `services/agenda.ts`, `Visual.tsx`, `App.css`, `CalendarEventItem.tsx` (deslizar da 057), `CalendarController` (janela máxima de 42 dias).

## Perguntas obrigatórias

- **Dependências reais**: 021, 025, 027, 028, 029, 030, 031, 039 e 053 estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: linha sem categoria, unidade, emoji, grupo nem selo; alvo de 44 px; papéis e contraste dos avisos (Product Vision).
- **D2 - Important**: as regras de avisos, lista e grade já estão em "Padrões no celular" de `docs/ui-guidelines.md`; a feature não precisa editá-lo.

## Questões Resolvidas

- **Q1 - Tooltip no desktop**: Decidido no modo autônomo (2026-12-21), revisar: opção A, sem tooltip ("talvez nem isso"). Alternativas: B) tooltip não clicável com categoria e unidade só com mouse.
- **Q2 - Sinal do item fixo**: Decidido no modo autônomo (2026-12-21), revisar: opção A, sem sinal na linha; o menu diz "Remover marca de fixo". Alternativas: B) pontinho ou alfinete discreto junto ao nome (volta a ser informação por item).
- **Q3 - Posição do check**: Decidido no modo autônomo (2026-12-21), revisar: opção A, à direita (sugestão do Product Vision, alcance do polegar). Alternativas: B) à esquerda, como na janela do dia da 057.
- **Q4 - Tocar no nome no celular**: Decidido no modo autônomo (2026-12-21), revisar: opção A, não marca; abre o mesmo menu do deslizar, porque leitor de tela e teclado não deslizam e a 057 já faz assim. Alternativas: B) marcar o item (menu só pelo deslizar, sem caminho acessível); C) não fazer nada (mesmo problema).
- **Q5 - Marcador dos avisos**: Decidido no modo autônomo (2026-12-21), revisar: opção A, bolinha igual para todos, só a cor muda (o texto já diz o tipo). Alternativas: B) tracinho; C) marcador diferente por tipo (estrela no sucesso).
- **Q6 - Até quando vai "Mais adiante" e o cartão de eventos**: Decidido no modo autônomo (2026-12-21), revisar: opção A, até hoje+30 (cabe na janela de 42 dias da API); o cartão segue com "Próximos 7 dias", porque mudar o que ele mostra está fora de escopo. Alternativas: B) até hoje+14; C) cartão acompanhar o chip (fora de escopo).
- **Q7 - Produtos com o mesmo nome**: o catálogo permite homônimos, e `ui-guidelines` pede que se diferenciem. Decidido no modo autônomo (2026-12-21), aprovado pelo Rafael (2026-12-22): opção A, seguir o Product Vision e mostrar só o nome na linha e nas opções ("na lista de compra só vai ter leite independente de quantidade"). Alternativas: B) mostrar a unidade só quando há homônimo (contraria "a linha não mostra unidade").
- **Q8 - Listas longas no Dashboard**: Decidido no modo autônomo (2026-12-21), revisar: opção A, mostrar todo o período com `Pagination` acima de 20. Alternativas: B) manter o corte de 5 de hoje (esconde itens do período sem avisar).

## Riscos

- **K1 - Important**: testes existentes dependem dos botões "Mais" e "Marcar como concluído", do título "Hoje na família" e de amanhã nessa seção; são ajustados na feature.
- **K2 - Minor**: `.message` é global; a mudança alcança todas as telas, inclusive login e convite. É o pedido; o teste de contraste cobre os dois temas.
- **K3 - Minor**: `todayKey` usa America/Sao_Paulo; "Hoje" passa a usar a data do aparelho, e o cartão de resumo não muda.
