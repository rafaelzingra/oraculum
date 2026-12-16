# Implementation Plan: Product Photos

**Branch**: `spec/041-product-photos` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

> **Provedor trocado para o Open Food Facts (2026-12-16).** Fotos reais das embalagens, sem chave, teto de 8 buscas por minuto, higiene/pet/limpeza nos projetos irmãos (Beauty, Pet Food, Products) e V15/V16. Onde este plano diz Pexels ou Pixabay, vale o Open Food Facts. O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).
>
> **Provedor trocado para o Pixabay (2026-12-15).** O Pexels parou de emitir chaves. Onde este plano diz Pexels, vale o Pixabay; o teto passou a 90 buscas por minuto, com cache de 24 h por termo, e a miniatura escolhida é baixada e guardada (V12). O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).

## Summary

Miniatura por produto (foto do Pexels ou ícone da categoria), buscada em lotes pequenos fora da criação, com troca e remoção pela pessoa. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes; Pexels via `RestTemplate`.

**Storage**: Postgres, tabelas `product_photo` (com `claimed_until`) e `photo_search_attempt` na migration `V11__product_photo.sql` ([Solutions, Dados](solutions.md#dados-migration-v11__product_photosql)). Imagens não são copiadas.

**Testing**: JUnit com Pexels simulado e relógio injetável; Playwright com mocks. Validação real depende da chave do Grill.

**Constraints**: sem estado em memória nem processo de fundo (Lambda, ADR-002); 150 buscas por hora; só o nome do produto sai para o Pexels.

**Scale/Scope**: algumas centenas de produtos por família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o padrão de chave da 037 e o `RestTemplate`; sem dependência nem serviço novo.
- **Segurança — PASS**: chave só no ambiente, hosts de imagem validados, isolamento por família.
- **Produto e escopo — PASS**: segue Spec e Grill; sem IA, upload, código de barras ou grade.
- **Custo — PASS**: Pexels gratuito, dentro da cota.
- **Governança — PASS**: chave real é insumo do Rafael; desenvolvimento com Pexels simulado e validação real como aceite (T009).

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)
Migration, cliente, `sync`, opções, escolha e remoção; `photoUrl` nas respostas existentes.

### Etapa 2 — Frontend (US1, US2)
Miniatura, crédito, diálogo "Photo" e laço de sincronização.

### Etapa 3 — Fechamento
Celular de 360 px, gates, PR e aceite real pendente.

## Ordem de Integração

Backend antes do frontend; o frontend usa mocks até o fim.

## Riscos

[Grill](grill.md) K1 a K3 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
