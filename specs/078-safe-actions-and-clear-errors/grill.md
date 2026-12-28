# Grill: 078 - Safe Actions and Clear Errors

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 004, 014, 019, 044, 058 e 077 estão entregues e anteriores no roadmap (`FamilyPage`, `PurchaseFormFields`, o padrão de confirmação de `StorePage`, `Message` e a 077 já no código). Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço novo, backend ou AWS.

## Perguntas

### Q1 - Como confirmar a remoção do membro?

- **A (recomendada):** confirmação em linha, na própria linha do membro, igual a excluir mercado (pergunta com o nome, "Remover" e "Manter"). É o que o roadmap pede.
- **B:** diálogo modal. Padrão novo no app.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q2 - Como entregar o "Tentar de novo" em tantas telas?

- **A (recomendada):** um componente único `LoadError` (mensagem mais botão) em `Visual.tsx`, usado por todas as telas, com a função de carga de cada uma. Evita 8 variações.
- **B:** copiar o botão em cada tela, como Painel e Calendário fizeram. Mais divergência.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q3 - Quando a compra manual mostra os erros por campo?

- **A (recomendada):** só depois da primeira tentativa de enviar; depois disso, cada campo limpa o erro quando é corrigido. Não grita antes de a pessoa terminar.
- **B:** a cada digitação. Barulhento em 360 px.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q4 - A validação por campo vale também na edição de compra?

- **A (recomendada):** sim, pois o formulário é o mesmo (`PurchaseFormFields`); manter uma frase única só na edição criaria dois padrões.
- **B:** só no registro. Menos mudança, mas a frase vaga continua na edição.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q5 - O botão "Ler cupom" cobrindo a mensagem: como tratar agora?

A 079 tira o botão flutuante da compra manual; a 078 vem antes.

- **A (recomendada):** `focus()` no primeiro campo inválido, com `scroll-margin-bottom` nos campos marcados igual ao espaço que o botão ocupa (o mesmo valor do `padding-bottom` que `App.css` já dá ao conteúdo com `.receipt-fab`). Um mecanismo só, sem `scrollIntoView`. Resolve agora sem depender da 079.
- **B:** esconder o botão quando há erro. Esconde uma ação sem aviso.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q6 - Qual texto para "não dá para saber se foi gravada"?

- **A (recomendada):** "Não sabemos se foi salvo. Confira antes de repetir." (e, com sessão vencida, "Entre de novo e confira antes de repetir."). Curto e diz a ação.
- **B:** texto específico por ação (compra, mercado, produto). Mais exato, mas dobra as chaves.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** testes existentes procuram os textos antigos; o dev troca por chaves ou textos novos e confere que nenhuma asserção ficou presa ao texto removido.
- **K2:** `LoadError` em telas com sessão vencida: o botão não deve esconder a mensagem de "Entre de novo" (US2.4 da spec: sem botão, só a mensagem de sessão vencida).
