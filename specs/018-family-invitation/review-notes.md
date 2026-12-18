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

## 2026-12-12 · Dev

Implementação de T001 a T008 na `feat/018-family-invitation`, um commit por task. Pontos para a revisão:

- **Sem sessão responde `403`, não `401`:** o Contrato da API no Solutions diz `401`, mas o Spring Security do projeto responde `403` para rota autenticada sem cookie, como em todos os endpoints anteriores (os testes existentes esperam `isForbidden`). Mantive o comportamento do sistema; o frontend trata `401` e `403` igual. Se preferir, corrijo o Solutions num PR de docs.
- **Invalidar e aceitar ao mesmo tempo:** o `DELETE` trava a família antes de revogar, como a geração e a aceitação, então os dois não se cruzam.
- **Tela do convite:** fica no layout público com e sem sessão (mostra "Signed in as ..." quando há sessão), no lugar da tela de login e da tela da família, como no Solutions. A orientação de abrir o link no navegador aparece sempre que não há sessão e o erro do login aparece junto quando o retorno traz `federatedError`: quando o Google bloqueia o WebView, a pessoa nem volta ao app, então mostrar só depois da falha não ajudaria.
- **Validação manual com Google real no celular (WhatsApp):** pendente com o Rafael, fora do critério de conclusão (Grill, Insumos externos).
- **Fora da feature:** o `scripts/dev/test.mjs` não roda no Windows deste ambiente (`mvnw.cmd` não encontrado) e a limpeza dele faz `docker compose --profile test down`, que derruba também os containers de dev. Rodei os testes de backend direto com o `postgresql-test`. Fica sugerido um fix separado.
