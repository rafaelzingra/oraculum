# Método

Ponto de entrada de todo agente. Leia este arquivo e, depois, só o que o pedido precisar.

Esta pasta é **igual em todos os projetos** e não é editada dentro de um projeto. Ela vem do repositório modelo (campo `modelo` do `metodo.config.json`) e é trocada inteira a cada atualização. Quer mudar uma regra? Veja `atualizacao.md`.

## Onde está cada coisa

| Quero saber | Leia |
|---|---|
| Como uma feature vai da ideia ao merge | `fluxo.md` |
| O que vai em cada documento da feature | `documentos.md` e os modelos em `modelos/` |
| Quem faz o quê | `papeis.md` |
| Como revisar e o que conta como problema | `revisao.md` |
| O que testar, quando rodar, o que é "pronto" | `testes.md` |
| Commits e pull requests | `entrega.md` |
| Como os agentes trabalham sozinhos | `modo-autonomo.md` |
| Como melhorar o método e receber melhorias | `atualizacao.md` |
| Como começar um projeto | `guia-de-inicio.md` |
| Como usar um projeto do Claude como PM e revisor | `instrucoes-projeto-claude.md` |

O que é **deste projeto** fica fora daqui, nos caminhos do `metodo.config.json`:

| Arquivo | Conteúdo |
|---|---|
| `metodo.config.json` | Nome, dono, branches, comandos de build e teste, chaves de atualização e de merge na integração |
| `docs/visao-do-produto.md` | Objetivo, limites, roadmap e a tabela de status (única fonte de status) |
| `docs/visao-concluidas.md` | Blocos das features entregues |
| `docs/arquitetura.md` e `docs/adr/` | Tecnologia, segurança, custo e decisões permanentes |
| `docs/regras-de-tela.md` | Padrões de tela, celular, contraste e idioma |
| `specs/` | Documentos de cada feature |

"O dono" é a pessoa do campo `dono`: quem decide o produto e faz o merge. A única exceção, que ele mesmo liga, é o merge na integração do modo autônomo.

## Se dois documentos discordarem

Vale esta ordem:

1. O que o dono disse no pedido atual.
2. `docs/adr/` e `docs/arquitetura.md`, no que for de tecnologia, segurança e custo deste projeto.
3. `docs/visao-do-produto.md`, no que for de produto.
4. `metodo/`, no que for de processo.
5. Documentos da feature em `specs/`.

Achou a contradição? Siga a ordem, avise o dono e corrija o documento errado no mesmo trabalho (se for do método, `atualizacao.md`).

## Princípios

1. **Pragmatismo vence cerimônia.** Uma etapa que não muda o resultado não existe.
2. **A menor solução que atende ao pedido.** Reutilizar, depois adaptar, só então criar.
3. **Não antecipar.** Nada de feature futura, abstração para requisito que não existe ou otimização sem problema medido.
4. **Uma fonte de verdade por assunto.** Os outros documentos apontam, não copiam.
5. **Decisão do dono não muda em silêncio.**
6. **Quem fez não aprova.**

## Leitura mínima

Contexto custa tempo e dinheiro. Ao trabalhar:

- Da visão do produto, leia só o bloco da feature, os limites e as decisões que ela cita. Bloco de feature concluída, só o citado.
- Do código, busque antes de abrir e abra só o que a tarefa toca.
- Imagens e protótipos, só quando a feature tem tela.
- Não repita teste, build ou leitura sem que algum arquivo tenha mudado.
- Uma sessão por feature: comece a próxima numa conversa nova.
