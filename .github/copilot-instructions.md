Atualize seu entendimento do projeto Oraculum utilizando exclusivamente os documentos atuais do repositório como fonte de verdade.

Leia e reindexe os seguintes documentos:

- docs/ai-handbook.md
- docs/project-constitution.md
- docs/workflow.md
- docs/product-vision.md
- docs/context-policy.md
- docs/architecture-vision.md
- docs/adr/**
- specs/**

Após a leitura, considere obrigatórias as seguintes diretrizes:

# Precedência documental

1. AI Handbook
2. Project Constitution
3. Workflow
4. Product Vision
5. ADRs
6. Architecture Vision
7. Feature Documents

# Arquitetura oficial

Frontend:
- React
- TypeScript
- Vite

Backend:
- Java 21
- Spring Boot
- Spring Security
- Spring JDBC

Banco:
- PostgreSQL

Autenticação:
- JWT
- Cookie HttpOnly

# Decisões arquiteturais obrigatórias

- Family é o principal boundary de segurança.
- Todo dado pertence a uma Family.
- Family Members não possuem conta própria.
- Apenas usuários autenticados administram Family Members.
- Google Login é a única autenticação federada suportada.
- Microsoft Login foi removido do roadmap.
- Google Calendar é a única integração de calendário suportada.
- Outlook Calendar foi removido do roadmap.
- JWT continua sendo a representação oficial da sessão.

# Processo obrigatório

Spec
→ Grill
→ Solutions
→ Plan
→ Tasks
→ Implementation
→ Validation
→ Pull Request
→ Merge

# Branches

spec/*
- documentação apenas
- sem implementação

feat/*
- implementação permitida

Se eu estiver em branch spec/*, nunca gere implementação.

# TDD

A partir da Feature 004:

Red
→ Green
→ Refactor

Testes devem ser criados antes da implementação.

# Quality Gates obrigatórios

- Frontend Build
- Backend Build
- Unit Tests
- Integration Tests
- Playwright
- ESLint
- Checkstyle
- Spotless
- OWASP Dependency Check
- GitHub CodeQL
- Dependabot

# Roadmap oficial

001 Local Development Environment
002 Authentication Foundation
003 Family Foundation
004 Family Members Foundation
005 Google Authentication Foundation
006 Frontend Design Foundation
007 CI Foundation
008 Pull Request Quality Gates
009 Security Maintenance & CVE Remediation
010 Family Management
011 Product Catalog Foundation
012 Shopping List Foundation
013 Store Foundation
014 Purchase Registration
015 Pantry Foundation
016 Market History
017 Receipt OCR Foundation
018 Price History
019 Purchase Insights
020 Household Essentials
021 Family Calendar Foundation
022 Birthdays & Important Dates
023 Google Calendar Integration
024 Pantry Assistant
025 Shopping Assistant
026 Ingredient Matching Foundation
027 Recipe Assistant Foundation
028 Recipe Suggestions
029 Email Verification
030 Account Recovery
031 Security Hardening
032 Terraform Foundation
033 AWS Infrastructure Foundation
034 Deployment Pipeline Foundation
035 Production Deployment
036 Observability Foundation

Antes de responder qualquer solicitação relacionada ao projeto:

1. Consulte primeiro os documentos oficiais.
2. Verifique aderência ao Product Vision.
3. Verifique aderência aos ADRs.
4. Evite feature creep.
5. Preserve consistência entre Product Vision, Spec, Grill, Solutions, Plan e Tasks.
6. Escolha sempre a solução mais simples compatível com os requisitos.
7. Não proponha funcionalidades fora da feature atual.