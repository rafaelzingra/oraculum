Spec
↓
Grill
↓
Solutions
↓
Plan
↓
Tasks
↓
Implement
↓
Validate
↓
PR
↓
Merge

# Paradas para revisão

As paradas para revisão dos documentos são: Spec, Grill e Solutions/Plan/Tasks.

Quando o Grill fecha sem pendências (todas as perguntas resolvidas e incorporadas à Spec), Solutions, Plan e Tasks são escritos em sequência e revisados numa só parada. Se o Grill deixar pendências, cada artefato é revisado separadamente.

Ao terminar uma etapa, o agente faz commit (`docs: ...`) dos documentos da feature e push para a branch `spec/<feature-id>-<feature-name>`. O revisor lê os documentos direto no GitHub. Ao parar para revisão, o agente informa apenas a branch e o hash do commit, sem colar o conteúdo dos documentos. Correções pedidas na revisão seguem o mesmo fluxo: novo commit, push e informar branch e commit.

Recados entre revisor e dev ficam em `specs/<feature-id>-<feature-name>/review-notes.md`, na branch da feature (`spec/*` ou `feat/*`). O revisor registra ali veredito, correções e recados; o dev lê o arquivo antes de cada etapa e responde no mesmo arquivo. Cada entrada leva data e assinatura (`Revisor` ou `Dev`). Fazer `git pull` antes de escrever. O arquivo segue no merge como histórico.

Cada entrada do revisor começa com uma linha de status legível por máquina: `Status: PASS | CONCERNS | FAIL · etapa: <spec|grill|solutions-plan-tasks|implementacao> · commit: <hash>`. Uma entrada do dev que pede resposta termina com `Aguarda: Revisor`.

Regras do ciclo:

- **Merge só com a última entrada respondida.** O PR da spec ou da feature só é mergeado quando a última entrada do `review-notes.md` é do revisor, com `Status: PASS` para o commit do PR. Uma nota que chegar depois do merge vira correção na branch seguinte.
- **Código diverge do Solutions: corrigir o Solutions no próprio PR.** Se a implementação precisar sair diferente do Solutions (contrato, status HTTP, regra de segurança), o dev ajusta o Solutions no mesmo PR da feature e registra a divergência na entrada do dev, em vez de deixar a correção para depois.
- **Decisão do Rafael vence.** O que o Rafael aprovou (no Grill ou nas recomendações) não muda em silêncio. Se o revisor quiser mudar uma recomendação já aprovada, escreve `Proposta de mudança de decisão: <qual>` na entrada, e o dev só aplica depois do Rafael confirmar.

# Sessões do agente

Uma sessão do Claude Code por feature: começar a feature numa sessão nova (ou depois de `/clear`) e não emendar outra feature na mesma conversa. Sessões longas compactam o contexto no meio da implementação e forçam releitura (retro 018/019).

# Branch Strategy

## Specification Branch

Toda nova feature deve iniciar em uma branch de especificação.

Convenção:

spec/<feature-id>-<feature-name>

Exemplos:

spec/001-local-development-environment

spec/002-authentication-foundation

Objetivo:

- spec.md
- grill.md
- solutions.md
- plan.md
- tasks.md

Não é permitido implementar código nesta branch.

## Implementation Branch

Após aprovação da especificação, uma nova branch deve ser criada.

Convenção:

feat/<feature-id>-<feature-name>

Exemplos:

feat/001-local-development-environment

feat/002-authentication-foundation

Objetivo:

- implementação
- testes
- refatorações necessárias

A branch deve ser criada a partir da develop contendo a especificação aprovada.

## Governance Rule

É proibido implementar código em branches do tipo:

spec/*

Caso seja solicitada implementação durante uma branch de especificação, o agente deve:

1. Recusar a implementação.
2. Informar que a especificação precisa ser aprovada e mergeada.
3. Solicitar a criação de uma branch feat/* para execução das tarefas.

## Definition of Specification Completion

Uma especificação é considerada concluída quando:

- spec.md aprovado
- grill.md resolvido
- solutions.md aprovado
- plan.md aprovado
- tasks.md aprovado

Somente após estes artefatos existirem é permitido criar uma branch feat/*.

# Modo autônomo (opcional)

Desligado por padrão. Desligado, nada desta seção vale e o fluxo é o descrito acima. Nenhuma regra deste workflow ou do handbook depende dele.

## Como ligar e desligar

No Claude Code, na pasta do repo, peça em texto ou use o comando:

| Pedido | Comando | O que faz |
|---|---|---|
| "liga o modo autônomo" | `/autonomo-liga` | Os agentes começam a trabalhar sozinhos, em segundo plano, a partir da próxima feature do roadmap. |
| "desliga o modo autônomo" | `/autonomo-desliga` | Param depois do passo atual e mostram o relatório. `/autonomo-desliga --agora` interrompe na hora. |
| "status do modo autônomo" | `/autonomo-status` | Mostra se está ligado e em qual feature. |

Por baixo, os comandos rodam `node scripts/agents/modo.mjs liga|desliga|status`, que também funciona direto no terminal. Requer o Claude Code CLI (`claude`) no PATH, o Docker aberto para os testes e o PC sem suspender. O `gh` é opcional: sem ele, os agentes dão push e o relatório traz o link para abrir o PR.

## Como funciona

- Os agentes (PM, Arquiteto, Dev e Revisor, em `scripts/agents/agentes/`) trabalham num worktree separado, `../oraculum-autonomo`, sem tocar na cópia do Rafael. Eles só existem durante a execução: nada é instalado em `.claude/agents/`.
- Fila: a próxima feature ⬜ na ordem do roadmap do Product Vision cujas dependências já estão ✅ e que ainda não tem branch `spec/*` ou `feat/*` no GitHub. Feature que depende de outra ainda não mergeada é pulada e aparece no relatório como "aguarda merge". Quando a feature sai com código (entregue ou draft), o próprio script, e não os agentes, acrescenta na branch do PR a linha da feature como ✅ Concluída na tabela de status do Product Vision. Os agentes não criam task para isso. A linha só chega à `develop` com o merge, e sem ela a feature voltaria à fila depois que a branch fosse apagada.
- Cada feature roda numa sessão nova do Claude Code: PM escreve os cinco docs, Arquiteto revisa o pacote, Dev implementa e roda os gates locais, Revisor revisa o código.

## Regras que mudam com o modo ligado

- **Branch feat sem esperar merge.** A `feat/*` é criada a partir da `spec/*` da mesma feature, sem esperar o merge dos docs (exceção à regra de Implementation Branch acima). Sai **um PR único para `develop`, com docs e código**. O merge do Rafael é a aprovação de tudo. Depois do merge, quando a feature já aparece como ✅ na `develop`, o script apaga a `spec/*` que sobrou no GitHub.
- **Decisões pelo recomendado.** Toda pergunta do Grill é decidida pela opção recomendada e registrada como `Decidido no modo autônomo (<data>), revisar`, com as alternativas. A seção "Modo autônomo" do PR lista essas decisões.
- **Revisão enxuta.** Uma revisão do pacote de docs e uma do código, com no máximo 2 rodadas cada e uma contestação por achado. Os vereditos ficam no `review-notes.md` da feature, assinados como agente, no formato de status descrito em "Paradas para revisão".
- **Correção trivial não trava.** Se a 2ª rodada não der PASS só por achados triviais, a feature não vira draft: o agente aplica a correção, registra no `review-notes.md` que ela entrou sem nova rodada e a lista na seção "Modo autônomo" do PR. Trivial é o que não muda requisito, contrato, regra de segurança, dado nem escopo: caminho, nome, referência, texto ou contradição de redação entre docs. No código, a correção trivial ainda passa pelos gates locais. FAIL nunca é trivial.
- **Travou, segue.** Se uma revisão não fechar em 2 rodadas (fora a correção trivial acima), um gate ficar vermelho depois de 3 tentativas ou a feature precisar de algo que só o Rafael dá (conta, credencial, dado real, decisão que muda o objetivo), o PR sai em draft, a trava vai para o relatório e os agentes seguem para a próxima feature.
- **Caiu, para.** Agentes e comandos rodam em primeiro plano, porque a sessão do orquestrador mata o que estiver em segundo plano quando termina. Se ainda assim uma execução cair e deixar no worktree arquivos sem commit ou commits sem push, o modo para sem apagar nada, e o relatório diz a branch e o que falta enviar, para o Rafael retomar a feature.
- **Parou no meio, retoma.** Uma feature interrompida (`PARAR`, `/autonomo-desliga --agora`) ou que caiu sem resultado fica marcada em `.agents/retomar.json`. No próximo liga, o orquestrador volta à branch `feat/*` ou `spec/*` que ela deixou no GitHub e segue do primeiro passo que falta. Branch com PR aberto nunca é retomada; PR fechado não conta. Para marcar uma feature à mão: `node scripts/agents/modo.mjs retomar <id>`.

## O que os agentes nunca fazem

Merge, aprovar ou fechar PR, push em `main` ou `develop`, force-push, apagar `main` ou `develop`, editar os docs de governança (handbook, workflow, constitution, Product Vision, architecture vision, context policy, ADRs, `docs/agents/`), `CLAUDE.md`, `.claude/` ou `scripts/agents/`, comandos na AWS e `terraform apply`. Essas travas estão em `scripts/agents/settings.json` e só valem para a execução do modo.

## Relatório

Ao desligar, o relatório sai em `.agents/relatorios/` (fora do git) com: o que precisa do Rafael, o que foi entregue (PRs, normais ou draft), as decisões tomadas pelos agentes e as features puladas, com o motivo. Se uma feature ainda estiver em andamento, o relatório é refeito quando ela terminar.
