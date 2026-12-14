# Grill: Feature 028 - Family Calendar

**Feature Branch**: `spec/028-family-calendar`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 028, Guardrails), specs 005 e 018, `FederatedIdentityController`, `schema.sql`, `Layouts.tsx`, `docs/ai-handbook.md` (Calendar Integration), ADR-002 e o mock `calendar.png`.

## Perguntas obrigatórias

- **Dependências reais**: 005 (Google OIDC, cliente OAuth no backend) e 018 (mais de um usuário por família) estão concluídas. Implementável agora, sem feature posterior.
- **Insumos externos (BLOQUEIO)**: só o Rafael pode dar, no projeto Google Cloud do cliente OIDC da 005: (1) ativar a Google Calendar API; (2) adicionar o escopo `calendar.app.created` à tela de consentimento; (3) cadastrar o redirect URI do callback do calendário (local e produção); (4) gerar a chave `CALENDAR_TOKEN_KEY` (32 bytes em base64) e colocá-la no ambiente local e no Terraform/Lambda. Sem isso a feature é implementada e testada com Google simulado, mas a validação real (criar o calendário, compartilhar, receber notificação) não roda. **Atualização (2026-12-13):** o Rafael fez (1), (2) e (3) para o ambiente local (redirect `http://localhost:8080/families/me/calendar/callback`) e gerou a `CALENDAR_TOKEN_KEY` local; ficam para a 023 o redirect de produção e a chave no Terraform/Lambda. Não há BLOQUEIO: a validação real é aceite do Rafael depois do merge (T010).

## Limites Já Documentados

- **D1 - Critical**: Google Calendar é o armazenamento e o canal de notificações; o app não guarda eventos (Product Vision).
- **D2 - Critical**: Sem sincronização bidirecional, sem outros provedores, sem convites a pessoas de fora da família (Product Vision, handbook).
- **D3 - Important**: Só usuários da família (018) veem e criam; todo acesso é filtrado pela família do JWT.
- **D4 - Important**: Custo zero e Lambda sem estado (ADR-002): nada em memória entre chamadas.

## Questões Resolvidas

- **Q1 - Onde ficam os eventos**: Decidido no modo autônomo (2026-12-13), revisar: opção A, um calendário secundário "Oraculum - <nome da família>" criado pelo app na conta Google de quem conecta, compartilhado (ACL, papel de escrita) com o e-mail da conta de cada usuário da família; cada pessoa o recebe no próprio Google Calendar, com as notificações configuradas por ela no Google. Alternativas: B) agenda principal de quem conecta, com os demais como convidados de cada evento (mistura com a agenda pessoal e um evento por pessoa); C) conta de serviço do app dona do calendário (precisa de credencial e conta extra, e o Google não notifica quem não tem o calendário).
- **Q2 - Quem conecta**: Decidido no modo autônomo (2026-12-13), revisar: opção A, uma conexão por família, feita por qualquer usuário da família; o app guarda o refresh token dessa pessoa e lê e grava em nome dela. Os demais só usam o app. Desconectar apaga o token e o vínculo, não apaga o calendário no Google. Alternativas: B) cada usuário conecta o seu Google (tokens por pessoa, mais consentimentos, estado confuso); C) só o primeiro usuário da família pode conectar (trava a família se ele sair).
- **Q3 - Escopo OAuth**: Decidido no modo autônomo (2026-12-13), revisar: opção A, `calendar.app.created`, que só enxerga calendários criados pelo app (privacidade da agenda pessoal). Alternativas: B) `calendar` completo (acesso à agenda inteira, desnecessário); C) `calendar.events` (não cria calendário nem compartilha). **Correção pós-aceite (2026-12-14):** `calendar.app.created` não autoriza `acl.insert` (só `calendar` ou `calendar.acls`), então nenhum compartilhamento funcionava; o consentimento passa a pedir também `calendar.acls`, que só vê e muda o compartilhamento dos calendários do próprio usuário. O Rafael precisa adicionar esse escopo na tela de consentimento do Google Cloud e reconectar.
- **Q4 - Compartilhamento**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o e-mail da conta (`app_user.email`) de cada usuário da família recebe papel `writer`; novos usuários (018) são compartilhados na próxima abertura do calendário, e a tabela registra quem já foi. Usuários que saem da família não são removidos do calendário nesta feature (registrado como limitação). Alternativas: B) compartilhar só na conexão (quem entra depois nunca vê); C) remover o acesso ao sair (cabe a feature própria de gestão).
- **Q5 - O que se pode fazer**: Decidido no modo autônomo (2026-12-13), revisar: opção A, ver mês e dia e criar evento (título, data, dia inteiro ou horário de início e fim, descrição opcional). Editar e excluir ficam no Google Calendar. Alternativas: B) editar e excluir no app (não pedido, e sem sincronização bidirecional o contorno é o Google); C) eventos recorrentes (fora do pedido; a 030 trata recorrência).
- **Q6 - Fuso e leitura**: Decidido no modo autônomo (2026-12-13), revisar: opção A, fuso fixo `America/Sao_Paulo` (famílias de SP, como a 017); leitura ao vivo do Google a cada mês aberto, sem cache nem cópia. Alternativas: B) fuso do navegador (eventos mudam de dia ao viajar); C) cache no banco (cria armazenamento de eventos, contra a decisão).
- **Q7 - Guarda do token**: Decidido no modo autônomo (2026-12-13), revisar: opção A, refresh token cifrado com AES-GCM no Postgres, chave em `CALENDAR_TOKEN_KEY`, nunca devolvido pela API nem logado. Alternativas: B) texto puro no banco (vazamento dá acesso ao calendário); C) AWS Secrets Manager por família (custo, contra ADR-002).
- **Q8 - Estado do OAuth**: Decidido no modo autônomo (2026-12-13), revisar: opção A, `state` é um token assinado e curto (10 min) com usuário e família, validado no callback, sem mapa em memória (a 005 usa mapa; na Lambda não é confiável). Alternativas: B) mapa em memória como a 005 (falha com várias instâncias).
- **Q9 - Entrada na tela**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o item "Calendar" do menu (hoje desabilitado) vira a seção `#calendar` (hash, sem roteador); sem conexão, a tela mostra o convite "Connect Google Calendar". Alternativas: B) conectar nas configurações (esconde a função principal).

## Riscos

- **K1 - Important**: O app ainda em modo "Testing" no Google limita a 100 usuários de teste e expira refresh token em 7 dias. Tratado: token revogado ou expirado vira estado "reconectar" (409), sem erro genérico. Publicar o app fica com o Rafael.
- **K2 - Important**: O e-mail da conta pode não ser uma conta Google; o compartilhamento dessa pessoa falha. Tratado: falha por e-mail não derruba a conexão, o usuário aparece como "not shared" na tela de conexão e entra na próxima tentativa.
- **K3 - Important**: Quem conectou perde o acesso ao Google ou sai da família. O calendário para de funcionar até alguém reconectar (nova conexão cria novo calendário, faz upsert da conexão e refaz os compartilhamentos; o antigo fica no Google). Aceito e declarado. Correção pós-aceite (2026-12-14): se quem reconecta ainda enxerga o calendário atual (mesma conta), ele é mantido com os eventos.
- **K4 - Minor**: Notificações dependem da configuração de cada pessoa no Google; o app só define um lembrete padrão de 30 minutos no evento.

## Itens para Solutions

- Contrato dos endpoints, tabelas e erros.
- Cliente Google atrás de uma interface para simular nos testes.
- Layout mensal e diário a 360 px a partir do mock.

## Recommendation

**Ready for Solutions**

Q1 a Q9 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO: insumos locais feitos pelo Rafael; validação real é aceite depois do merge (T010).
