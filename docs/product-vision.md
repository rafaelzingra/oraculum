# Oraculum Product Vision

## Purpose

Oraculum é uma plataforma para organização familiar que combina planejamento, controle doméstico, histórico de consumo e assistência inteligente baseada nos hábitos da família.

O objetivo é centralizar informações do cotidiano em um único lugar, permitindo planejamento, acompanhamento de compras, controle de despensa e geração de insights úteis para tomada de decisão.

---

# Product Principles

1. Resolver problemas reais da rotina familiar.

2. Permitir entrada manual antes de qualquer automação.

3. Evoluir gradualmente com recursos de IA.

4. Priorizar simplicidade e utilidade.

5. Utilizar inteligência baseada em dados históricos da própria família.

---

# Modules

## Module 1 - Family Calendar

### Objective

Centralizar eventos e compromissos da família.

### Planned Features

- Cadastro de compromissos
- Visualização de calendário
- Cadastro de aniversários
- Cadastro de datas importantes
- Cadastro de feriados personalizados

### Future Integrations

- Google Calendar
- Outlook Calendar

### Future Scenarios

- Quais compromissos tenho hoje?
- Existem aniversários esta semana?
- Quais eventos estão agendados para sábado?
- Criar compromisso diretamente pela aplicação

---

## Module 2 - Pantry and Shopping Intelligence

### Objective

Controlar compras domésticas, estoque da despensa e gerar inteligência sobre consumo.

### Planned Features

#### Product Catalog

- Cadastro de produtos
- Categorias
- Unidades de medida

#### Shopping List

- Lista de compras
- Marcar itens para compra
- Itens recorrentes

#### Purchase Registration

- Registro manual de compras
- Associação ao mercado
- Controle de quantidade
- Controle de preço

#### Receipt Processing

- Upload de foto do cupom fiscal
- Extração automática dos produtos
- Extração automática dos preços

#### Price History

- Histórico de preços
- Evolução de preços
- Tendências de compra

#### Pantry Control

- Produtos disponíveis
- Quantidade estimada
- Última compra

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

---

## Module 3 - Family Insights

### Objective

Gerar insights sobre hábitos da família.

### Planned Features

- Tendências de consumo
- Gastos por categoria
- Gastos por mercado
- Produtos com aumento de preço
- Produtos comprados com frequência

### Future Scenarios

- Quanto gastamos com supermercado este mês?
- O café aumentou de preço?
- Qual mercado usamos com mais frequência?

---

## Module 4 - Smart Assistant

### Objective

Permitir interação por linguagem natural.

### Planned Features

- Consulta da despensa
- Consulta de compras
- Consulta de calendário
- Respostas em linguagem natural

### Future Scenarios

- Tem arroz em casa?
- O que preciso comprar?
- Quais compromissos tenho amanhã?

---

## Module 5 - Recipe Assistant

### Objective

Sugerir receitas utilizando os ingredientes disponíveis.

### Planned Features

- Consulta da despensa
- Sugestão de receitas
- Identificação de ingredientes faltantes

### Future Scenarios

- O que posso cozinhar hoje?
- O que posso fazer com arroz, frango e cenoura?
- Quais ingredientes faltam para esta receita?

---

# Suggested Product Roadmap

## Foundation

### Feature 001

Local Development Environment

Status: ✅ Implementada

### Feature 002

Authentication Foundation

### Feature 003

Family Foundation

- Família
- Membros da família

---

## Shopping Module

### Feature 004

Product Catalog Foundation

### Feature 005

Shopping List Foundation

### Feature 006

Purchase Registration

### Feature 007

Pantry Foundation

### Feature 008

Receipt Processing

### Feature 009

Purchase Insights

---

## Calendar Module

### Feature 010

Family Calendar Foundation

### Feature 011

Calendar Integrations

---

## Intelligence Module

### Feature 012

Family Insights

### Feature 013

Smart Assistant

### Feature 014

Recipe Assistant

---

# Non Goals (Current Phase)

Não fazem parte do escopo atual:

- Marketplace
- Controle financeiro completo
- ERP doméstico
- Compartilhamento público
- Redes sociais
- Multi-organização
- Multi-tenant
- Aplicativos móveis nativos

---

# Product Roadmap

Este roadmap representa a visão atual do produto.

A ordem das features reflete as dependências de negócio e arquitetura conhecidas no momento e pode evoluir conforme o produto amadurece.

## Completed

### Feature 001 - Local Development Environment

Status: ✅ Completed

Objetivo:
Criar o ambiente local de desenvolvimento utilizando React, Spring Boot e PostgreSQL.

---

### Feature 002 - Authentication Foundation

Status: ✅ Completed

Objetivo:
Permitir registro, login, autenticação JWT, proteção de rotas e persistência de usuários.

---

# Priority 1 - Family Domain

### Feature 003 - Family Foundation

Objetivo:

- Criar o conceito de família
- Associar o usuário autenticado a uma família
- Permitir criação da primeira família

---

### Feature 004 - Family Members Foundation

Objetivo:

- Gerenciar membros da família
- Identificar responsáveis
- Relacionar membros à família

---

### Feature 005 - Federated Authentication Foundation

Objetivo:

- Microsoft Login
- Google Login
- Associação com usuários existentes
- Base para integrações futuras

Observação:

Esta feature não substitui a autenticação local existente.

Ela complementa a Feature 002.

---

# Priority 2 - Calendar Module

### Feature 006 - Family Calendar Foundation

Objetivo:

- Cadastro de eventos
- Compromissos da família
- Visualização em calendário

---

### Feature 007 - Birthdays & Important Dates

Objetivo:

- Aniversários
- Datas comemorativas
- Eventos recorrentes básicos

---

### Feature 008 - Outlook Calendar Integration

Objetivo:

- Ler compromissos
- Criar compromissos
- Sincronização com Outlook Calendar

Dependência:

- Federated Authentication Foundation

---

### Feature 009 - Google Calendar Integration

Objetivo:

- Ler compromissos
- Criar compromissos
- Sincronização com Google Calendar

Dependência:

- Federated Authentication Foundation

---

# Priority 3 - Shopping Module

### Feature 010 - Product Catalog Foundation

Objetivo:

- Cadastro de produtos
- Categorias
- Unidades de medida

---

### Feature 011 - Shopping List Foundation

Objetivo:

- Lista de compras
- Marcação de itens necessários
- Controle de status dos itens

---

### Feature 012 - Purchase Registration

Objetivo:

- Registro manual de compras
- Quantidade
- Preço
- Mercado

---

### Feature 013 - Pantry Foundation

Objetivo:

- Controle de despensa
- Quantidade disponível
- Histórico de entrada de produtos

---

### Feature 014 - Market History

Objetivo:

- Histórico por mercado
- Último mercado utilizado
- Evolução de compras por estabelecimento

---

### Feature 015 - Receipt OCR Foundation

Objetivo:

- Upload de foto
- Leitura automática de cupom fiscal
- Extração de itens e preços

---

### Feature 016 - Price History

Objetivo:

- Histórico de preços
- Tendências de valor
- Comparações ao longo do tempo

---

### Feature 017 - Purchase Insights

Objetivo:

- Produtos mais comprados
- Produtos esquecidos
- Tendências de consumo

---

### Feature 018 - Household Essentials

Objetivo:

- Produtos essenciais
- Itens que não podem faltar
- Alertas de reposição

---

# Priority 4 - Intelligence Layer

### Feature 019 - Pantry Assistant

Objetivo:

Permitir consultas em linguagem natural:

- Tem leite em casa?
- Tem arroz?
- Quanto café ainda temos?

---

### Feature 020 - Shopping Assistant

Objetivo:

Permitir consultas como:

- O que preciso comprar?
- O que está faltando?
- O que está acabando?

---

### Feature 021 - Recipe Assistant Foundation

Objetivo:

Utilizar os ingredientes da despensa como base para sugestões de receitas.

---

### Feature 022 - Recipe Suggestions

Objetivo:

- Sugerir receitas
- Identificar ingredientes faltantes
- Aproveitar ingredientes disponíveis

---

# Priority 5 - Security Evolution

### Feature 023 - Account Recovery

Objetivo:

- Recuperação de senha
- Redefinição de senha

Observação:

A prioridade desta feature pode diminuir após a adoção de login federado.

---

### Feature 024 - Email Verification

Objetivo:

- Verificação de email
- Ativação de conta

Observação:

A prioridade desta feature pode diminuir após a adoção de login federado.

---

### Feature 025 - Security Hardening

Objetivo:

- Rate limiting
- Proteção contra brute force
- Security headers
- Auditoria básica

---

# Priority 6 - Platform

### Feature 026 - AWS Infrastructure Foundation

Objetivo:

Preparar a infraestrutura AWS do projeto.

---

### Feature 027 - Terraform Foundation

Objetivo:

Provisionamento automatizado da infraestrutura.

---

### Feature 028 - CI Foundation

Objetivo:

Build, verificação e validações automáticas.

---

### Feature 029 - CD Foundation

Objetivo:

Deploy automatizado.

---

### Feature 030 - Production Deployment

Objetivo:

Disponibilizar o Oraculum em ambiente produtivo.