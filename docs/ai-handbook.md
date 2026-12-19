# Oraculum AI Handbook

## Purpose

Ponto de entrada obrigatório para qualquer agente no Oraculum. Este documento traz só o que não está em outro lugar e aponta para o resto: leia os outros documentos apenas quando a tarefa precisar deles (`docs/context-policy.md`).

Missão do projeto: construir um produto real seguindo processos profissionais e, com ele, aprender na prática SDD, agentes de IA, engenharia e arquitetura de software, AWS, Terraform, GitHub Actions e CI/CD.

---

# Document Precedence

Em caso de conflito, vale esta ordem:

1. AI Handbook
2. Project Constitution
3. Workflow
4. Product Vision
5. Architecture Decision Records (ADR)
6. Architecture Vision
7. Feature Documents (spec.md, grill.md, solutions.md, plan.md, tasks.md)

---

# Core Documents

| Documento | Define |
|---|---|
| `docs/project-constitution.md` | Missão, princípios e objetivos permanentes |
| `docs/workflow.md` | Processo oficial, paradas para revisão, branches (`spec/*` só documentação, `feat/*` implementação) e modo autônomo |
| `docs/product-vision.md` | Visão de produto, roadmap oficial, prioridades e a tabela de status das features (única fonte de status) |
| `docs/context-policy.md` | Leitura mínima, consumo de tokens e princípios de trabalho |
| `docs/architecture-vision.md` e `docs/adr/` | Arquitetura oficial e decisões arquiteturais permanentes |
| `docs/ui-guidelines.md` | Padrões de tela, celular, contraste, tema e idioma |
| `docs/agents/` | Papéis dos agentes e quando cada um entra |

---

# Product Alignment Rules

Toda feature é rastreável a uma necessidade do Product Vision e segue o fluxo `Product Vision → Spec → Grill → Solutions → Plan → Tasks → Implementation → Validation` (`docs/workflow.md`).

Nenhuma feature pode contradizer o Product Vision, ADRs aprovadas ou a Architecture Vision, introduzir feature creep ou alterar prioridades já estabelecidas sem aprovação explícita do Rafael.

---

# Current Architecture

- Frontend: React, TypeScript, Vite.
- Backend: Java 21, Spring Boot, Spring Security, Spring JDBC (sem JPA).
- Banco: PostgreSQL, com migrations versionadas (Feature 022).
- Autenticação: JWT em cookie HttpOnly.
- Produção: AWS `us-east-1` serverless (S3 + CloudFront, Lambda com SnapStart via Function URL) e Neon Free, conforme `docs/adr/ADR-002-serverless-low-cost-hosting.md`. Desenvolvimento local.

---

# Architectural Decisions

As decisões abaixo são oficiais e só mudam com ADR aprovada.

## Family Boundary

Family é o principal boundary de segurança do sistema. Todo dado operacional pertence a uma família. Nenhum usuário pode acessar informações de outra família.

## Family Members

Family Members não têm conta própria: representam pessoas da família. Apenas usuários autenticados administram Family Members.

## Federated Authentication

A única autenticação federada é o Google Login. Microsoft Login está fora do roadmap.

## Access Allowlist

O app é de uso pessoal: só e-mails da lista `ALLOWED_EMAILS` (secret do GitHub Actions, levado à Lambda pelo Terraform) podem se cadastrar ou entrar, por login local ou Google. Os e-mails da lista nunca entram no repositório, que é público.

## Calendar Integration

A única integração de calendário é o Google Calendar. Outlook Calendar está fora do roadmap.

## Session Model

JWT é a representação oficial da sessão da aplicação.

---

# Feature Scope Discipline

Cada documento da feature tem uma responsabilidade e não assume a de outro:

- **Spec:** O QUE será construído. É a fonte oficial das decisões de produto.
- **Grill:** o que precisa ser esclarecido.
- **Solutions:** COMO será construído.
- **Plan:** estratégia de execução.
- **Tasks:** trabalho executável.
- **Implementation:** código e artefatos finais.

A feature produz só esses cinco artefatos (mais o `review-notes.md` do `docs/workflow.md` e os prints do PR). Artefato adicional, só com justificativa explícita e documentada. Quando uma decisão já está registrada num documento, os demais a referenciam em vez de reescrevê-la.

## Grill

Identifica ambiguidades, riscos e perguntas relevantes. Depois de resolvido, registra as decisões de forma concisa e aponta para a fonte oficial correspondente.

Perguntas obrigatórias (todo Grill responde, mesmo que a resposta seja "nenhuma"):

1. **Dependências reais**: cada dependência citada no Product Vision já está entregue? Se não estiver, a feature precisa ser implementável sem ela, ou a dependência é real e a feature espera.
2. **Insumos externos** (dados reais, credenciais, contas, fixtures): quem fornece e até quando. Insumo sem dono e sem prazo não pode virar critério de conclusão de task.

## Solutions

Decisões técnicas, alternativas consideradas e justificativas arquiteturais. Não copia regras de negócio da Spec.

Solutions é o único lugar do contrato de API (endpoints, payloads, códigos de resposta). A Interface da Spec descreve só o comportamento visível; Plan e Tasks citam a seção de Solutions em vez de reescrever o contrato.

## Plan

Estratégia de execução, integração entre componentes, validação e riscos técnicos. Não repete contratos, regras de negócio e definições da Spec ou do Solutions: referencia.

## Tasks

Entregas executáveis, agrupadas por capacidade entregue. Preferir "implementar backend da US", "implementar frontend da US", "validar US". Evitar tarefas administrativas, de mera confirmação, de reexecução sem resultado novo e fragmentação excessiva.

## Documentation Principle

Criar documentação só quando ela adicionar informação nova. Documento não existe para repetir o que já foi aprovado em outro artefato.

---

# Testing Strategy

A partir da Feature 004, toda feature tem testes automatizados compatíveis com o comportamento implementado. Os testes podem ser escritos antes ou depois da implementação: a ordem não é critério de aceitação. Para domínio, segurança, persistência, concorrência, integração e regressão, recomenda-se escrevê-los cedo.

- Backend: testes de unidade, de serviço e de integração.
- Frontend: testes de componente ou de função pura e Playwright.

Regra de negócio e cálculo ficam em teste de unidade do backend ou em teste de função pura do frontend (sem `page`, como `insights.spec.ts`), que não abre navegador.

Execução local (`docs/context-policy.md`, Rule 5): durante o trabalho, rode só os testes afetados (`node scripts/dev/test.mjs backend -- -Dtest=<Classe>` ou `node scripts/dev/test.mjs e2e -- tests/<arquivo>.spec.ts`). A suíte completa (`node scripts/dev/test.mjs`) roda uma vez, no fim, depois da última mudança de código, e não se repete sem arquivo alterado. Revisores não rodam a suíte completa: confirmam um achado com um teste específico.

# Playwright Requirements

Playwright é o teste mais caro do projeto: cobre só o caminho feliz de cada fluxo.

Toda feature com interação de usuário entrega no máximo:

- 1 ou 2 cenários de tela por fluxo principal (backend simulado com `page.route`)
- 1 cenário `*-integration.spec.ts` contra o backend real, quando a feature grava dados

Não escrever em Playwright, salvo pedido explícito na spec ou bug que já aconteceu:

- resposta perdida ou resultado desconhecido (sem repetir, recarrega o estado)
- falha de carga diferente de lista vazia, sessão expirada, 401/403
- clique duplo ou envio sobreposto enquanto salva
- validação de campo, normalização e limites (ficam no backend ou em função pura)
- 44 px, rolagem horizontal e 360 px de cada tela (já cobertos por `mobile-experience.spec.ts`)

---

# Quality Gates

Os gates oficiais são: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless.

Cada Pull Request e cada atualização de `develop` executa somente os gates que fazem sentido para as áreas alteradas:

| Alteração | Gates executados |
|-----------|------------------|
| Somente documentação (`*.md` fora de `frontend/src`, `backend/src` e `.github/workflows`) | Validação documental |
| `frontend/**` (com ou sem documentação) | Frontend Build, ESLint, auditoria de dependências e Playwright (só no PR para a `main`) |
| `backend/**` (com ou sem documentação) | Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests e Playwright (só no PR para a `main`) |
| Frontend e backend juntos, CI (`.github/workflows`, `scripts/ci`), infraestrutura da raiz (`compose.yaml`) ou qualquer caminho não reconhecido | Todos os gates |

Documentação nunca dispara Playwright nem testes de integração.

Playwright roda só no PR para a `main` (vindo da `develop`), quando a alteração inclui frontend ou backend. Nos PRs para a `develop` e nos pushes na `develop` ele não roda; por isso a suíte completa local (que inclui o Playwright) continua obrigatória antes do PR de feature.

A classificação considera todas as alterações da revisão. Caminhos não reconhecidos, links simbólicos, submódulos e classificação incompleta ou incerta executam todos os gates. A regra é aplicada por `scripts/ci/classify-changes.mjs`, lido da revisão base.

Dependabot deve permanecer habilitado.

## CI remoto

Fora do modo autônomo, o agente não fica parado esperando GitHub Actions, Dependabot, CodeQL ou checks do PR: registra a execução e segue. No modo autônomo, o orquestrador espera os checks do PR que ele abriu, porque CI verde é o critério de pronto da feature (`docs/workflow.md`, Modo autônomo).

---

# Merge Blocking Rules

O merge é bloqueado quando uma validação obrigatória aplicável falhar: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle, Spotless, vulnerabilidade crítica ou vulnerabilidade alta não aprovada.

O repositório é público. Enquanto não houver branch protection ativa, o bloqueio é por processo: PR com gate obrigatório falhando não é mergeado.

---

# Definition of Done

Uma feature não está concluída quando funciona só manualmente, não tem testes automatizados correspondentes ou não tem cenário Playwright do caminho feliz dos fluxos principais.

Toda feature entrega: implementação, testes automatizados, Playwright quando aplicável, Quality Gates aprovados e documentação atualizada quando necessário.

---

# AI Agent Restriction

Quem criou a spec, o plan, as tasks, o código ou o Pull Request não aprova o próprio trabalho. A revisão é feita por um revisor independente, e o merge do Rafael é a aprovação final.

Os documentos da spec são entregues para revisão por commit e push, e os recados do revisor ficam em `specs/<feature-id>-<feature-name>/review-notes.md`. O merge só acontece com a última entrada respondida pelo revisor com `Status: PASS` (`docs/workflow.md`, Paradas para revisão).

---

# Pull Request Template

Descrições genéricas ("Fix bug", "Update code", "Implement feature") são proibidas. Todo PR segue estas seções:

## Summary

Problema, objetivo e motivação da mudança.

## Changes Implemented

Alterações realizadas.

## Scope Verification

O que ficou explicitamente fora do escopo.

## Validation

Como validar manualmente.

## Automated Validation

Resultado de Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless.

## Screenshots

Obrigatório só em PR de feature nova ou com alteração de tela (PR de docs ou instruções não leva): prints das telas novas ou alteradas em viewport de celular (podem ser os screenshots do Playwright). Salvar em `specs/<feature-id>-<feature-name>/screenshots/` e mostrar cada print como imagem no corpo do PR, para revisão pelo GitHub no celular: `![<tela>](https://github.com/<dono>/<repo>/blob/<sha>/specs/<feature-id>-<feature-name>/screenshots/<arquivo>.png?raw=true)`, com o SHA do commit que contém o print (não o nome da branch, que some depois do merge). Caminho ou link de texto para o arquivo não conta.

## Risks

Limitações conhecidas.

## Related Feature

```text
Feature:
Spec:
Tasks:
```

---

# Commit Message Standard

Formato obrigatório: `<type>: <description>`, com os tipos `feat`, `fix`, `refactor`, `docs`, `test` e `chore` (exemplos: `feat: implement family creation`, `docs: update product vision`).

Cada commit representa uma única mudança lógica. Evitar combinar frontend e backend sem relação direta, refactor e feature, documentação e comportamento.

Na implementação, fazer um commit ao concluir cada task, citando o ID da task (exemplo: `feat: implementar backend da US1 (T001)`). O push pode ficar para o fim.
