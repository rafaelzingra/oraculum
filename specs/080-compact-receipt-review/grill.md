# Grill: Feature 080 - Compact Receipt Review

**Feature Branch**: `spec/080-compact-receipt-review`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 080), `specs/035-*`, `specs/058-*`, `ReceiptImport.tsx` (bloco `reviewing`, `receipt-line`, `receipt-bulk`), `i18n/pt/receipt.ts`, `ProductSearchBox` (`extraAction`) e os specs `receipt-*.spec.ts`, `long-lists.spec.ts`, `product-search-*.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 017, 034, 035, 036, 037 e 058 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google; o cupom e o payload de confirmação não mudam.

## Questões Resolvidas

- **Q1 - Quantos itens abertos**: Decidido no modo autônomo (2026-12-27), revisar: opção A, só um item aberto por vez (abrir outro fecha o atual). Alternativas: B) vários abertos (a lista volta a crescer como hoje).
- **Q2 - O que é pendência e quando a ordem muda**: Decidido no modo autônomo (2026-12-27), revisar: opção A, pendência é item sem produto escolhido, quantidade ou preço faltando/inválido, nome de produto novo inválido ou repetido, unidade do cupom diferente da do produto sem equivalência, ou produto novo com categoria "Outros". A ordem (pendentes primeiro, depois os prontos, cada grupo na ordem do cupom) só é recalculada ao fechar um item, ao aplicar lote, ao remover item ou ao confirmar com erro; nunca enquanto o item está aberto, para a linha não fugir do dedo (aplicar produto parecido acontece no painel aberto, então só recalcula ao fechar). Regra de bloqueio em duas partes: unidade sem equivalência e categoria "Outros" são só destaque e ordem e não bloqueiam "Confirmar compra" (a meta de 200 itens da 035 continua); sem produto, quantidade/preço inválido e nome de produto novo inválido ou repetido bloqueiam como hoje, viram motivo (`receipt.reason_name` para o nome) e abrem o item pelo `jump`. `reason_name` e `reason_category` valem só na linha dona do grupo (`ownsAuto`, como a confirmação); as demais linhas do grupo contam como prontas no resumo; `localProducts` (criados pelo formulário, com categoria escolhida) não entram em `reason_category`. Alternativas: B) reordenar a cada tecla (a linha pula); C) ordem fixa do abrir da tela (pendência resolvida continua no topo).
- **Q3 - Resumo**: Decidido no modo autônomo (2026-12-27), revisar: opção A, uma frase ("14 itens · 12 prontos · 2 produtos novos · R$ 187,40"); o total soma quantidade × preço dos itens com os dois valores válidos. A frase "N produtos novos serão criados" do rodapé sai, pois o resumo a substitui. O resumo conta sempre o cupom inteiro, não a lista filtrada ou paginada. Alternativas: B) manter as duas (repete informação).
- **Q4 - Lote**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o bloco inteiro (só em Outros, selecionar, categoria, unidade, aplicar) fica atrás de um botão "Mudar em lote" com `aria-expanded`; a busca continua fora. Consequência: a seleção item a item e o filtro "só em Outros" ficam só com o bloco aberto (não há seleção individual pelo painel do item); o botão fechado mostra o estado ("Mudar em lote · 3 selecionados · filtrando"). Alternativas: B) recolher só categoria e unidade (o bloco ainda ocupa quase uma tela).
- **Q5 - "Criar novo produto" duas vezes**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o checkbox "Criar novo produto" (cria a partir do cupom, 035) mantém o texto; o botão dentro da busca (abre o formulário com outros dados) passa a "Criar com outros dados". Os dois fluxos continuam. Alternativas: B) remover um dos fluxos (muda o que a pessoa consegue fazer, fora do pedido).
- **Q6 - Rótulos e nome acessível**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o rótulo visível é curto ("Produto", "Quantidade", "Preço unitário"); o nome acessível continua "Item do cupom {n}: quantidade" por `aria-label`, que contém o texto visível, e a linha leva "Item {n}" no nome acessível. Os testes que usam esses nomes continuam valendo. Alternativas: B) só o rótulo curto num grupo `role="group"` (obriga reescrever muitos testes).
- **Q7 - Nome da linha**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o nome em destaque é o produto escolhido ou o nome do produto novo; sem produto, a descrição do cupom em destaque e o motivo "Escolha um produto". A descrição do cupom aparece embaixo em letra menor quando difere. Alternativas: B) sempre a descrição em cima (não mostra o que será gravado).

## Riscos

- **K1 - Minor**: 13 specs (`receipt-*`, `long-lists`, `product-*`, `purchase-management-integration`) acham campos de item já abertos; passam a abrir o item antes. Ajustar sem enfraquecer.
- **K2 - Minor**: o salto de foco após erro de confirmação (`jump`) precisa abrir o item antes de focar.
- **K3 - Minor**: cupom de 200 itens: linhas só renderizam o formulário do item aberto, o que também alivia a página.
