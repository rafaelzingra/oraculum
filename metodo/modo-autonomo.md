# Modo autônomo (opcional)

Desligado por padrão. Desligado, nada daqui vale. Nenhuma outra regra do método depende dele.

## Ligar e desligar

No Claude Code, na pasta do projeto, peça em texto ou use o comando:

| Pedido | Comando | O que faz |
|---|---|---|
| "liga o modo autônomo" | `/autonomo-liga` | Os agentes trabalham sozinhos, em segundo plano, a partir da próxima feature do roadmap |
| "desliga o modo autônomo" | `/autonomo-desliga` | Param depois do passo atual e mostram o relatório. Com `--agora`, interrompe na hora |
| "status do modo autônomo" | `/autonomo-status` | Mostra se está ligado e em qual feature |

Os comandos rodam `node metodo/scripts/autonomo.mjs liga|desliga|status`. Precisa de:

- `claude` e `gh` instalados e com login feito. Sem o `gh`, os agentes dão push e o relatório traz o link para abrir o PR, mas não há espera do CI nem manutenção de PRs.
- `comandos.teste_completo` preenchido no `metodo.config.json`.
- Docker aberto, se `usa_docker` for `"sim"`.
- Computador ligado, sem suspender.

## Como funciona

- Os agentes trabalham numa cópia separada, `../<pasta do projeto>-autonomo`, sem tocar na do dono.
- **Fila:** a primeira feature ⬜ do roadmap com as dependências já ✅ e sem branch no GitHub. A que espera outra é pulada e aparece no relatório.
- Cada feature roda numa sessão nova: PM escreve os documentos, Arquiteto revisa, Dev implementa, Revisor revisa o código.
- O script, e não os agentes, marca a feature como ✅ e move o bloco para as concluídas, na branch do PR. Só vale com o merge.
- **Dependências:** a feature que depende de outra só entra na fila depois do merge dela. Por padrão, quem faz o merge é o dono, e o modo encerra quando todas as que restam esperam um. Para ele seguir sozinho, veja "Merge na integração".

## O que muda em relação ao fluxo manual

- **PR único**, com documentos e código. A `feat/*` sai da `spec/*` sem esperar merge. O merge aprova tudo.
- **Decisão pelo recomendado.** Cada pergunta do Grill é decidida pela opção recomendada e registrada como `Decidido no modo autônomo (<data>), revisar`, com as alternativas. O PR lista essas decisões.
- **Revisão até fechar.** Achado que é trabalho volta até o PASS. Só para antes na 5ª rodada, quando uma rodada repete os achados sem progresso, ou quando só resta decisão do dono.
- **Pronto é CI verde.** A integração entra na branch, a suíte completa roda e o orquestrador espera o CI, com até 3 correções.
- **Teste com Docker.** Com `usa_docker` em `"sim"` e um arquivo do Docker Compose no projeto, os agentes sobem o ambiente com um nome próprio, testam a feature nele e o removem.
- **Tela comparada com o pedido**, print por print.
- **Decisão pendente não trava.** O PR sai normal, com a decisão no topo. Vira rascunho só com FAIL, trabalho pendente, CI vermelho ou algo que só o dono pode fornecer.
- **Manutenção dos PRs abertos.** Antes de cada feature nova, o modo tenta destravar um PR dele com conflito ou CI vermelho, uma vez por ligada. Ignora PR com o label `pausado` e branch com commit nas últimas 2 horas.
- **Caiu, para sem apagar.** Trabalho não enviado fica onde está, e o relatório diz como retomar. Feature interrompida é retomada da branch no próximo liga. À mão: `node metodo/scripts/autonomo.mjs retomar <id>`.

## Merge na integração (opcional)

Com `"merge_na_integracao": "sim"` no `metodo.config.json`, o PR pronto entra sozinho na branch de integração, e o modo segue até a fila acabar ou só restar o que depende do dono. É escolha do dono, projeto a projeto. Exige integração separada da principal, que continua só com ele.

Quem faz o merge é o script, nunca um agente, e só quando:

- o resultado é `entregue` e "Precisa do dono" diz "Nenhuma.". Lá só fica o que impede o merge: decisão que é só do dono, credencial que falta, trabalho ou teste não feito;
- o PR não é rascunho, não tem conflito nem o label `pausado`, e o último commit é o do modo;
- o CI desse commit terminou verde. PR sem CI não entra.

Se faltar algo, o PR fica aberto, o relatório diz o motivo, e o modo segue com as features que não dependem dele. Regra de proteção do GitHub que exija aprovação também segura o merge. Não seguram as decisões tomadas pelo recomendado nem a seção "Para depois" (configuração de produção, aceite em serviço externo, sugestões): ficam no relatório, para o dono ver antes de levar a integração para a principal.

## Features em paralelo (opcional)

Com `"features_em_paralelo"` de 2 a 4 no `metodo.config.json`, o modo faz mais de uma feature ao mesmo tempo. O padrão é 1.

- Só rodam juntas features sem dependência entre si. Se a próxima espera uma que está em andamento, a vaga aguarda.
- Cada vaga tem a sua cópia (`../<pasta do projeto>-autonomo`, `-autonomo-2` e assim por diante) e o seu projeto do Docker.
- `"portas"` lista as variáveis de porta do projeto com o valor normal, por exemplo `{ "PORTA_DO_SERVIDOR": 8080 }`. A primeira vaga usa a porta normal mais 100, a segunda mais 200. Assim uma não testa a tela da outra nem a do dono. Preencha antes de aumentar o número.
- As entregas entram na integração uma por vez. O script traz a integração para a branch, espera o CI desse resultado e só então faz o merge. Conflito ou CI vermelho nessa hora vai para uma sessão de manutenção, até 2 vezes.
- `comandos.limpar_testes` só roda quando nenhuma outra feature está em andamento.

Mais features ao mesmo tempo gastam o limite de uso da conta mais depressa e pedem mais memória do computador. Comece com 2 e compare o tempo antes de aumentar.

## O que os agentes nunca fazem

Merge de PR, aprovar ou fechar PR, push na principal ou na integração, force-push, rebase, editar `metodo/`, `docs/` de governança, `CLAUDE.md`, `.claude/` ou `metodo.config.json`, e mexer em produção. As travas estão em `travas.json`, e o projeto acrescenta as dele em `travas_extras`. Os agentes também rodam sem os conectores (MCP) da conta do dono. As travas valem só para a execução do modo e reduzem o risco de acidente; não são uma barreira de segurança contra um agente mal-intencionado.

## Relatório

Sai em `.agents/relatorios/`, fora do git, com: o que precisa do dono, o que pode ficar para depois, o que foi entregue, a manutenção de PRs, as decisões tomadas e as features puladas.
