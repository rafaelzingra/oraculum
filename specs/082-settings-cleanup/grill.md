# Grill: 082 - Settings Cleanup

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 016 (mercados), 053 (estilo), 055 e 058 (bonequinhos/família), 067 e 069 (telas de Configurações), 072 (janela pequena) e 078 (confirmação de remover) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço ou mudança na AWS.

## Perguntas

### Q1 - Janela do membro e do formulário: componente?

- **A (recomendada):** reutilizar `CalendarDayDialog` (com `expanded` para formulários e `compact` para ações), sem componente novo.
- **B:** criar um componente de janela só para Configurações. Duplica foco, Esc e histórico.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q2 - "Adicionar membro" e "Adicionar mercado": janela ou formulário que aparece na página?

- **A (recomendada):** janela `expanded`, igual ao editar; teclado e foco tratados pelo componente.
- **B:** formulário que se abre acima da lista. Empurra a lista e repete o problema de rolagem.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q3 - Onde ficam "Remover principal" e o texto "X é o principal"?

- **A (recomendada):** o papel "Principal" na linha basta; "Remover principal" vai para a janela do membro principal. A regra não muda.
- **B:** manter o bloco "X é o principal" acima da lista. Volta a ocupar espaço antes dos membros.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q4 - Bonequinho na linha do membro?

- **A (recomendada):** `avatarFor(id, gender)` em torno de 2,75 rem, só o emoji com cor pastel, e o nome ao lado (o componente `Avatar` traz o nome embaixo e repetiria).
- **B:** usar `Avatar` inteiro. Nome duplicado.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q5 - Data da última compra do mercado

- **A (recomendada):** calcular no front a partir das compras que a aba já carrega ("Sem compras" quando não há). Sem API nova.
- **B:** novo campo no backend. Fora do espírito de "só front".
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q6 - Compras do mercado dentro da janela

- **A (recomendada):** lista paginada pelo `PagedList` já usado, mais recentes primeiro, com `MarketPurchase`.
- **B:** só as 5 últimas e um link ao Histórico. Perde acesso às antigas, contra a decisão do roadmap ("continuam acessíveis por mercado").
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q7 - Botão "Cancelar mercado"

- **A (recomendada):** o texto vira "Cancelar" (en "Cancel"); no formulário em janela, fechar também cancela.
- **B:** remover o botão e deixar só o X. Piora para quem usa teclado em celular.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** muitos testes existentes procuram botões inline (Editar, Remover) da lista. Mitigação: adaptar para abrir a janela antes; a T005 revisa por busca.
- **K2:** janela dentro de janela (editar dentro da janela do membro). Mitigação: editar troca o conteúdo da mesma janela, sem abrir outra.
- **K3:** o mesmo componente de aba Produtos é usado em outro lugar. Mitigação: conferir usos de `ProductActions`; se só Produtos o usa, remover.
