# Grill: Feature 039 - Long Lists

**Feature Branch**: `spec/039-long-lists`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 039, Guardrails), `ui-guidelines.md`, `ReceiptImport.tsx`, `ProductCatalog.tsx`, `PantryPage.tsx`, `PurchaseList.tsx`, `StorePage.tsx`, `FamilyPage.tsx`, `ShoppingList.tsx`, `PurchaseFormFields.tsx`, `App.tsx` (rótulo do responsável principal).

## Perguntas obrigatórias

- **Dependências reais**: 019, 020, 025, 026, 035 e 038 estão em `develop`. Implementável agora.
- **Insumos externos**: nenhum. Sem credencial, dado real ou serviço externo.

## Limites Já Documentados

- **D1 - Critical**: paginação só na tela, sem mudar APIs; sem rolagem infinita nem ordenação escolhida (Vision).
- **D2 - Critical**: na revisão do cupom, selecionar todos, aplicar em lote e confirmar valem para todos os itens do filtro atual, não só para a página (Vision).
- **D3 - Critical**: lista de compras sem paginação; marcados num grupo recolhido (Vision).
- **D4 - Critical**: nenhum ID técnico em tela, inclusive em seletores, títulos e `aria-label`; duplicatas se diferenciam por dado que a pessoa entende (Vision).
- **D5 - Important**: mesmo controle e mesmo tamanho de página em todas as telas (Vision).

## Questões Resolvidas

- **Q1 - Tamanho da página**: Decidido no modo autônomo (2026-12-14), revisar: opção B, 20 itens. Alternativas: A) 10 (um cupom de 200 itens vira 20 páginas); C) 50 (volta a rolar muito no celular).
- **Q2 - Controle**: Decidido no modo autônomo (2026-12-14), revisar: opção A, botões "Previous page" e "Next page" com o texto "Page X of Y" e o total ("N items"), no fim da lista; o controle some quando há uma página só, e o total só aparece com busca ou filtro ativo. Alternativas: B) números de página (não cabe a 360 px); C) também no topo (duplica foco e leitura).
- **Q3 - Quais listas**: Decidido no modo autônomo (2026-12-14), revisar: opção A, paginam revisão do cupom, catálogo, despensa, compras realizadas, itens de uma compra, mercados, compras por mercado no histórico, membros, receitas e lembretes de contas. Ficam sem paginação: lista de compras (Vision), sugestões da lista, listas fixas e curtas (Despensa em resumo, "Most recently used", rankings do Insights, eventos de um dia, usuários com acesso). Alternativas: B) só as quatro citadas no Vision (deixa lista longa de membros, receitas e mercados de fora, contra "demais listas longas"); C) paginar tudo (ruído em listas de 3 itens).
- **Q4 - Listas curtas**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o controle de páginas só aparece quando a lista tem mais de 20 itens; abaixo disso a tela fica como está. Alternativas: B) sempre mostrar "Page 1 of 1" (ruído).
- **Q5 - Busca**: Decidido no modo autônomo (2026-12-14), revisar: opção A, campo "Search products" no catálogo, "Search pantry" na despensa e "Search receipt items" na revisão do cupom; ignora maiúsculas e acentos, procura o texto dentro do nome; filtra na tela, sem requisição. Na revisão do cupom, procura na descrição do cupom e no nome do produto escolhido. Alternativas: B) só no começo do nome (some "toscana" em "Linguiça toscana"); C) busca também em compras (fora do pedido do Vision).
- **Q6 - Mudança de filtro**: Decidido no modo autônomo (2026-12-14), revisar: opção A, mudar busca ou filtro volta à página 1; criar, editar, excluir ou marcar item mantém a página, e se a página deixar de existir (excluiu o último item dela) vai para a última. Alternativas: B) sempre voltar à página 1 (perde o lugar numa revisão longa); C) sem ajuste de página (tela vazia após excluir).
- **Q7 - Revisão do cupom e lote**: Decidido no modo autônomo (2026-12-14), revisar: opção A, "Select all shown" passa a se chamar "Select all matching" e marca todos os produtos novos do filtro atual (busca e "Other"), em todas as páginas; "N selected" conta todos; aplicar em lote e confirmar usam todos os itens, nunca só a página. A confirmação valida todos os itens, e o item inválido que está em outra página abre essa página e foca o primeiro campo inválido. Alternativas: B) lote só na página (contraria o Vision); C) confirmar só itens visíveis (contraria o Vision).
- **Q8 - Erros de campos em outra página**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o resumo de erros existente (035) segue valendo e leva à página do primeiro item com erro; busca ou filtro ativo que esconde o item é limpo antes, como a 035 já faz com "Other". Alternativas: B) só mensagem "há itens inválidos em outras páginas" (a pessoa precisa caçar o item).
- **Q9 - Lista de compras**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o grupo se chama "Completed (N)" no título em inglês que o app já usa, no lugar de "Comprados (N)" do Vision, começa recolhido (`aria-expanded="false"`), abre com um toque e guarda o estado só enquanto a tela está aberta. "Needed" não muda. Alternativas: B) texto em português só aqui (mistura de idiomas na tela); C) lembrar aberto/fechado entre visitas (estado novo sem pedido).
- **Q10 - Diferenciar registros de mesmo nome**: Decidido no modo autônomo (2026-12-14), revisar: opção A, produto: "Nome — Categoria — unidade" (como os seletores já mostram, sem o ID); compra: "data — mercado — total"; mercado e membro com nome repetido: "Nome (2 de 3)" na ordem da lista, porque mercado e membro não têm outro dado que a pessoa entenda. Alternativas: B) pedir nomes únicos (muda regra de cada cadastro); C) sufixo aleatório (instável).
- **Q11 - ID da família e do membro**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o "Family ID" some da tela da Família e o rótulo do responsável principal usa o mesmo "Nome (2 de 3)" quando há nomes iguais. Nada é copiado para a tela em troca. Alternativas: B) manter "Family ID" para suporte (contraria a decisão do Rafael).
- **Q12 - Foco e anúncio ao trocar de página**: Decidido no modo autônomo (2026-12-14), revisar: opção A, depois de mudar de página o foco vai ao título da lista (`tabIndex={-1}`), a tela rola até ele e o texto "Page X of Y" fica em `role="status"`. Alternativas: B) manter o foco no botão (a pessoa fica no fim da lista nova); C) sem gestão (leitor de tela não percebe a troca).
- **Q13 - Guia de interface**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a task de entrega acrescenta duas regras curtas em `docs/ui-guidelines.md` (listas longas e sem ID técnico). Alternativas: B) só na spec (as próximas telas não herdam a regra).

## Riscos

- **K1 - Important**: testes Playwright de listas assumem todos os itens na tela (por exemplo, cupom de 200 itens e catálogo). Mitigação: ajustar o que o teste faz para navegar até a página, sem mudar o que verifica.
- **K2 - Important**: `ReceiptImport` tem estado por linha (`lines`) e os campos hoje existem todos no DOM; renderizar só a página não pode perder digitação nem seleção. Mitigação: o estado continua na lista inteira; a página só decide o que renderiza (Solutions).
- **K3 - Important**: testes e rótulos existentes usam o ID em `aria-label` (`Edit <nome> <id>`). Mitigação: trocar por rótulos sem ID (Q10) e ajustar os testes.
- **K4 - Minor**: a lista fica sem ordenação nova (Vision); a ordem atual de cada tela se mantém.

## Itens para Solutions

- Controle e hook de paginação; busca; revisão do cupom com lote global; rótulos sem ID; grupo recolhido da lista de compras.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q13 decididas no modo autônomo, para revisão do Rafael.
