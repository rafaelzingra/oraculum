# Commits e pull requests

## Commits

`<tipo>: <descrição>`, com os tipos `feat`, `fix`, `refactor`, `docs`, `test` e `chore`. Uma mudança lógica por commit. Na implementação, um commit por task, com o ID: `feat: cadastro de produto (T001)`.

## Pull request

Título no mesmo formato. Nada de "ajustes" ou "correções". O corpo tem estas seções, e as que não se aplicam saem:

- **Resumo:** problema, objetivo e o que muda para quem usa.
- **O que mudou**
- **Fora do escopo**
- **Como validar à mão**
- **Testes:** o que rodou e o resultado. Se algo não rodou, diga.
- **Telas:** só quando alguma mudou.
- **Riscos e limitações**
- **Feature:** ID e link da spec.

### Prints

Em tamanho de celular e, se o layout mudar, de computador. Salve em `specs/<id>-<nome>/screenshots/` e mostre a imagem no corpo do PR, para dar para revisar pelo celular:

```text
![<tela>](https://github.com/<dono>/<repo>/blob/<hash do commit>/specs/<id>-<nome>/screenshots/<arquivo>.png?raw=true)
```

Use o hash do commit, não o nome da branch, que some depois do merge.

## O que nunca vai para o repositório

Senha, chave, token, dado pessoal real, e-mail de usuário. Exemplos e dados de teste são inventados. Segredo fica no GitHub Actions ou no serviço de segredos da nuvem.
