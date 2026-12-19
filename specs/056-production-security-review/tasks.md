# Tasks: Production Security Review

**Input**: Documentos em `specs/056-production-security-review/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/056-production-security-review`, criada a partir da `spec/056-production-security-review` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há credencial nem conta nova.

## Phase 1: Revisão (US1)

- [x] T001 [US1] **Isolamento**: teste de integração parametrizado com duas famílias e teste de cobertura dos mapeamentos ([Solutions, Teste de isolamento](solutions.md#teste-de-isolamento)); itens 1 e 2 ([Método](solutions.md#método-por-item)).
- [x] T002 [US1] **Acesso e sessão**: itens 3, 4, 5 e 7 (lista de acesso por todos os caminhos, JWT e cookie, limite de tentativas, `OriginSecretFilter`), com testes para o que for coberto por código.
- [x] T003 [US1] **Rede e infraestrutura**: itens 6 e 10 (sondagem de cabeçalhos e CORS conforme os [limites](solutions.md#limites-das-sondagens-em-produção), leitura do Terraform) e ZAP baseline passivo.
- [x] T004 [US1] **Segredos, logs e dependências**: itens 8, 9 e 11 (gitleaks, bundle, grep de logs, `npm audit` e OSV-Scanner).
- [x] T005 [US1] **Relatório**: `security-review.md` no [formato](solutions.md#formato-do-relatório), com a seção "Precisa do Rafael", revisado para não conter segredo nem dado pessoal.

## Phase 2: Correções (US2)

- [x] T006 [US2] **Críticos e altos**: uma correção por achado, cada uma com teste que falha antes e passa depois ([Correções](solutions.md#correções)); atualizar o estado no relatório. Sem achado desse nível, registrar isso no relatório.

## Phase 3: Fechamento

- [ ] T007 **Gates**: suíte do backend, `tsc`, lint e Playwright verdes; conferir SC-001 a SC-003.

## Dependências

T001 a T004 podem ser feitas em qualquer ordem; T005 depois delas; T006 depois de T005; T007 por último.
