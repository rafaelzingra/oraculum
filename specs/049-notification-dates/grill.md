# Grill: Feature 049 - Notification Dates

**Feature Branch**: `spec/049-notification-dates`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 049, Guardrails), spec da 047, `services/notifications.ts`, `useNotifications.ts`, `NotificationBell.tsx` e `dayLabelFor` em `services/dashboard.ts`.

## Perguntas obrigatórias

- **Dependências reais**: só a 047, concluída. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem credencial, serviço, biblioteca ou dado real.

## Limites Já Documentados

- **D1 - Critical**: sem push, e-mail, tempo real, tipo novo de aviso nem escolha de tipos (Product Vision).
- **D2 - Critical**: avisos já lidos continuam lidos se a chave não mudar (Product Vision).
- **D3 - Important**: texto nos dois idiomas (044); 360 px (021).

## Questões Resolvidas

- **Q1 - Formato da data**: Decidido no modo autônomo (2026-12-16), revisar: opção A, rótulo relativo ao dia do fato: "hoje", "amanhã", "em N dias" (compromisso, aniversário, feriado, conta); "hoje", "ontem", "há N dias" (item da lista, como na 047); sem rótulo para estoque baixo e sugestão, que não têm data de fato. Alternativas: B) data absoluta ("18 dez"), exige leitura e não diz a urgência; C) dar a despensa e a sugestão "hoje" (mente sobre uma data).
- **Q2 - Ordem entre avisos com e sem data**: Decidido no modo autônomo (2026-12-16), revisar: opção A, ordenar pela distância em dias até hoje (futuro e passado igual); sem data vale hoje; empate por tipo (compromisso, aniversário/feriado, conta, lista, estoque baixo, sugestão), depois por dia (mais novo primeiro no item da lista) e título. Garante que hoje vem sempre antes de qualquer outro dia e que os próximos vêm do mais perto ao mais longe. Alternativas: B) datados primeiro e sem data no fim (estoque baixo some no fim mesmo sendo urgente); C) sem data primeiro (cobre avisos de hoje).
- **Q3 - Releitura periódica**: Decidido no modo autônomo (2026-12-16), revisar: opção A, `setInterval` de 5 minutos no hook do sino que só relê se a aba está visível; releitura silenciosa (sem estado "carregando", e falha mantém o que já aparece); o painel aberto não pisca. Alternativas: B) pausar o intervalo ao ocultar e retomar ao voltar (mais código; a releitura ao voltar à aba já existe); C) intervalo menor (mais leituras ao Google Calendar sem ganho).
- **Q4 - Onde mora o rótulo**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o rótulo de data fica no lugar atual de "ago" (depois do título) e sai do texto do título, para não repetir o dia. Alternativas: B) manter o dia no título e o rótulo só no item da lista (a mesma informação em dois formatos).

## Riscos

- **K1 - Minor**: Google Calendar passa a ser lido a cada 5 minutos por aba aberta; a leitura já é feita ao voltar à aba e o volume da família é pequeno.
- **K2 - Minor**: testes da 047 que esperam o texto com o dia no título ou "há 7 dias" precisam mudar.

## Itens para Solutions

- Campos do aviso, rótulos e textos novos, ordem, hook de releitura e testes.
