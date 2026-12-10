# Implementation Plan: Authentication Foundation

**Branch**: `spec/002-authentication-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-008 registradas no Grill.

## Summary

Implementar a fundação mínima de autenticação do Oraculum usando email e senha, PostgreSQL, hash seguro de senha e JWT. Após login válido, o backend emitirá um JWT com validade de 4 horas em cookie HttpOnly. O backend protegirá as rotas da feature por validação do token. A solução fornecerá uma operação técnica obrigatória que instruirá o navegador a expirar o cookie, sem logout server-side stateful, revogação ou invalidação dos JWTs emitidos.

## Technical Context

**Language/Version**: Java 21 no backend; React, Vite e TypeScript no frontend; PostgreSQL 17.

**Primary Dependencies**: Spring Boot, Spring Security, persistência JDBC ou JPA disponível no ecossistema Spring, biblioteca JWT compatível, BCrypt ou algoritmo equivalente de hash seguro de senha, React e Vite.

**Storage**: PostgreSQL existente da Feature 001; tabela mínima de usuários com identificador, email único normalizado, hash da senha e data de criação.

**Testing**: Testes focados em registro, duplicidade de email, validação de senha, login válido e inválido, emissão do cookie, validação de rotas protegidas, expiração natural do JWT, expiração técnica do cookie e persistência após reinício.

**Target Platform**: Ambiente local Windows 11 com Docker Compose, frontend, backend e PostgreSQL; arquitetura compatível com os componentes existentes.

**Project Type**: Aplicação web com frontend React, API REST Spring Boot e banco PostgreSQL.

**Performance Goals**: Não há metas de throughput ou latência nesta feature. O objetivo é um fluxo funcional pequeno e verificável.

**Constraints**: JWT válido por 4 horas; cookie HttpOnly sem localStorage; senha com mínimo de 8 caracteres, uma maiúscula, um número e um símbolo; nenhum refresh token, revogação, papel, perfil, família ou integração externa; implementação limitada ao ambiente local da Feature 001.

**Scale/Scope**: Poucas operações de autenticação e uma rota protegida demonstrativa; sem serviços adicionais e sem antecipação de módulos futuros.

## Constitution Check

*Gate avaliado contra `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e a governança atual.*

- **Simplicidade**: PASS. A solução contém somente registro, login, JWT, usuário persistido, rota protegida e expiração técnica do cookie.
- **Evitar funcionalidade futura**: PASS. Famílias, perfis, papéis, MFA, recuperação de senha, refresh tokens e integrações externas estão fora do escopo.
- **Reutilização**: PASS. A feature reutiliza React, Vite, Spring Boot e PostgreSQL definidos pela arquitetura inicial.
- **Segurança mínima**: PASS. Hash seguro de senha, cookie HttpOnly, validação de JWT e resposta coerente para falha de login são requisitos explícitos.
- **Fonte de verdade**: PASS. O plano segue spec, grill e solution sem criar ADR ou alterar arquitetura existente.
- **Governança de branch**: PASS. Todo o trabalho deste plano permanece na branch `spec/*` e não cria código ou testes de implementação.
- **Custo e infraestrutura**: PASS. Não há serviço remoto, novo container ou integração com AWS nesta feature.

## Research Summary (Phase 0)

A solução não depende de novas decisões externas. Os pontos críticos já foram resolvidos no Grill e documentados em `solutions.md`.

- **Identidade**: única por email normalizado e persistida no PostgreSQL.
- **Senha**: hash seguro com salt, nunca texto puro.
- **JWT**: emitido após login válido e válido por 4 horas.
- **Transportação**: cookie HttpOnly; sem localStorage ou estado JavaScript com o token.
- **Proteção**: toda rota protegida da feature valida assinatura, estrutura, expiração e identidade mínima do token.
- **Expiração técnica**: operação obrigatória do backend responde instruindo o navegador a expirar o cookie.
- **Sem revogação**: expirar o cookie não mantém estado server-side, não invalida nem revoga JWT já emitido e não transforma a operação em logout stateful.
- **Falha de login**: email inexistente e senha incorreta devem produzir resposta coerente.
- **Alternativa considerada**: armazenamento em localStorage foi rejeitado por ampliar exposição do token ao JavaScript.
- **Alternativa considerada**: sessão server-side ou blacklist de token foi rejeitada por não ser necessária e aumentar o escopo.
- **Alternativa considerada**: refresh token foi rejeitado por estar fora da fundação solicitada.

## Phase 1 Design

### Data Model

**Usuário**:

- Identificador único.
- Email normalizado e único.
- Hash seguro da senha.
- Data de criação.

Nenhum campo de perfil, papel, família, membro, status de conta ou recuperação será incluído. A unicidade do email deve ser imposta tanto pela validação da aplicação quanto pela restrição única no banco para lidar com registros concorrentes.

**JWT**:

- Identificador mínimo do usuário.
- Dados temporais exigidos pelo formato.
- Validade de 4 horas.
- Sem senha, hash, perfil, papel ou dados familiares.

**Normalização de email**:

- Aplicar `trim()` antes da validação e persistência.
- Converter o resultado para lowercase.
- Não remover espaços internos no valor normalizado.

### Interface Contract

- **Registro**:
  - Entrada: email e senha.
  - Resultado válido: conta criada e persistida.
  - Email duplicado ou senha fora da política: rejeição sem confirmar a criação.
- **Login**:
  - Entrada: email e senha.
  - Resultado válido: JWT emitido e entregue em cookie HttpOnly.
  - Resultado inválido: resposta coerente para email inexistente ou senha incorreta, sem confirmar qual condição ocorreu.
- **Rota protegida demonstrativa**:
  - Exige cookie JWT válido.
  - Token ausente, malformado, inválido ou expirado: acesso rejeitado sem detalhes internos.
  - Token válido: permite apenas a operação protegida mínima da feature.
- **Expiração técnica do cookie**:
  - Opera de forma stateless e instruirá o navegador a expirar o cookie JWT.
  - Não mantém estado de sessão no servidor.
  - Não revoga nem invalida JWT já emitido.

**Superfície mínima da API**:

- `POST /auth/register`: cria a conta mínima.
- `POST /auth/login`: autentica credenciais e entrega o JWT em cookie HttpOnly.
- `POST /auth/expire-cookie`: instrui o navegador a expirar o cookie JWT sem revogação server-side.
- `GET /auth/me`: rota protegida mínima que confirma a identidade autenticada pelo JWT.

Os payloads de entrada e saída permanecem parte do detalhamento de implementação, mas os endpoints e seus verbos estão congelados neste plano.

### Quickstart Validation

1. Iniciar o ambiente local existente da Feature 001.
2. Registrar uma pessoa usuária com email novo e senha que atende à política definida.
3. Confirmar que a conta persiste após reiniciar o backend ou os serviços que preservam o volume PostgreSQL.
4. Tentar registrar o mesmo email e confirmar que não cria conta duplicada.
5. Efetuar login com credenciais válidas e confirmar recebimento de cookie HttpOnly contendo JWT.
6. Consultar a rota protegida com o cookie válido e confirmar acesso permitido.
7. Consultar a rota protegida sem cookie e confirmar acesso rejeitado.
8. Consultar com JWT inválido ou expirado e confirmar acesso rejeitado.
9. Solicitar a operação técnica de expiração do cookie e confirmar que o navegador deixa de enviá-lo.
10. Confirmar que um novo login válido gera novo cookie e que a expiração anterior não criou revogação server-side.
11. Confirmar que a interface não usa localStorage para o JWT e que não existem telas ou APIs de perfil, papel, família ou recuperação de senha.

## Project Structure

Os arquivos desta feature deverão seguir a organização já existente:

```text
backend/
├── pom.xml
├── src/main/java/
└── src/main/resources/

frontend/
├── package.json
├── src/
└── vite.config.ts

compose.yaml

docs/
└── local-development.md

specs/002-authentication-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Repositório web único com backend Spring Boot, frontend React/Vite e PostgreSQL já existente. A feature não adicionará diretórios de domínio ou serviços auxiliares além do necessário à implementação da autenticação.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS. Nenhum refresh token, sessão de logout ou serviço de revogação foi incorporado ao plano.
- **Decisões arquiteturais existentes**: PASS. React, Vite, Spring Boot e PostgreSQL permanecem alinhados à ADR-001 e à visão arquitetural.
- **Escopo incremental**: PASS. O plano cobre apenas identidade mínima e proteção de rota.
- **Segurança**: PASS. Hash seguro, cookie HttpOnly, resposta coerente de login e validação do JWT foram preservados.
- **Governança**: PASS. Este é um artefato de planejamento na branch `spec/*`; não contém implementação.

## Complexity Tracking

Não há violações da constituição que exijam justificativa. O plano não cria abstrações de sessão, revogação, papéis ou famílias. A única operação adicional além de registro, login e rota protegida é a expiração técnica obrigatória do cookie JWT.
