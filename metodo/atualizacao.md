# Atualização do método

O método melhora em um lugar só, o repositório modelo, e chega aos projetos por pull request.

```text
projeto percebe a melhoria → PR no modelo → dono faz o merge → PR em cada projeto com a chave ligada
```

## Diretiva para os agentes

Quando, durante o trabalho, uma regra do método precisar mudar (o dono pediu, uma retrospectiva mostrou, um documento se contradiz), **proponha a mudança ao modelo**. Não deixe a mudança só no projeto.

1. Confirme que serve para qualquer projeto. Se só vale para este, ela vai para `docs/` ou `metodo.config.json`, e não para cá.
2. Edite os arquivos em `metodo/`, sem mexer em `VERSAO` nem em `MUDANCAS.md`.
3. Rode `node metodo/scripts/propor.mjs "<o que muda e por quê>"`. Ele confere que não há nome, repo ou e-mail do projeto no texto, sobe o número da versão e abre o PR no modelo.
4. Desfaça a edição local: `git restore metodo` e `git clean -fd metodo`. A mudança volta pela atualização, depois do merge.
5. Avise o dono com o link do PR.

Agente do modo autônomo não propõe: anota a sugestão em "Precisa do dono" no resultado da feature.

Tamanho da versão: o padrão sobe o último número. Use `--menor` quando houver regra ou recurso novo, e `--maior` quando o projeto precisar fazer algo para continuar funcionando (com a linha `Ação no projeto:`, pela opção `--acao "<texto>"`).

## Chave de cada projeto

No `metodo.config.json`:

```json
"atualizar_metodo": "sim"
```

Com `"não"`, o projeto não recebe PR automático. Ele ainda pode se atualizar quando quiser, pelo comando abaixo. A chave só vale depois de mergeada na branch padrão do projeto; numa integração separada, só depois do lançamento para a principal.

## Atualizar à mão

```text
node metodo/scripts/atualizar.mjs            abre o PR de atualização, se houver versão nova
node metodo/scripts/atualizar.mjs --conferir só diz se há versão nova
```

A atualização troca apenas a pasta `metodo/`. Nada de `docs/`, `specs/`, código ou configuração é tocado.

Se alguém tiver mudado `metodo/` dentro do projeto, a atualização para e avisa, para não apagar a mudança. Proponha a mudança ao modelo ou desfaça-a.
