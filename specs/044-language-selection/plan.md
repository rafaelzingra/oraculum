# Implementation Plan: Language Selection

**Branch**: `spec/044-language-selection` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Idioma `pt`/`en` por pessoa em `app_user`, backend que responde no idioma da requisição (`Accept-Language`) e frontend com dicionários tipados, formatação por idioma e seletor "PT | EN". Contrato e decisões no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes (`MessageSource` do Spring, `Intl` do navegador).

**Storage**: uma coluna nova em `app_user` por migration (V12); `localStorage` só como idioma antes do login.

**Testing**: integração do backend (idioma, mensagens, paridade de chaves), Playwright com mocks, teste de texto restante.

**Constraints**: padrão `pt`; sem traduzir dados da família nem receitas; R$ nos dois idiomas; 360 px sem rolagem horizontal.

**Scale/Scope**: todas as telas e todas as mensagens do backend; sem chamada nova além do `PUT` ao trocar.

## Constitution Check

- **Simplicidade e reutilização — PASS**: sem biblioteca; cabeçalho da API num único ponto; reaproveita `MessageSource`.
- **Segurança — PASS**: idioma só do usuário do JWT; valores validados (`pt`/`en`); código de erro inalterado.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)
Migration, endpoint e `GET /auth/me`; resolução do idioma; pacotes de mensagens; feriados e aniversários.

### Etapa 2 — Base do frontend (US2)
`i18n`, provedor, seletor, cabeçalho da API, formatação e `<html lang>`.

### Etapa 3 — Telas (US1)
Extração dos textos por grupo de telas, dos dois dicionários juntos.

### Etapa 4 — Fechamento
Testes Playwright, teste de texto restante, celular e gates.
