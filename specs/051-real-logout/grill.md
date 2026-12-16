# Grill: Feature 051 - Real Logout

**Feature Branch**: `spec/051-real-logout`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 051, Guardrails), `JwtService`, `JwtAuthenticationFilter`, `AuthController`, `SecurityConfig`, `FederatedIdentityController`, `services/auth.ts` e `App.tsx` (`handleExpire`).

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. 005 e 045 estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum. O login Google já usa o fluxo de código no backend; basta um parâmetro na URL de autorização, sem credencial ou configuração nova no Google.

## Limites Já Documentados

- **D1 - Critical**: sem "sair de todos os aparelhos", lista de sessões, refresh token nem logout da conta Google (Product Vision).
- **D2 - Critical**: a invalidação fica no banco, pois o backend em Lambda não tem memória compartilhada (Product Vision, ADR-002).
- **D3 - Important**: sem tela nova; textos já existem nos dois idiomas (044).

## Questões Resolvidas

- **Q1 - Como invalidar**: Decidido no modo autônomo (2026-12-16), revisar: opção A, lista de sessões encerradas por identificador do token (`jti`), com a data de expiração para limpeza. Alternativas: B) versão de sessão no usuário (um contador sobe ao sair e invalida todos os tokens da pessoa, o que vira "sair de todos os aparelhos", fora de escopo).
- **Q2 - Login local**: Decidido no modo autônomo (2026-12-16), revisar: opção A, também ganha a invalidação, pois os dois logins emitem o token pelo mesmo `generateToken`; ter só um dos dois seria mais código e um furo. Alternativas: B) só Google (deixa o token do login por senha vivo por 4 horas).
- **Q3 - Tokens emitidos antes da feature**: Decidido no modo autônomo (2026-12-16), revisar: opção A, token sem `jti` é recusado; quem estava logado entra de novo uma vez após o deploy. Alternativas: B) aceitar token sem `jti` até expirar (essas sessões não teriam como ser encerradas de verdade por até 4 horas).
- **Q4 - Escolha de conta no Google**: Decidido no modo autônomo (2026-12-16), revisar: opção A, a URL de início passa a levar `prompt=select_account` em toda entrada, sem lembrar quem acabou de sair. Alternativas: B) só depois de sair (exigiria marcar o aparelho com cookie ou `localStorage` extra); C) `prompt=login` (pede senha de novo, mais atrito).
- **Q5 - Falha ao sair**: Decidido no modo autônomo (2026-12-16), revisar: opção A, se o registro no banco falha o backend responde erro e não apaga o cookie; o app mantém a pessoa dentro com "Não foi possível sair." (comportamento já existente do botão). Alternativas: B) apagar o cookie mesmo assim (parece sair, mas o token segue válido).
- **Q6 - Falha ao validar**: Decidido no modo autônomo (2026-12-16), revisar: opção A, erro do banco ao consultar a lista deixa a requisição sem autenticação (fecha por segurança). Alternativas: B) aceitar o token na dúvida (enfraquece o objetivo).
- **Q7 - Rota**: Decidido no modo autônomo (2026-12-16), revisar: opção A, nova `POST /auth/logout`, pública (precisa funcionar com token expirado) e idempotente, substitui `/auth/expire-cookie`, que é removida. Alternativas: B) manter as duas (rota morta que só apaga cookie).
- **Q8 - Limpeza da lista**: Decidido no modo autônomo (2026-12-16), revisar: opção A, cada "Sair" apaga as linhas já expiradas; sem job agendado. Alternativas: B) rotina agendada (infra nova sem necessidade).
- **Q9 - Memória do frontend**: Decidido no modo autônomo (2026-12-16), revisar: opção A, ao sair, `user` vai a `null` (desmonta as telas, e com elas os avisos, a lista e o calendário) e o `App` zera família, membros e mensagens; sem cache em módulo a limpar (conferido). Idioma e tema ficam, pois são do aparelho e não da família. Alternativas: B) recarregar a página inteira (pisca e perde o idioma em trânsito).
- **Q10 - Estado do App ao sair**: Decidido no modo autônomo (2026-12-16), revisar: opção A, lista explícita de cada estado a zerar em `handleExpire` (Solutions), pois o `App` não desmonta. Alternativas: B) remontar a árvore com `key` por sessão (mudança mais ampla).
- **Q11 - Sessão encerrada em outro aparelho**: Decidido no modo autônomo (2026-12-16), revisar: opção A, sem tratamento novo; vale o comportamento atual do 401. Alternativas: B) requisito novo para voltar ao login em qualquer 401 (muda o tratamento global de erros).
- **Q12 - Duplo toque em "Sair"**: Decidido no modo autônomo (2026-12-16), revisar: opção A, sem estado "saindo"; a idempotência do backend cobre. Alternativas: B) `signingOut` no `App` repassado ao `ProfileMenu` (props e layout alterados para um caso inofensivo).

## Riscos

- **K1 - Minor**: uma consulta indexada por requisição autenticada; chave primária, custo desprezível.
- **K2 - Minor**: quem estava logado no deploy entra de novo uma vez (Q3).
- **K3 - Minor**: testes e helpers que fabricam token sem `jti` precisam passar por `generateToken`.

## Itens para Solutions

- Migration, endpoint, claim `jti` e filtro.
- URL do Google com escolha de conta.
- Ajuste do `signOut` e da memória no frontend.

## Recommendation

**Ready for Solutions**

Q1 a Q12 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
