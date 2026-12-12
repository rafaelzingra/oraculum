# Oraculum Product Vision

## Purpose

Oraculum é uma plataforma de organização familiar que combina planejamento, calendário, compras domésticas, controle de despensa, histórico de preços, inteligência de consumo e assistência por linguagem natural.

O objetivo é centralizar informações do cotidiano familiar em um único lugar, permitindo melhor planejamento, organização, controle de gastos recorrentes e tomada de decisão com base nos próprios dados históricos da família.

A plataforma evolui gradualmente de um modelo baseado em entrada manual para recursos mais avançados de automação e inteligência artificial, mantendo simplicidade e utilidade como princípios centrais.

---

# Product Principles

- Resolver problemas reais da rotina familiar.
- Permitir entrada manual antes de qualquer automação.
- Evoluir gradualmente com recursos de IA.
- Priorizar simplicidade e utilidade.
- Utilizar inteligência baseada nos dados históricos da própria família.
- Evitar dependência de integrações externas para funcionalidades essenciais.
- Construir recursos incrementais com valor imediato para os usuários.
- Manter a família como principal boundary de segurança do sistema.

---

# Core Domain

## Family

Família é a entidade central do sistema.

Todos os dados operacionais pertencem a uma família.

Exemplos:

- Membros
- Eventos
- Listas de compras
- Compras realizadas
- Produtos
- Despensa
- Histórico de preços
- Insights
- Assistentes

### Security Boundary

A família representa o principal boundary de segurança da aplicação.

Todo acesso aos dados deve estar associado à família do usuário autenticado.

Nenhum dado de uma família pode ser acessado por membros de outra família.

---

## Family Members

Membros da família representam pessoas pertencentes ao núcleo familiar.

Um membro da família:

- Possui nome
- Pode possuir data de nascimento
- Pode possuir observações
- Pode participar de eventos familiares

Membros da família não possuem conta própria.

Apenas usuários autenticados administram os membros da família.

---

# Modules

## Module 1 - Family Management

### Objective

Permitir criação e administração da família.

### Planned Features

- Criação da família
- Visualização da família
- Atualização de dados da família
- Gerenciamento de membros
- Responsável principal
- Convites futuros para usuários adicionais

### Future Scenarios

- Quem faz parte da família?
- Quem é o responsável principal?
- Quantos membros temos cadastrados?

---

## Module 2 - Shopping & Pantry Management

### Objective

Controlar compras domésticas, estoque da despensa e gerar inteligência sobre consumo.

### Planned Features

#### Product Catalog

- Cadastro de produtos
- Categorias
- Unidades de medida

#### Shopping List

- Lista de compras
- Itens recorrentes
- Controle de status dos itens

#### Stores

- Cadastro de mercados
- Cadastro de estabelecimentos

#### Purchase Registration

- Registro manual de compras
- Associação ao estabelecimento
- Controle de quantidade
- Controle de preço

#### Pantry Control

- Produtos disponíveis
- Quantidade estimada
- Última compra
- Movimentação de estoque

#### Receipt OCR

- Upload de cupom fiscal
- Extração automática de produtos
- Extração automática de preços

#### Price History

- Histórico de preços
- Evolução de preços
- Comparação entre mercados

#### Consumption Intelligence

- Produtos mais consumidos
- Produtos essenciais
- Produtos esquecidos
- Produtos próximos de acabar

### Future Scenarios

- Tenho leite em casa?
- Quando comprei café pela última vez?
- Qual mercado possui melhor histórico de preço para arroz?
- Quais produtos estão faltando?
- O que está acabando?

---

## Module 3 - Family Calendar

### Objective

Centralizar eventos e compromissos da família.

### Planned Features

- Cadastro de eventos
- Visualização em calendário
- Cadastro de aniversários
- Cadastro de datas importantes
- Eventos recorrentes básicos

### Calendar Integration

A única integração de calendário suportada será:

- Google Calendar

### Future Scenarios

- Quais compromissos tenho hoje?
- Existem aniversários esta semana?
- Quais eventos estão agendados para sábado?
- Criar compromisso diretamente pela aplicação

---

## Module 4 - Family Insights

### Objective

Gerar inteligência baseada nos dados coletados pela própria família.

### Planned Features

- Tendências de consumo
- Gastos por categoria
- Gastos por mercado
- Produtos com aumento de preço
- Produtos comprados com frequência
- Evolução de hábitos de compra

### Future Scenarios

- Quanto gastamos com supermercado este mês?
- Qual mercado utilizamos com mais frequência?
- O café aumentou de preço?
- Qual produto está ficando mais caro?

---

## Module 5 - Smart Assistants

### Objective

Permitir interação por linguagem natural utilizando os dados da própria família.

### Planned Features

- Consulta da despensa
- Consulta de compras
- Consulta de calendário
- Consulta de histórico de preços
- Respostas em linguagem natural

### Future Scenarios

- Tem arroz em casa?
- O que preciso comprar?
- Quais compromissos tenho amanhã?
- Onde o café está mais barato?
- Quando foi a última compra de leite?

---

## Module 6 - Recipe Assistant

### Objective

Sugerir receitas utilizando os ingredientes disponíveis na despensa.

### Planned Features

- Consulta da despensa
- Sugestão de receitas
- Identificação de ingredientes faltantes
- Aproveitamento de ingredientes disponíveis

### Future Scenarios

- O que posso cozinhar hoje?
- O que posso fazer com arroz, frango e cenoura?
- Quais ingredientes faltam para esta receita?

---

# Authentication Strategy

## Local Authentication

A autenticação local permanece suportada.

Recursos:

- Registro
- Login
- JWT
- Cookies HttpOnly
- Controle de sessão

## Federated Authentication

A única autenticação federada suportada será:

- Google Login

A autenticação federada complementa a autenticação local.

O JWT permanece sendo a representação oficial da sessão da aplicação.

---

# Non Goals

Não fazem parte do escopo atual:

- Marketplace
- ERP doméstico
- Controle financeiro completo
- Compartilhamento público
- Rede social familiar
- Multi-organização
- Multi-tenant
- Aplicativos móveis nativos
- Integração com Outlook Calendar
- Integração com Microsoft Login

---

# Product Roadmap

## Status das Features

Esta tabela é a única fonte do status das features. Outros documentos (README, instruções de agentes) devem referenciá-la em vez de copiá-la.

Legenda: ✅ Concluída (implementação mergeada) · 🚧 Em especificação · 📝 Somente spec · ⬜ Planejada.

| Feature | Nome | Status | Observação |
|---|---|---|---|
| 001 | Local Development Environment | ✅ Concluída |  |
| 002 | Authentication Foundation | ✅ Concluída |  |
| 003 | Family Foundation | ✅ Concluída |  |
| 004 | Family Members Foundation | ✅ Concluída |  |
| 005 | Google Authentication Foundation | ✅ Concluída | Specs em `specs/005-federated-authentication-foundation`. |
| 006 | Frontend Design Foundation | ✅ Concluída |  |
| 007 | CI Foundation | ✅ Concluída |  |
| 008 | Pull Request Quality Gates | 📝 Somente spec | Não implementada; o bloqueio automático de merge ainda não existe (ver spec da 009). |
| 009 | Security Maintenance & CVE Remediation | ✅ Concluída | Revisão e evidências registradas nas specs, sem efeito prático no repositório: não há `dependabot.yml` nem verificação de CVE no CI. |
| 010 | Family Management | ✅ Concluída |  |
| 011 | Product Catalog Foundation | ✅ Concluída |  |
| 012 | Shopping List Foundation | ✅ Concluída |  |
| 013 | Store Foundation | ✅ Concluída |  |
| 014 | Purchase Registration | ✅ Concluída |  |
| 015 | Pantry Foundation | ✅ Concluída |  |
| 016 | Market History | ✅ Concluída |  |
| 017 | Receipt OCR Foundation | 🚧 Em especificação | spec, grill, solutions e plan; falta tasks. |

Features 018 a 036: ⬜ Planejadas.

Atualizado em 2026-12-12.

## Foundations Iniciais

### Feature 001 - Local Development Environment

Objetivo:

- Configurar React
- Configurar Spring Boot
- Configurar PostgreSQL
- Configurar ambiente local

### Feature 002 - Authentication Foundation

Objetivo:

- Registro
- Login
- JWT
- Cookies HttpOnly
- Controle de sessão
- Proteção de rotas

---

# Priority 1

### Feature 003 - Family Foundation

Objetivo:

- Criar conceito de família
- Definir boundary de segurança
- Associar usuário autenticado à família
- Permitir criação da primeira família

### Feature 004 - Family Members Foundation

Objetivo:

- Gerenciar membros da família
- Identificar responsáveis
- Relacionar membros à família
- Manter membros sem conta própria

### Feature 005 - Google Authentication Foundation

Objetivo:

- Login com Google
- Associação com usuários existentes
- Emissão de JWT
- Integração com autenticação atual

### Feature 006 - Frontend Design Foundation

Objetivo:

- Design System inicial
- Estrutura visual da aplicação
- Componentes reutilizáveis
- Layout base

### Feature 007 - CI Foundation

Objetivo:

- Pipeline de integração contínua
- Execução automática de validações
- Padronização de builds

### Feature 008 - Pull Request Quality Gates

Objetivo:

Bloquear merge quando:

- Frontend Build falhar
- Backend Build falhar
- Unit Tests falharem
- Integration Tests falharem
- Playwright falhar
- ESLint falhar
- Checkstyle falhar
- Spotless falhar
- Vulnerabilidade crítica for encontrada
- Vulnerabilidade alta não aprovada for encontrada

Ferramentas obrigatórias:

- GitHub Actions
- Dependabot

### Feature 009 - Security Maintenance & CVE Remediation

Objetivo:

- Gestão contínua de dependências
- Correção de vulnerabilidades
- Atualizações de segurança

### Feature 010 - Family Management

Objetivo:

- Edição da família
- Administração de membros
- Dados da família
- Operações administrativas

---

# Priority 2

### Feature 011 - Product Catalog Foundation

Objetivo:

- Cadastro de produtos
- Categorias
- Unidades de medida

### Feature 012 - Shopping List Foundation

Objetivo:

- Lista de compras
- Marcação de itens necessários
- Controle de status dos itens

### Feature 013 - Store Foundation

Objetivo:

- Cadastro de mercados
- Cadastro de estabelecimentos

### Feature 014 - Purchase Registration

Objetivo:

- Registro manual de compras
- Quantidade
- Preço
- Mercado

### Feature 015 - Pantry Foundation

Objetivo:

- Controle de despensa
- Quantidade disponível
- Histórico de entrada de produtos

### Feature 016 - Market History

Objetivo:

- Histórico por mercado
- Último mercado utilizado
- Evolução de compras por estabelecimento

### Feature 017 - Receipt OCR Foundation

Objetivo:

- Upload de foto
- Leitura automática de cupom fiscal
- Extração de itens e preços

### Feature 018 - Price History

Objetivo:

- Histórico de preços
- Tendências de valor
- Comparações ao longo do tempo

### Feature 019 - Purchase Insights

Objetivo:

- Produtos mais comprados
- Produtos esquecidos
- Tendências de consumo

### Feature 020 - Household Essentials

Objetivo:

- Produtos essenciais
- Itens que não podem faltar
- Alertas de reposição

---

# Priority 3

### Feature 021 - Family Calendar Foundation

Objetivo:

- Eventos familiares
- Visualização em calendário
- Agenda compartilhada

### Feature 022 - Birthdays & Important Dates

Objetivo:

- Aniversários
- Datas comemorativas
- Eventos recorrentes

### Feature 023 - Google Calendar Integration

Objetivo:

- Leitura de eventos
- Criação de eventos
- Sincronização com Google Calendar

Dependência:

- Google Authentication Foundation

---

# Priority 4

### Feature 024 - Pantry Assistant

Objetivo:

Permitir consultas em linguagem natural:

- Tem leite em casa?
- Tem arroz?
- Quanto café ainda temos?

### Feature 025 - Shopping Assistant

Objetivo:

Permitir consultas como:

- O que preciso comprar?
- O que está faltando?
- O que está acabando?

### Feature 026 - Ingredient Matching Foundation

Objetivo:

- Estruturar relacionamento entre ingredientes e produtos da despensa
- Base para receitas e assistentes culinários

### Feature 027 - Recipe Assistant Foundation

Objetivo:

- Utilizar os ingredientes da despensa como base para sugestões de receitas

### Feature 028 - Recipe Suggestions

Objetivo:

- Sugerir receitas
- Identificar ingredientes faltantes
- Aproveitar ingredientes disponíveis

---

# Priority 5

### Feature 029 - Email Verification

Objetivo:

- Verificação de email
- Ativação de conta

### Feature 030 - Account Recovery

Objetivo:

- Recuperação de senha
- Redefinição de senha

### Feature 031 - Security Hardening

Objetivo:

- Rate limiting
- Proteção contra brute force
- Security headers
- Auditoria básica

---

# Priority 6

### Feature 032 - Terraform Foundation

Objetivo:

- Provisionamento automatizado da infraestrutura

### Feature 033 - AWS Infrastructure Foundation

Objetivo:

- Preparar a infraestrutura AWS do projeto

### Feature 034 - Deployment Pipeline Foundation

Objetivo:

- Pipeline automatizado de deploy
- Promoção entre ambientes

### Feature 035 - Production Deployment

Objetivo:

- Disponibilizar o Oraculum em ambiente produtivo

### Feature 036 - Observability Foundation

Objetivo:

- Logs centralizados
- Métricas
- Monitoramento
- Alertas operacionais

---

# Success Metrics

O produto será considerado evoluindo corretamente quando:

- Famílias conseguirem administrar seus dados em um único local.
- Compras domésticas forem registradas regularmente.
- A despensa permanecer atualizada.
- O histórico de preços gerar valor para decisões de compra.
- O calendário familiar for utilizado de forma recorrente.
- Os assistentes responderem utilizando dados reais da família.
- As sugestões de receitas utilizarem informações da despensa.
- A maior parte da inteligência da plataforma for derivada dos próprios dados históricos da família.