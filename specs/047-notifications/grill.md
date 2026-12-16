# Grill: Feature 047 - Notifications

**Feature Branch**: `spec/047-notifications`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 047, Guardrails), `docs/ui-guidelines.md`, `Layouts.tsx`, `services/dashboard.ts` (031), `ShoppingListRepository`, `ShoppingSuggestionService`, `PantryEstimator`, `CalendarService`, `calendarDates.ts` e a migration V14.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. 025 a 030 e 045 estão concluídas; o sino desativado já existe no cabeçalho. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem credencial, serviço, biblioteca ou dado real. Os compromissos vêm da conexão Google Calendar da 028 já existente.

## Limites Já Documentados

- **D1 - Critical**: sem push, e-mail, WhatsApp, SMS, tempo real, filtro por tipo nem avisos de outras telas (Product Vision).
- **D2 - Critical**: avisos derivados dos dados existentes; "lido" é por pessoa; item que a própria pessoa adicionou não avisa a ela.
- **D3 - Important**: texto novo nos dois idiomas (044); celular a 360 px (021).

## Questões Resolvidas

- **Q1 - Onde guardar "lido"**: Decidido no modo autônomo (2026-12-16), revisar: opção A, no banco, por pessoa (tabela com chave do aviso), para valer em todos os aparelhos. Alternativas: B) `localStorage` (sem backend, mas "lido" no celular não vale no computador e some ao limpar o navegador).
- **Q2 - Por quanto tempo o aviso fica**: Decidido no modo autônomo (2026-12-16), revisar: opção A, enquanto a condição vale: compromisso, aniversário, feriado e conta até o dia passar; estoque baixo até repor ou ajustar; item da lista até sair da lista ou passar 7 dias desde que foi adicionado; sugestão até ser dispensada ou entrar na lista. Avisos lidos continuam na lista, esmaecidos, até a condição acabar. Alternativas: B) expirar todo aviso em N dias (some conta ainda por vencer); C) histórico permanente (lista cresce sem fim).
- **Q3 - Agrupar avisos repetidos**: Decidido no modo autônomo (2026-12-16), revisar: opção A, sem agrupar, um aviso por fato; a única fusão é por produto: se o produto tem aviso de estoque baixo, a sugestão (027) do mesmo produto não gera segundo aviso. Alternativas: B) agrupar por tipo ("3 itens novos na lista"), perde o destino exato e complica o "lido".
- **Q4 - Marcar como lido**: Decidido no modo autônomo (2026-12-16), revisar: opção A, tocar no aviso marca como lido e abre a tela; há também "Marcar todos como lidos" no topo da lista. Não existe "marcar como não lido". Alternativas: B) só botão por aviso (um toque a mais por aviso); C) abrir a lista marca tudo (a pessoa perde o que ainda não viu).
- **Q5 - Como o app obtém os avisos**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o frontend monta a lista com as leituras que já existem (compromissos, datas especiais, contas, lista, sugestões, despensa), como o Dashboard da 031, e o backend só ganha o estado "lido" e o autor do item da lista. Alternativas: B) endpoint único que agrega tudo (duplica regras de janela de 7 dias, estoque e sugestão já resolvidas e testadas).
- **Q6 - Quem adicionou o item e itens antigos**: Decidido no modo autônomo (2026-12-16), revisar: opção A, a lista guarda quem adicionou e quando (migration, colunas anuláveis); itens anteriores à migration ficam sem autor e não geram aviso. O aviso mostra o e-mail de quem adicionou (a conta não tem nome). Alternativas: B) preencher itens antigos com data de hoje e sem autor (avisos falsos no primeiro acesso).
- **Q7 - Ordem da lista**: Decidido no modo autônomo (2026-12-16), revisar: opção A, cada aviso tem um instante de referência: item da lista = quando foi adicionado; compromisso, data especial e conta = 7 dias antes do dia (ou hoje, se já passou do início da janela); estoque baixo e sugestão = hoje. Ordem decrescente, empate por tipo e título. Alternativas: B) ordenar pelo dia do evento (o mais próximo primeiro; contradiz "do mais novo para o mais antigo").
- **Q8 - Quando atualiza e falhas**: Decidido no modo autônomo (2026-12-16), revisar: opção A, atualiza ao abrir o app, ao voltar à aba e ao abrir a lista do sino. Bloco que falha (ou Google Calendar desconectado, ou sem família) só não contribui com avisos; não há mensagem de erro por bloco. Se tudo falha, a lista mostra o estado de erro com "Tentar de novo". Alternativas: B) mostrar erro por bloco (ruído para algo secundário).
- **Q9 - Contador**: Decidido no modo autônomo (2026-12-16), revisar: opção A, número de não lidos, "9+" acima de 9, oculto em zero. Alternativas: B) mostrar o número exato sempre (estoura o círculo a 360 px).
- **Q10 - Destinos**: Decidido no modo autônomo (2026-12-16), revisar: opção A, compromisso, aniversário, feriado e conta vão para `#calendar` (contas moram no Calendário, 030); item da lista e sugestão para `#shopping-list`; estoque baixo para `#pantry`. Alternativas: B) abrir o item específico (as telas não têm âncora por item).

## Riscos

- **K1 - Minor**: cada atualização dispara várias leituras; limitadas a foco/abertura, e a leitura do Google só se conectado.
- **K2 - Minor**: chaves de "lido" crescem; a limpeza apaga só chaves lidas há mais de 30 dias de tipos com janela (`event`, `special`, `bill`, `list`), já fora da janela de 7 dias. Chaves de estoque baixo e sugestão ficam, pois o aviso segue válido enquanto o estado durar (Q2).
- **K3 - Minor**: testes atuais que esperam o sino desativado precisam mudar.

## Itens para Solutions

- Migration, endpoints de "lido" e autor do item.
- Montagem, chaves e ordem dos avisos no frontend.
- Sino, contador e painel.

## Recommendation

**Ready for Solutions**

Q1 a Q10 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
