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
- **Revisão até fechar.** Uma revisão do pacote de docs e uma do código, sem limite fixo de rodadas: achado que é trabalho (o agente resolve sozinho) volta ao PM ou ao Dev até o PASS. A revisão só para antes na 5ª rodada, quando uma rodada repete os achados da anterior sem progresso, ou quando todos os achados pendentes são decisão que só o Rafael pode tomar (aceitar risco de segurança, mudar objetivo ou escopo, credencial ou dado real). Escolha de produto com opção recomendada é trabalho: vai pelo recomendado e fica marcada para revisar. Os vereditos ficam no `review-notes.md` da feature, assinados como agente, no formato de status descrito em "Paradas para revisão", e cada achado vem marcado `[trabalho]` ou `[decisão do Rafael]`.
- **Pronto é CI verde.** Antes do PR, a branch recebe `git merge origin/develop` (o único merge que os agentes fazem), o Dev resolve conflitos e roda a suíte completa. Depois do PR, o orquestrador espera os checks do GitHub e manda o Dev corrigir até 3 vezes; CI ainda vermelho vira draft. O "Precisa do Rafael" só traz decisões, credenciais e o aceite em ambiente real; defeito que um agente viu e dá para corrigir (print desalinhado, suíte não repetida, teste instável) é corrigido antes do PR.
- **Tela comparada com o pedido.** O Dev abre os prints e monta uma tabela "pedido → print" com o bloco da feature no Product Vision, a spec e o protótipo ou mock citado, corrigindo o que não bater. O Revisor abre os prints e reprova divergência.
- **Decisão pendente não trava.** Se só falta decisão do Rafael e o resto está pronto, com gates e CI verdes, o PR sai normal com a decisão no topo de "Precisa do Rafael". Vira draft: FAIL pendente, trabalho pendente depois da 5ª rodada, CI vermelho depois de 3 tentativas ou a feature precisar de algo que só o Rafael dá (conta, credencial, dado real). A trava vai para o relatório e os agentes seguem para a próxima feature.
- **Manutenção dos PRs abertos.** Antes de pegar uma feature nova, o modo tenta deixar mergeável um PR aberto por ele (corpo com a seção "Modo autônomo") que esteja em conflito com a `develop` ou com CI vermelho: merge da `develop`, conflitos, gates e CI, sem mudar escopo. Cada PR é tentado uma vez por liga, e o modo segue para a feature nova consiga ou não. Nunca trava a fila nem cobra o Rafael. PR com o label `pausado` no GitHub é ignorado, e branch com commit nas últimas 2 horas também (alguém pode estar trabalhando nela).
- **Docker fora, espera.** Antes de cada passo o script confere o Docker; se estiver fora, tenta abrir o Docker Desktop e espera até 5 min. Sem Docker, o modo para em vez de abrir PR draft.
- **Caiu, para.** Agentes e comandos rodam em primeiro plano, porque a sessão do orquestrador mata o que estiver em segundo plano quando termina. Se ainda assim uma execução cair e deixar no worktree arquivos sem commit ou commits sem push, o modo para sem apagar nada, e o relatório diz a branch e o que falta enviar, para o Rafael retomar a feature.
- **Parou no meio, retoma.** Uma feature interrompida (`PARAR`, `/autonomo-desliga --agora`) ou que caiu sem resultado fica marcada em `.agents/retomar.json`. No próximo liga, o orquestrador volta à branch `feat/*` ou `spec/*` que ela deixou no GitHub e segue do primeiro passo que falta. Branch com PR aberto nunca é retomada; PR fechado não conta. Para marcar uma feature à mão: `node scripts/agents/modo.mjs retomar <id>`.

## O que os agentes nunca fazem

Merge de PR (o único merge é `git merge origin/develop` na branch da feature), aprovar ou fechar PR, push em `main` ou `develop`, force-push, apagar `main` ou `develop`, editar os docs de governança (handbook, workflow, constitution, Product Vision, architecture vision, context policy, ADRs, `docs/agents/`), `CLAUDE.md`, `.claude/` ou `scripts/agents/`, comandos na AWS e `terraform apply`. Essas travas estão em `scripts/agents/settings.json` e só valem para a execução do modo.

## Relatório

Ao desligar, o relatório sai em `.agents/relatorios/` (fora do git) com: o que precisa do Rafael, o que foi entregue (PRs, normais ou draft), a manutenção de PRs abertos, as decisões tomadas pelos agentes e as features puladas, com o motivo. Se uma feature ainda estiver em andamento, o relatório é refeito quando ela terminar.
