# Grill: 084 - Bills Below Upcoming

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 030 (calendário), 057 (lista de contas recolhida), 061 (mês grande) e 066 (contas) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço ou mudança na AWS.

## Perguntas

### Q1 - Como colocar as contas na coluna do "Vem aí"?

- **A (recomendada):** um contêiner de coluna (`calendar-side`) com "Vem aí" e contas dentro, em grade de uma coluna com o mesmo `gap`. No computador ele é a segunda coluna do layout. No celular é só mais um bloco, na mesma ordem.
- **B:** manter tudo solto na grade e posicionar a lista na linha 2 da coluna 2, com o mês ocupando as duas linhas. Quando o mês é mais alto, a altura extra se reparte entre as linhas e abre um vão entre "Vem aí" e contas, que a spec proíbe.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q2 - Altura e vão da coluna quando o mês é mais alto?

- **A (recomendada):** o contêiner usa `align-self: start` e os painéis ficam empilhados com o `gap` da grade; a coluna termina onde terminam as contas, sem esticar.
- **B:** esticar a coluna até a altura do mês. Cria vão ou painéis desproporcionais.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q3 - A coluna fica fixa ao rolar (sticky)?

- **A (recomendada):** não. Fora do pedido; abrir a lista alonga a coluna, e sticky poderia cortá-la em telas baixas.
- **B:** sticky. Mais complexo, risco de corte.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

### Q4 - O `BillReminderList` precisa mudar?

- **A (recomendada):** só o CSS: remove `grid-column: 1 / -1` de `.calendar-bills`. O componente não muda, pois é o `FamilyCalendar` que o posiciona.
- **B:** mexer no componente para receber a classe da coluna. Sem ganho.
- **Resposta:** Decidido no modo autônomo (2026-12-28), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** o "Vem aí" só renderiza com `!loading`; o contêiner deve existir sempre (as contas aparecem sem ele). Mitigação: o contêiner é incondicional.
- **K2:** o diálogo do dia (`position: fixed`, foco preso) ficava entre "Vem aí" e contas e passa a ser irmão do contêiner, depois dele. Mitigação: testes de diálogo, foco e retorno de foco seguem passando.
- **K3:** conteúdo largo estourar a coluna de 320 px. Mitigação: `min-width: 0` e `overflow-wrap: anywhere`; C4 testa.
