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