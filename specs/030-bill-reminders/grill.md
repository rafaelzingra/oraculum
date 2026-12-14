# Grill: Feature 030 - Bill Reminders

**Feature Branch**: `spec/030-bill-reminders`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 030, Guardrails), spec 028 (Grill, Solutions e frontend `FamilyCalendar.tsx`), migrations V1 a V6, `docs/ui/mocks/calendar.png`.

## Perguntas obrigatórias

- **Dependências reais**: só a 028, concluída (calendário, tela `#calendar`, `GoogleCalendarClient`). A 029 não é necessária. Implementável agora.
- **Insumos externos**: nenhum. A feature não chama o Google, então não precisa de credencial, conta ou dado real. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Sem valor, pagamento ou histórico financeiro (Product Vision).
- **D2 - Critical**: Só nome e dia de vencimento, recorrentes, e aparecem no calendário.
- **D3 - Important**: Acesso filtrado pela família do JWT; custo zero e Lambda sem estado (ADR-002).

## Questões Resolvidas

- **Q1 - Onde o lembrete é guardado**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a conta é cadastro do app (uma linha por conta, com nome e dia), e as ocorrências são calculadas a cada mês exibido, sem gravar uma linha por mês. Alternativas: B) evento mensal recorrente no Google Calendar (a 028 só cria eventos simples; editar ou excluir exigiria sincronização bidirecional, fora de escopo da 028; mas daria notificação do Google); C) uma linha por ocorrência no banco (cresce sem fim e não é pedido).
- **Q2 - Dias 29, 30 e 31**: Decidido no modo autônomo (2026-12-14), revisar: opção A, em mês sem esse dia, o lembrete cai no último dia do mês. Alternativas: B) pular o mês (conta esquecida); C) proibir dias acima de 28 (a conta real vence dia 30 ou 31).
- **Q3 - Recorrência**: Decidido no modo autônomo (2026-12-14), revisar: opção A, só mensal, todo mês no mesmo dia. Alternativas: B) também semanal e anual (não pedido; o Product Vision fala em "dia de vencimento").
- **Q4 - O que se pode fazer**: Decidido no modo autônomo (2026-12-14), revisar: opção A, criar, listar, alterar (nome e dia) e excluir. Sem marcar como paga, pausar ou arquivar (seria pagamento e histórico). Alternativas: B) só criar e excluir (corrigir um dia errado vira excluir e recriar).
- **Q5 - Onde aparece e onde se gerencia**: Decidido no modo autônomo (2026-12-14), revisar: opção A, dentro da tela `#calendar` da 028: o dia da conta ganha marca na grade, o painel do dia lista a conta junto dos eventos, com rótulo "Bill", e um botão "+ Bill" abre o formulário; a lista das contas com "Edit" e "Delete" fica numa seção "Bills" da mesma tela. Como a grade só existe com o Google conectado (028), os lembretes só aparecem nesse estado. Alternativas: B) mostrar a grade e as contas também sem conexão (muda o estado "sem conexão" da 028, e a grade sem eventos reais confunde); C) tela própria de contas (o pedido é que apareçam no calendário).
- **Q6 - Notificação**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o app só mostra no calendário; não envia e-mail, push nem cria alerta no Google (não pedido e exigiria o item B da Q1). Alternativas: B) criar lembrete também no Google (sincronização bidirecional).
- **Q7 - Duplicidade e limite**: Decidido no modo autônomo (2026-12-14), revisar: opção A, nomes repetidos são permitidos (duas contas "Energia" em imóveis diferentes) e cada família tem no máximo 100 lembretes. Alternativas: B) nome único (impede o caso acima); C) sem limite.

## Riscos

- **K1 - Important**: Sem Google conectado a família não vê as contas (Q5). Declarado; a alternativa B da Q5 fica para quem quiser mudar a 028.
- **K2 - Minor**: Em produção, o dia do mês usa o fuso `America/Sao_Paulo` da 028; a data de hoje é a do navegador, como na grade existente.
- **K3 - Minor**: Sem notificação, a conta só é vista quando alguém abre o calendário (Q6).

## Itens para Solutions

- Tabela, contrato dos endpoints e erros.
- Cálculo das ocorrências do mês, incluindo o último dia.
- Integração visual com a grade e o painel do dia, a 360 px.

## Recommendation

**Ready for Solutions**

Q1 a Q7 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
