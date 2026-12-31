# Mudanças do método

Uma entrada por versão, da mais nova para a mais antiga. Se a versão exigir algo do projeto (campo novo na configuração, por exemplo), a entrada tem uma linha `Ação no projeto:`. O PR de atualização copia as entradas que o projeto ainda não tem.

## 1.4.0

O Claude que conversa com o dono é PM e revisor, e não desenvolve. Problema ou correção que o dono leva a ele vira um item no roadmap, que é a fila do Dev, e é feito no modo autônomo ou quando o dono pedir ao Dev. Antes, o método não dizia o que fazer nesse caso, e o revisor acabava corrigindo o código.

Ação no projeto: se você usa um projeto do Claude, troque as instruções dele pelo texto novo de `metodo/instrucoes-projeto-claude.md`.

## 1.3.2

Corrige uma parada à toa do modo autônomo. Quando outra feature entrava na integração durante a espera do CI e causava conflito, o GitHub não rodava o CI, e o agente concluía que o projeto não tinha CI e deixava o merge com o dono. Agora, sem checks, ele olha primeiro se o PR está em conflito, traz a integração, resolve e espera de novo.

## 1.3.1

A limpeza de branches do modo autônomo não apaga mais branch com PR aberto. Antes, um agente apagava toda branch com o nome de um PR já mergeado. Se ela tivesse sido reaproveitada, o GitHub fechava o PR novo. Agora quem limpa é o script, só em `feat/*` e `spec/*`, quando a branch não tem PR aberto e está no mesmo commit do PR mergeado. Os agentes não podem mais apagar branch no GitHub.

Ao resolver um conflito, o Dev compara o resultado com as duas versões e confere as telas das duas partes. Uma junção malfeita no arquivo de estilos tinha passado pelos testes.

## 1.3.0

O modo autônomo pode fazer mais de uma feature ao mesmo tempo. Com `features_em_paralelo` de 2 a 4, cada uma tem cópia, portas e projeto do Docker próprios, e só rodam juntas as que não dependem uma da outra. As entregas entram na integração uma por vez: o script traz a integração para a branch, espera o CI sobre o resultado e faz o merge. Conflito ou CI vermelho nessa hora vai para uma sessão de manutenção, até 2 vezes. Vem em 1: sem mudar a chave, segue uma por vez.

Também há a chave `portas`, com as variáveis de porta do projeto. Com ela, os testes dos agentes nunca usam as portas em que o dono abre o sistema, mesmo com uma feature por vez.

Ação no projeto: opcional. Para ligar, acrescente ao `metodo.config.json` `"features_em_paralelo": 2` e `"portas"` com cada variável e a porta normal dela, por exemplo `{ "PORTA_DO_SERVIDOR": 8080 }`. O projeto precisa ler as portas dessas variáveis.

## 1.2.2

Corrige outra parada à toa do modo autônomo. Se um agente punha em commit um arquivo de `.agents/` (o rascunho do PR, por exemplo) e ele mudava depois, o modo parava por "trabalho não enviado". Agora o script tira `.agents/` do commit da feature e ignora essa pasta ao procurar trabalho não enviado. Os agentes também não podem mais forçar no git um arquivo que o projeto ignora.

## 1.2.1

Corrige uma parada à toa no merge na integração. Logo depois do push, o GitHub às vezes ainda mostra o commit anterior do PR, e o script tomava isso por um commit de outra pessoa. Agora, se o commit mostrado é anterior ao enviado pelo modo, o script espera o GitHub se atualizar, por até 5 minutos. Commit que o modo não conhece continua deixando o merge com o dono.

## 1.2.0

O merge na integração não para mais por pendência que não o impede. No resultado da feature, "Precisa do dono" passa a ter só o que impede o merge. Configuração de produção, aceite em serviço externo e sugestões vão para a seção nova "Para depois", que aparece no relatório e não segura a fila. Decisão tomada pelo recomendado fica só em "Decisões". Risco de segurança, mudança de escopo e trabalho não testado continuam segurando. Com `usa_docker` em `"sim"` e um arquivo do Docker Compose no projeto, os agentes sobem o ambiente e testam a feature antes de entregar, em vez de pedir isso ao dono.

## 1.1.0

O modo autônomo pode seguir pela fila sem parar na primeira feature. Antes, as que dependiam dela esperavam o merge do dono, e o modo encerrava. Com a chave nova `merge_na_integracao` em `"sim"`, o script faz o merge na branch de integração do PR entregue, com CI verde e sem nada para o dono decidir, e passa para a próxima. A principal continua só com o dono, e os agentes continuam sem poder fazer merge. A chave vem desligada: sem ela, nada muda. O relatório também deixa de listar como pulada a feature que saiu da espera.

Ação no projeto: opcional. Para ligar, acrescente `"merge_na_integracao": "sim"` ao `metodo.config.json`. Exige `branch_integracao` diferente da `branch_principal` e CI nos PRs para a integração.

## 1.0.2

Correções achadas no primeiro uso real do modo autônomo: os agentes rodam sem os conectores da conta do dono e sem ferramentas que publicam ou avisam fora do computador; os documentos são commitados antes de cada revisão, para o veredito apontar para o commit certo; o Revisor usa o comando de testes afetados, e não a suíte completa; a data é a do computador, e não UTC; e o status sem PR ou sem CI ficou definido.

## 1.0.1

O guia de início e a página de atualização explicam que, em projeto com branch de integração separada, a configuração só vale depois de chegar à branch principal.

## 1.0.0

Primeira versão: fluxo de especificação, papéis dos agentes, regras de revisão e de teste, modo autônomo e atualização automática entre projetos.
