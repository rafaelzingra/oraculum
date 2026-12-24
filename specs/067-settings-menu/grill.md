# Grill: Feature 067 - Settings Menu

**Feature Branch**: `spec/067-settings-menu`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 067, Guardrails), `Layouts.tsx` (`viewFromHash`, menu), `App.tsx` (render por `activeView`, redirecionamento do admin), `services/invitation.ts`, `FamilyPage`, `StorePage`, `AdminPage`, `docs/ui-guidelines.md`.

## Perguntas obrigatórias

- **Dependências reais**: 013, 018, 045, 052 e 061 estão concluídas (a barra rolável e a proteção da API de administração já existem). Sem BLOQUEIO.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real).

## Limites Já Documentados

- **D1 - Critical**: só interface; sem backend, rota de API ou mudança de regra das três telas.
- **D2 - Critical**: a aba Infraestrutura só para admin, e a API continua sendo a proteção (052).
- **D3 - Important**: padrão acessível de abas, teclado, 360 px sem rolagem horizontal, dois temas e idiomas.
- **D4 - Important**: idioma, tema e "Sair" ficam onde estão (045).

## Questões Resolvidas

- **Q1 - Endereços das abas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, `#settings/family`, `#settings/markets`, `#settings/infrastructure` e `#settings` abrindo Família (hashes em inglês, como `#pantry` e `#calendar`). Alternativas: B) `#configuracoes/...` em português (mistura com o resto, que é em inglês, exceto o antigo `#administracao`); C) um parâmetro `#settings?tab=` (o `?` já é usado como destino dentro da tela na 060).
- **Q2 - Endereços antigos**: Decidido no modo autônomo (2026-12-24), revisar: opção A, `#family`, `#markets` e `#administracao` abrem a aba e o endereço é trocado pelo novo com `replaceState`, sem entrada nova no histórico (o voltar não cai num endereço que redireciona de novo). Alternativas: B) manter o endereço antigo na barra (dois endereços para a mesma aba); C) remover os antigos (quebra favoritos e links).
- **Q3 - Sem família**: Decidido no modo autônomo (2026-12-24), revisar: opção A, mostrar só a aba Família (criação ou convite), e Infraestrutura para admin; Mercados só com família, como o menu faz hoje. Alternativas: B) mostrar Mercados desabilitada (aba morta, ruído); C) bloquear Configurações sem família (contraria o Product Vision).
- **Q4 - Admin sem permissão**: Decidido no modo autônomo (2026-12-24), revisar: opção A, quem não é admin e abre `#settings/infrastructure` (ou `#administracao`) cai na aba Família, trocando o endereço; hoje cai no Painel. Alternativas: B) Painel (some o contexto de Configurações); C) tela de erro (texto novo sem ganho).
- **Q5 - Troca de aba**: Decidido no modo autônomo (2026-12-24), revisar: opção A, aba é botão `role="tab"` que muda o endereço com `navigateHash` (cada troca é uma entrada do histórico, o voltar volta à aba anterior) e ativação automática por setas; as setas usam `replaceState` (não empilham) e só clique, Home e End empilham, para o voltar não passar por todas as abas percorridas. Alternativas: A2) setas também empilham (voltar lento); B) links `<a>` com `role="tab"` (menos previsível no teclado); C) estado só em memória (não atende endereço próprio nem recarregar).

## Riscos

- **K1 - Minor**: testes Playwright existentes que clicam em "Família", "Mercados" ou "Administração" no menu e em `#family` precisam ser ajustados.
- **K2 - Minor**: `AdminPage` e `StorePage` têm `h1` próprio; dentro das abas a página fica com dois títulos. Solutions decide (Configurações é o `h1`, os das abas passam a `h2` sem mudar o texto).
