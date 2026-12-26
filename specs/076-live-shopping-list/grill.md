# Grill: 076 - Live Shopping List

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 025 (ciclo e finalizar), 058 (tela da lista), 064 (sugestões) e 075 (caixa de busca) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço novo ou mudança na AWS.

## Perguntas

### Q1 - Backend: endpoint novo ou o `GET /families/me/shopping-list` de hoje?

- **A (recomendada):** reusar o GET atual. A lista é pequena, a ordem do servidor é a do id (UUID, aleatória, mas estável) e não há mudança de contrato nem de banco.
- **B:** endpoint com `If-None-Match` ou "mudou desde". Menos tráfego, mas mais código e risco para um ganho que o teto de custo não pede.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q2 - O que conta como "em uso" para os 10 minutos?

- **A (recomendada):** qualquer `pointerdown`, `keydown`, `touchstart` ou `scroll` na página. Simples e cobre quem só rola a lista no mercado.
- **B:** só toque ou clique (rolar sozinho não conta). Para antes e surpreende quem só está olhando.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q3 - Como a resposta atrasada não desfaz a marcação?

- **A (recomendada):** contador de mutações. A consulta guarda o valor ao sair; se mudou ao chegar (mutação iniciada ou concluída no meio) ou há mutação em andamento, a resposta é descartada. O próximo ciclo converge.
- **B:** mesclar item a item por data de alteração. Exige campo novo no backend; fora do escopo.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q4 - Como evitar piscar e mover itens?

- **A (recomendada):** comparar a resposta com o estado atual e só gravar se diferir, reaproveitando os objetos dos itens iguais. Sem estado de carregando.
- **B:** substituir sempre o estado. Re-renderiza tudo a cada 10 s.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q5 - Sessão vencida durante a consulta periódica

- **A (recomendada):** mostrar o mesmo pedido de entrar de hoje (`app.state_unknown_sign_in`) e parar as consultas.
- **B:** ignorar como as outras falhas. A lista pararia de atualizar sem dizer por quê.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q6 - Onde fica a lógica de consulta?

- **A (recomendada):** hook `useLiveList` em `frontend/src/components/`, no padrão de `useNotifications`, com `ShoppingList` passando a função de leitura, o contador de mutações e o `onChange`. Testável com tempo simulado.
- **B:** tudo dentro de `ShoppingList.tsx` (já grande).
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q7 - Primeira carga falhou (não-auth): a consulta periódica roda?

- **A (recomendada):** roda; a primeira resposta aceita limpa o erro e mostra a lista. A tela se recupera sozinha.
- **B:** não roda; a pessoa precisa recarregar. Mais simples, mas deixa a tela quebrada.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

### Q8 - Ordem dos itens após a atualização

- **A (recomendada):** itens que ficam mantêm a posição atual, novos entram no fim, removidos saem (o servidor ordena por UUID, ordem aleatória).
- **B:** seguir a ordem do servidor. Reordena itens a cada mudança.
- **Resposta:** Decidido no modo autônomo (2026-12-25), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** o `useEffect` inicial de `ShoppingList` usa uma promessa guardada em `ref` (StrictMode). A consulta periódica só começa depois da primeira carga (com sucesso ou falha não-auth), para não duplicar a chamada.
- **K2:** custo e banco: 6 chamadas por minuto por lista aberta, só com a tela visível e ativa. A pausa de 10 min limita o pior caso (lista esquecida) a 60 chamadas.
- **K3:** "a última mudança vale" pode apagar uma marcação do outro sem aviso. É a decisão do roadmap; sem versionamento nesta feature.
