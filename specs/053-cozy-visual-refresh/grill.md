# Grill: Feature 053 - Cozy Visual Refresh

**Feature Branch**: `spec/053-cozy-visual-refresh`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 053, Guardrails), `docs/ui-guidelines.md` (Estilo visual), mocks `aconchegante-celular.png` e `aconchegante-desktop.png`, `index.css`, `styles/tokens.css`, `App.css`, `layout/Layouts.tsx`, `DashboardPage`, `services/dashboard.ts`, `ShoppingList`, `FamilyCalendar`, `types/member.ts`, `types/calendar.ts`, `types/product.ts`, `ProductThumb`, `i18n/`.

## Perguntas obrigatórias

- **Dependências reais**: 044, 045, 046, 047, 048 e 050 estão concluídas (a V18 da 050 já está no repositório). Sem BLOQUEIO.
- **Insumos externos**: nenhum. Só a fonte Nunito, licença OFL, empacotada pelo npm (sem CDN, sem conta, sem custo).

## Limites Já Documentados

- **D1 - Critical**: sem funcionalidade nova, sem mudar fluxos, regras ou dados da família; logo e botões do cabeçalho da 048 ficam (Product Vision).
- **D2 - Critical**: "Paguei", "Convidar", "Que tal levar também?" e demais elementos só do protótipo não entram (Product Vision).
- **D3 - Critical**: dois temas (046), dois idiomas (044), contraste 4,5:1 e 360 px (`docs/ui-guidelines.md`).
- **D4 - Important**: emoji nunca é a única informação; mensagens de dados da família não mudam.

## Questões Resolvidas

- **Q1 - Bonequinho de cada pessoa**: Decidido no modo autônomo (2026-12-16), revisar: opção A, atribuído automaticamente e de forma estável a partir do `id` do membro (um emoji de pessoa e uma cor pastel de listas fixas no frontend); nada é guardado nem escolhido. Alternativas: B) cada pessoa escolhe (exige coluna, endpoint e tela de escolha: funcionalidade nova); C) iniciais em círculo (menos aconchegante).
- **Q2 - Fonte dos emojis**: Decidido no modo autônomo (2026-12-16), revisar: opção A, fonte de emoji do aparelho, sem arquivo extra. O desenho varia entre aparelhos, mas não pesa nem depende de rede. Alternativas: B) Noto Color Emoji embutida (visual igual em tudo, mas alguns MB por carga e custo no CloudFront).
- **Q3 - Fonte arredondada**: Decidido no modo autônomo (2026-12-16), revisar: opção A, Nunito (a do protótipo) variável, pacote npm `@fontsource-variable/nunito` com subsets latin e latin-ext, servida pela mesma origem (sem Google Fonts), `font-display: swap` e fallback para a fonte atual. Alternativas: B) só fonte do sistema com pesos fortes (perde o arredondado); C) CDN do Google Fonts (terceiro e IP do usuário expostos).
- **Q4 - Tema escuro**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o creme vira um roxo-acinzentado bem escuro e os pastéis viram versões escuras dos mesmos matizes, via tokens da 046; cartões e arredondado iguais. Alternativas: B) só o fundo escuro, sem pastéis (perde a identidade).
- **Q5 - Saudação**: Decidido no modo autônomo (2026-12-16), revisar: opção A, pelo horário local do aparelho (5h-11h59 "Bom dia ☀️", 12h-17h59 "Boa tarde 🌤️", demais "Boa noite 🌙"), sem nome: o app não guarda nome da conta (`AuthUser` tem só `id`, `email` e `language`) e o `primary` do membro é o principal da família, não quem está logado. Abaixo, só a data por extenso (sem contagem para feriado). Alternativas: B) usar o nome do membro `primary` (pode errar a pessoa); C) pedir o nome da conta (campo novo: funcionalidade nova); D) saudação fixa.
- **Q11 - Fontes de "Hoje na família"**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o Dashboard junta três leituras que já existem: eventos do Calendar (`listCalendarEvents`, hoje e amanhã), `listSpecialDates` (aniversários e feriados) e `listBillReminders` (conta cujo dia de vencimento, `billDay(ano, mês, dueDay)` de `calendarDates.ts`, é hoje ou amanhã, cada data com o seu próprio mês; assim `dueDay` 29 a 31 vence no último dia de meses curtos, como na agenda e em `notifications.ts`, e vale também na virada do mês). O tipo vem da fonte (`CalendarEvent` e `NextEvent` não têm tipo). Alternativas: B) só o bloco de eventos atual (perde aniversários e contas, que são o mais afetivo); C) endpoint novo (fora de escopo).
- **Q12 - "Vem aí" e virada do mês**: Decidido no modo autônomo (2026-12-16), revisar: opção A, a agenda usa só o que `FamilyCalendar` já carregou (eventos, datas especiais e contas do mês exibido, incluindo os dias vizinhos da grade), a partir de hoje, 5 itens; conta entra na próxima ocorrência do vencimento, calculado por `billDay`. Sem leitura nova; perto do fim do mês pode haver menos de 5 (nunca outros meses). Alternativas: B) ler também o mês seguinte (mais uma chamada por tela).
- **Q13 - Carregamento, erro e vazio de "Hoje na família" e dos bonequinhos**: Decidido no modo autônomo (2026-12-16), revisar: opção A, cada um é um bloco independente do Dashboard, como os quatro cartões: carregando ("Carregando..." existente), erro com mensagem e "Tentar de novo" sem derrubar os outros, e vazio. Bonequinhos: lista vazia não mostra a fileira. "Hoje na família": Calendar desconectado ou a reconectar é ignorado (aniversários e contas continuam); só mostra erro se as três leituras falharem; falha parcial mostra o que veio. Alternativas: B) esconder a fileira e a seção em qualquer falha (erro silencioso, pior para quem precisa saber).
- **Q6 - "Hoje na família"**: Decidido no modo autônomo (2026-12-16), revisar: opção A, itens de hoje e de amanhã (fontes na Q11), com emoji do tipo e horário ou "amanhã"; vazio mostra "Nada marcado por hoje 🌿". Sem endpoint novo. Alternativas: B) só hoje.
- **Q7 - Emoji da agenda e "Vem aí"**: Decidido no modo autônomo (2026-12-16), revisar: opção A, um emoji por tipo de evento (aniversário, conta a vencer, feriado e data especial, demais), no dia do calendário e na lista "Vem aí" (próximos 5 itens a partir de hoje, Q12). Sem "Paguei". Alternativas: B) emoji só no cartão da lista.
- **Q8 - Barra de progresso e mensagem**: Decidido no modo autônomo (2026-12-16), revisar: opção A, "N de M no carrinho" e porcentagem calculados dos itens marcados da lista atual (sem retorno ao servidor); com todos marcados e M > 0, "Tudo pronto! 🎉"; lista vazia mantém o estado vazio de hoje. Alternativas: B) sem porcentagem.
- **Q9 - Emoji por categoria**: Decidido no modo autônomo (2026-12-16), revisar: opção A, manter o `categoryEmoji` de `types/product.ts`, que já cobre as 13 categorias de `productCategories`, e só acrescentar fundo pastel por categoria (tokens, legível nos dois temas), com teste que cobre todas. Alternativas: B) emojis novos escolhidos pelo usuário (fora de escopo).
- **Q10 - Menu e navegação**: Decidido no modo autônomo (2026-12-16), revisar: opção A, os destinos atuais ganham emoji (Início 🏠, Compras 🛒, Despensa 🥫, Agenda 📅, demais por tema); celular com barra inferior flutuante e "Mais" para os demais destinos como já existe na 021/048; desktop com sidebar em cartão. Nenhum destino novo. Alternativas: B) criar destinos como no mock (fora de escopo).

## Riscos

- **K1 - Important**: muitos arquivos de CSS e tela tocados; mitigado por tokens (cores, raios, sombras) definidos uma vez e Playwright existente como rede.
- **K2 - Minor**: pastéis e emojis com texto sobre fundo colorido podem reprovar contraste; usar tons `-ink` do texto e medir nos dois temas.
- **K3 - Minor**: emoji varia por aparelho (Q2); nunca é a única informação.
- **K4 - Minor**: peso da fonte; subsets e `swap` limitam o custo.

## Itens para Solutions

- Tokens de estilo, fonte e dados de bonequinho/emoji.
- Mapa por tela do que muda (sem mudar contrato).

## Recommendation

**Ready for Solutions**

Q1 a Q13 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
