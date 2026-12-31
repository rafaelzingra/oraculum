# Guia de início

Para o agente que vai montar um projeto com este método. Converse com o dono em linguagem simples. Uma rodada de perguntas, com sugestão em cada uma, vale mais que um interrogatório.

## 1. Perguntar

1. **Objetivo.** Que problema real o projeto resolve? Como a pessoa saberia que deu certo?
2. **Quem usa.** Só você, a família, clientes, público? No celular, no computador ou nos dois?
3. **Dados.** Que informação guarda? Quem pode ver o quê? (É o limite de dados, a regra de segurança mais importante.)
4. **O que não é.** O que parece fazer parte, mas não faz?
5. **Tecnologia.** Alguma preferência ou algo que queira aprender? Sem preferência, sugira a opção mais simples que atende.
6. **Custo.** Quanto pode gastar por mês em produção?
7. **Primeira entrega.** Qual a menor versão que já seria útil?
8. **Atualizações.** Quer receber as melhorias do método automaticamente? (Sugestão: sim.)

Se a resposta de uma pergunta já estiver no pedido, não pergunte de novo.

## 2. Preparar

Repositório novo, criado a partir do modelo ("Use this template"), na pasta dele:

```text
node scripts/iniciar.mjs --projeto "<nome>" --dono "<nome>" --repositorio <dono/repo>
```

Projeto que já existe, a partir de uma cópia do modelo:

```text
node scripts/iniciar.mjs --destino <pasta do projeto> --projeto "<nome>" --dono "<nome>" --repositorio <dono/repo>
```

Opções: `--kit <nome>` usa um dos kits de `kits/`; `--integracao develop` separa integração de produção; `--atualizar não` desliga as atualizações. Arquivo que já existe no projeto não é sobrescrito, e o script lista os que ficaram para você conciliar.

Sugira `develop` se o merge na principal for publicar em produção, ou se o dono quiser que o modo autônomo siga pela fila sem esperar cada merge (`merge_na_integracao`, em `modo-autonomo.md`). Senão, uma branch basta.

## 3. Escrever

Com as respostas, preencha, apagando as instruções entre colchetes:

1. `docs/visao-do-produto.md`: objetivo, princípios, limites, e o roadmap com as primeiras features. Detalhe só as próximas três ou quatro.
2. `docs/arquitetura.md`: tecnologia, limite de dados, onde roda, custo máximo.
3. `docs/regras-de-tela.md`, se houver tela.
4. `metodo.config.json`: `limite_de_dados` e `comandos`. Os comandos podem esperar a primeira feature, mas o modo autônomo não liga sem eles.

A primeira feature costuma ser a base: projeto rodando no computador, um teste e o CI.

Mostre ao dono um resumo de uma tela e ajuste antes de seguir.

## 4. Ligar ao modelo

1. Commit em uma branch `docs/inicio`, push e PR.
2. Se o dono quiser as atualizações, abra um PR no repositório modelo acrescentando `"<dono/repo>"` em `projetos.json`. Lembre-o de incluir o repo novo na chave de acesso (README do modelo). O merge desse PR vem por último: a configuração é lida da branch padrão do projeto, então, com integração separada, o PR de início precisa ter chegado também à principal.
3. Se for usar um projeto do Claude como PM e revisor, entregue o texto de `instrucoes-projeto-claude.md` já preenchido, para colar.

Depois do merge, a primeira feature segue o `fluxo.md`.
