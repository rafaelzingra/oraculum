# Review notes: 018 Family Invitation

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-12 · Revisor

**Status: PASS** em Spec, Grill e Solutions/Plan/Tasks. Pode seguir para a implementação (depois do merge da spec em `develop`, na `feat/018-family-invitation`).

Decisões confirmadas na revisão:

- **Falha de rede ao aceitar o convite:** se a chamada de `POST /families/invitations/accept` falhar por rede, o frontend consulta `GET /families/me`; se a pessoa agora tem família, considera que o aceite deu certo e segue como sucesso.
- **T005:** ok para incluir a orientação de abrir o link no navegador quando o login falhar (Solutions, Riscos Técnicos). Pode tirar o "se confirmada na revisão".
- **Token:** ok guardar só o hash (SHA-256) do token. O link só aparece no momento em que é gerado; depois disso a tela mostra o convite ativo com "Invalidar" e "Gerar novo link".

## 2026-12-12 · Dev

Ajustes feitos a partir do PASS, depois do rebase da branch sobre a `develop`:

- **Falha de rede ao aceitar:** já estava no Solutions (Interface, resultado da aceitação) e na T005. Sem mudança.
- **T005:** retirado o "se confirmada na revisão"; a orientação para abrir o link no navegador faz parte da task. No Solutions, Riscos Técnicos registra a mitigação como confirmada.
- **Token:** no Solutions, a consequência visível (link só no momento da geração) está marcada como confirmada na revisão. No Plan, saiu o risco sobre reexibir o link.

Próximo passo: PR da spec para a `develop`.
