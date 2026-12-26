# Grill: 077 - Offline Shopping List

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 051 (shell e sessão), 075 (caixa de busca que adiciona) e 076 (atualização da lista e `mergeItems`) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço novo ou mudança na AWS (o `sw.js` sai no mesmo `s3 sync` e a invalidação `/*` do deploy já o cobre).

## Perguntas

### Q1 - Como saber se uma marcação feita sem sinal ficou velha (outro finalizou)?

Um item fixo sobrevive ao "finalizar" com o mesmo id, voltando a "Falta comprar". Só o id não basta para descartar a marcação antiga, e o relógio do celular não é confiável.

- **A (recomendada):** o servidor expõe a "geração" da lista (a data de `shopping_list_cycle.finished_at` que já existe) no cabeçalho `X-Shopping-Cycle` do `GET`; cada mudança da fila leva o valor visto quando foi feita, e o `PATCH` responde 409 se mudou. Backend pequeno, sem migration.
- **B:** só no cliente: ler a lista antes de enviar e descartar se o item sumiu. Não pega o fixo (volta a "necessary" e ninguém sabe se foi finalização).
- **C:** enviar a hora da mudança e comparar com `finished_at`. Sofre com o relógio do celular.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B, C.

### Q2 - Onde guardar a lista e a fila?

- **A (recomendada):** `localStorage`, uma chave versionada (`oraculum.offline.v1`) com JSON pequeno. Síncrono, simples, cabe com folga (lista e nomes de produtos).
- **B:** IndexedDB. Mais robusto para volumes grandes, mas assíncrono e mais código para um dado pequeno.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

### Q3 - Como o app abre sem sinal?

- **A (recomendada):** service worker escrito à mão (`public/sw.js`), sem dependência nova. Navegação: rede primeiro com limite de 4 s, e a cópia guardada de `index.html` e de `/assets/*` se falhar. Chamadas à API (`/auth`, `/families`, ...) nunca passam pelo cache. Só registrado na build de produção.
- **B:** `vite-plugin-pwa` (Workbox). Menos código nosso, mas dependência nova e mais superfície de auditoria.
- **C:** cache-first. Abre rápido, mas quebra "com sinal abre sempre a última versão".
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B, C.

### Q4 - Como o app decide abrir em modo sem sinal?

- **A (recomendada):** na abertura, `/auth/me` com limite de 4 s; se falhar por rede ou demora e há lista guardada, entra em modo sem sinal (usuário e família do que foi guardado) e cai na lista. Em modo sem sinal repete `/auth/me` quando o sinal volta (evento `online`, volta à aba e a cada 10 s com a aba visível); 200 sai do modo, 401 ou 403 mostra o login.
- **B:** abrir a lista guardada sem checar nada e checar a sessão depois. Mais rápido, mas mostra dados de conta sem verificar nunca.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

### Q5 - Os toques valem na hora também com sinal?

- **A (recomendada):** sim, um caminho só: aplicar na tela, gravar na fila e enviar em segundo plano. Cumpre "sem esperar o servidor" e evita dois comportamentos. Falha com 4xx desfaz sozinha na próxima leitura.
- **B:** só otimista offline; com sinal segue como hoje. Dois caminhos para manter e a lentidão com sinal fraco continua.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

### Q6 - Mudança que o servidor recusa (4xx) avisa a pessoa?

- **A (recomendada):** não; é descartada em silêncio e a lista converge pela leitura seguinte. O roadmap já define descartar sem aviso o caso do item removido.
- **B:** avisar "N mudanças não puderam ser enviadas". Mais honesto, mas texto e estado novos que a visão não pediu.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

### Q7 - Quando o aviso aparece?

- **A (recomendada):** sem sinal (R2), ou com sinal enquanto a fila não esvazia depois de uma falha. Com sinal e envio normal, nada pisca na tela.
- **B:** sempre que a fila não está vazia. Pisca a cada toque com sinal bom.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

### Q8 - Aviso antes de sair com fila: como?

- **A (recomendada):** confirmação em linha no menu da conta (mesmo padrão da confirmação de finalizar), com "Sair mesmo assim" e "Cancelar".
- **B:** `window.confirm`. Fora do visual do app e difícil de testar.
- **Resposta:** Decidido no modo autônomo (2026-12-26), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** o service worker é difícil de desfazer se errar. Mitigação: só toca `GET` do mesmo domínio fora das rotas da API; `index.html` sempre rede primeiro; caches com nome versionado e limpeza no `activate`; `sw.js` sem cache longo (a invalidação do deploy cobre).
- **K2:** a 076 consulta a lista a cada 10 s; sem cuidado ela desfaria o que está na fila. R8 e o descarte por contador de mutações cobrem.
- **K3:** sair da conta precisa de sinal (já é assim); offline o app não consegue apagar a sessão e o aviso de falha de hoje aparece, sem apagar nada local. Decidido no modo autônomo (2026-12-26), revisar: manter assim (sessão ativa e consistente com os dados guardados). Alternativa: apagar o local mesmo sem resposta do servidor, avisando que a sessão no servidor segue ativa.
- **K4:** o cache de assets não guarda dados da API nem de conta; limpar na saída é só por higiene (C7).
