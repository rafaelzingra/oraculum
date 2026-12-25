# 🔮 Oraculum

> Organizando a vida da família, uma decisão por vez.

**Oraculum** é uma plataforma de organização familiar focada em planejamento, controle doméstico, histórico de consumo e inteligência baseada nos hábitos da família.

Além de um produto real, o projeto também funciona como um laboratório prático de:

- Specification Driven Development (SDD)
- Agentes de IA
- Arquitetura de Software
- Engenharia de Software
- DevOps
- Cloud
- Automação
- Qualidade de Software

O objetivo é construir um produto utilizável seguindo processos profissionais de engenharia, arquitetura, validação e governança.

---

# 🎯 Visão

O objetivo do Oraculum é centralizar as informações mais importantes do cotidiano familiar em um único lugar.

O que o app já faz:

- 📊 **Painel** com os próximos compromissos, a lista de compras, os produtos acabando e o gasto do mês
- 📅 **Calendário da família** no Google Calendar: criar, editar e excluir compromissos, com aniversários, feriados e lembretes de contas
- 🛒 **Lista de compras** única da família, com itens fixos e sugestões a partir do que ela costuma comprar
- 🧾 **Registro de compras** à mão ou pelo QR Code do cupom fiscal (NFC-e de SP), com cadastro automático dos produtos
- 🏠 **Despensa** estimada a partir das compras
- 📈 **Análises** de gastos por mês, categoria e mercado
- 🍳 **Receitas** com o que há na despensa, com busca por nome ou ingrediente
- 🔔 **Avisos** no app sobre compromissos, contas, lista e estoque baixo
- 👨‍👩‍👧 **Família** com membros e convite para outro usuário

A interface é pensada primeiro para o celular, em português ou inglês, com tema claro e escuro.

---

# 🧠 Diferenciais do Projeto

O desenvolvimento não acontece diretamente no código.

O projeto segue uma abordagem de **Specification Driven Development (SDD)** apoiada por agentes especializados.

Cada funcionalidade percorre obrigatoriamente o fluxo:

```text
Product Vision
↓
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
Implementation
↓
Validation
```

Esse processo reduz ambiguidades, melhora a rastreabilidade das decisões e ajuda a preservar a qualidade arquitetural conforme o sistema cresce.

---

# 🚧 Status Atual

O app está em produção na AWS, em uso pela família, e segue evoluindo.

O uso é pessoal: só os e-mails de uma lista de acesso conseguem se cadastrar ou entrar. Para experimentar, rode o projeto [localmente](#-desenvolvimento-local).

O roadmap e o status de cada feature ficam somente no [documento de visão do produto](docs/visao-do-produto.md#product-roadmap).

---

# 🏗️ Arquitetura

## Frontend

- React
- TypeScript
- Vite
- Playwright nos testes de tela

## Backend

- Java 21
- Spring Boot 4
- Spring Security
- Spring JDBC

## Banco de Dados

- PostgreSQL 17 no ambiente local e Neon em produção
- Migrations com Flyway

## Autenticação

- JWT
- Cookie HttpOnly
- Google Login
- Logout que invalida a sessão no servidor

## Infraestrutura

- AWS serverless: S3 e CloudFront para o frontend, Lambda com SnapStart para o backend
- Terraform
- Teto de custo de R$ 5 por mês

Decisões em [ADR-002](docs/adr/ADR-002-serverless-low-cost-hosting.md) e operação em [`docs/aws-infrastructure.md`](docs/aws-infrastructure.md).

## CI/CD

- GitHub Actions, com os gates escolhidos pela área alterada
- Deploy automático das áreas alteradas no merge para a `main`, que só recebe PR da `develop`
- Backup semanal do banco

## Estrutura do repositório

| Pasta | Conteúdo |
|---|---|
| `frontend/` | Aplicação React e testes Playwright |
| `backend/` | API Spring Boot e migrations |
| `infra/` | Terraform da AWS |
| `specs/` | Documentos de cada feature |
| `metodo/` | Método de trabalho com agentes, igual em todos os projetos ([Omphalos](https://github.com/rafaelzingra/omphalos)) |
| `docs/` | Produto, arquitetura e guias |
| `scripts/` | Testes locais, CI e deploy |

---

# 🤖 Agentes de IA

O projeto usa agentes de IA no fluxo SDD: um que escreve os documentos e implementa e outros que revisam, com o merge do Rafael como aprovação final. Há também um modo autônomo opcional, em que PM, Arquiteto, Dev e Revisor levam uma feature do roadmap até o PR sozinhos.

Papéis e quando cada um entra: [`metodo/papeis.md`](metodo/papeis.md).

Nenhum agente aprova o próprio trabalho.

---

# 📚 Governança

O projeto possui documentação formal para manter consistência entre produto, arquitetura e implementação.

O ponto de entrada é o [método](metodo/README.md), que define como o trabalho é feito. Ele vem do repositório [Omphalos](https://github.com/rafaelzingra/omphalos) e não é editado aqui. O que é próprio do Oraculum:

- [Visão do produto](docs/visao-do-produto.md) e [features concluídas](docs/visao-concluidas.md)
- [Arquitetura](docs/arquitetura.md) e [ADRs](docs/adr/)
- [Regras de tela](docs/regras-de-tela.md)
- [Configuração do método](metodo.config.json)

---

# ✅ Qualidade

Toda feature deve entregar:

- implementação funcional
- testes automatizados
- cenários Playwright quando aplicável
- validação dos Quality Gates
- documentação atualizada quando necessário

O projeto prioriza:

- simplicidade
- rastreabilidade
- validação automatizada
- evolução incremental

---

# 📚 Objetivos de Aprendizado

Este projeto existe para aprender na prática:

- Specification Driven Development
- Arquitetura de Software
- Domain-Driven Design
- Agentes de IA
- AWS
- Terraform
- GitHub Actions
- Docker
- CI/CD
- DevOps

---

# ⚠️ Princípio Fundamental

> Fazer apenas o necessário agora, mantendo espaço para evoluir depois.

O projeto evita abstrações prematuras, feature creep e complexidade sem justificativa.

Soluções simples são preferidas a soluções sofisticadas.

Toda complexidade deve ser sustentada por um requisito real.

---

# 🚀 Desenvolvimento Local

Com o Docker Desktop aberto, na raiz do repositório:

```powershell
docker compose up --build
```

O comando sobe o PostgreSQL, aplica as migrations e inicia o backend e o frontend, que fica em http://localhost:5173.

Para rodar os testes (pede também Java 21 e Node):

```powershell
node scripts/dev/test.mjs
```

Pré-requisitos, configuração e solução de problemas em [`docs/local-development.md`](docs/local-development.md).
