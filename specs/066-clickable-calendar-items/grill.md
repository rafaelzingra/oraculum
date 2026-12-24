# Grill: Feature 066 - Clickable Calendar Items

**Feature Branch**: `spec/066-clickable-calendar-items`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 066, Guardrails), `specs/057`, `specs/060`, `specs/061`, `CalendarEventItem.tsx`, `CalendarDayItems.tsx`, `FamilyCalendar.tsx`, `AgendaItem.tsx`, `CalendarDayDialog.tsx`, `SpecialDatesService.java`, `CalendarDtos.java`, `V8__bill_reminder.sql`.

## Perguntas obrigatórias

- **Dependências reais**: 029, 030, 043, 057, 060, 061 e a 065 (`AgendaItem` com `href`, só no Dashboard) estão concluídas ou anteriores. Sem BLOQUEIO.
- **Insumos externos**: nenhum novo (sem conta, credencial ou dado real). O aceite com compromisso real do Google é do Rafael (SC-004) e não bloqueia.

## Limites Já Documentados

- **D1 - Critical**: a anotação é por família e data (do ano), no banco do app, nunca no Google; some com o membro do aniversário.
- **D2 - Critical**: sem renomear, mover, esconder ou apagar feriado e aniversário; sem anotação em conta.
- **D3 - Critical**: alvos de 44 px, dois temas e dois idiomas.
- **D4 - Important**: não mudar quem edita ou apaga compromissos nem a lista de contas.

## Questões Resolvidas

- **Q1 - Tamanho da anotação**: Decidido no modo autônomo (2026-12-24), revisar: opção A, 500 caracteres, com contador no campo. Alternativas: B) 200 (curto para "onde vai ser a ceia e o que levar"); C) 2000 (vira documento).
- **Q2 - Sinal de que existe**: Decidido no modo autônomo (2026-12-24), revisar: opção A, "📝" depois do nome, decorativo, com o texto da anotação no `aria-label` da linha. Alternativas: B) ponto colorido (some no tema escuro); C) mostrar o texto sempre embaixo (volta a pesar a lista).
- **Q3 - Quem escreve**: Decidido no modo autônomo (2026-12-24), revisar: opção A, qualquer membro da família, como os compromissos. Alternativas: B) só quem criou (exige autoria e regra nova).
- **Q4 - Editar a anotação**: Decidido no modo autônomo (2026-12-24), revisar: opção A, edição na própria linha (caixa de texto, "Salvar" e "Cancelar"), sem a janela crescer para tela cheia. Alternativas: B) formulário em tela cheia como o de compromisso (pesado para 500 caracteres).
- **Q5 - Toque no feriado e aniversário**: Decidido no modo autônomo (2026-12-24), revisar: opção A, tocar (ou Enter) alterna a anotação aberta embaixo do nome e mostra o lápis na ponta; em aparelho com mouse o lápis fica sempre visível, como na 061. Sem anotação, mostra "Sem anotação". Alternativas: B) abrir direto o editor (fere o "ler antes de escrever").
- **Q6 - Como "Vem aí" abre**: Decidido no modo autônomo (2026-12-24), revisar: opção A, um botão que abre a janela na própria página (estado do calendário, mês e item de foco), sem mudar a URL nem o histórico além da entrada da janela (057); isso devolve o foco à linha tocada. Alternativas: B) link `#calendar?day=...` (recarregaria o destino da 060 e perderia o foco de volta).
- **Q7 - Item à vista**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o item aberto é identificado por tipo e `ref` (compromisso e conta: id; feriado e aniversário: `ref` da data especial); abre a descrição ou a anotação e rola até ele, como o compromisso da 060. Alternativas: B) só abrir o dia (o pedido quer o item à vista).
- **Q8 - Conta tocada**: Decidido no modo autônomo (2026-12-24), revisar: opção A, mesma estrutura do compromisso: tocar mostra lápis e lixeira na linha, a edição abre o formulário de conta que já existe, e a confirmação fica na linha. Alternativas: B) só o lápis (a lista de contas tem as duas ações).
- **Q9 - Confirmação na linha em 360 px**: Decidido no modo autônomo (2026-12-24), revisar: opção A, "Apagar" e "Manter" no lugar de lápis e lixeira, na ponta, com textos curtos; se não couberem, vão para baixo do nome na mesma linha lógica (dentro do mesmo item). Alternativas: B) ícones de confirmar e cancelar (sem texto, ambíguo).
- **Q10 - Anotação de aniversário e mudança de data de nascimento**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a anotação é da data e do membro; se a data de nascimento mudar, a anotação do ano antigo fica no banco sem aparecer. Alternativas: B) mover a anotação (regra extra sem pedido).

- **Q11 - Foco quando a linha de "Vem aí" some ao trocar de mês**: Decidido no modo autônomo (2026-12-24), revisar: opção A, foco no título da seção "Vem aí"; se a linha ainda existir, nela. Alternativas: B) forçar a linha a continuar na lista (muda a regra do "Vem aí"); C) deixar o foco no corpo da página (perde o contexto).

## Riscos

- **K1 - Minor**: o `ref` do feriado é a chave de mensagem do backend; se uma chave for renomeada, as anotações dela somem da tela. Mitigação: teste que fixa as chaves.
- **K2 - Minor**: foco de volta à linha de "Vem aí" depende de a linha continuar montada; testado ao trocar de mês, com o título da seção como destino de reserva (Q11).
