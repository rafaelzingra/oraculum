# Spec: 082 - Settings Cleanup

**Branch:** `spec/082-settings-cleanup` · **Data:** 2026-12-27 · **Origem:** Feature 082 da visão do produto

## Contexto e limites

As abas Família, Produtos e Mercados de Configurações ainda usam cartões dentro de cartões, quadros no fim da lista, formulários sempre abertos e botões de 38 px. Esta feature as alinha ao que as outras telas já seguem (janela pequena da 072, alvo de 44 px, bonequinhos do Painel). Só front-end e textos; sem mudança de API, banco ou infra.

**Fora de escopo:** mudar as regras de responsável, de convite ou de exclusão; a aba Infraestrutura; o Histórico em Compras; a ordem das abas.

**Decisões:** as do roadmap, incluindo revogar, só na aba Mercados, o histórico completo da 016 (as compras seguem por mercado e no Histórico) e levar a confirmação de remover membro (078) para dentro da janela. O [Grill](grill.md) resolveu o resto.

## Histórias

### US1 - Família em linhas (P1)

Como adulto da casa, quero ver os membros primeiro, uma linha por pessoa, para achar quem preciso e agir sem rolar.

1. **Dado** a aba Família com família criada, **então** a lista de membros vem antes de qualquer formulário, uma linha por pessoa, com bonequinho, nome e papel; sem selo "Autenticado".
2. **Dado** uma linha, **quando** toco nela, **então** abre uma janela com editar, responsável, tornar principal e remover.
3. **Dado** a janela, **quando** escolho remover, **então** a confirmação com o nome aparece dentro dela; confirmar remove e fecha, manter volta às ações.
4. **Dado** a aba, **quando** toco em "Adicionar membro", **então** abre uma janela com o formulário; salvar cria o membro e fecha.

### US2 - Ações do produto na janela pequena (P1)

1. **Dado** Produtos, **quando** toco num produto, **então** as ações (editar, excluir com confirmação) abrem na janela pequena da 072, com o nome no título, sem quadro depois da lista.

### US3 - Mercados em linhas (P1)

1. **Dado** a aba Mercados, **então** cada mercado é uma linha com o nome e a data da última compra (ou "Sem compras"); os blocos "Usados mais recentemente" e "Histórico de compras" não existem.
2. **Dado** uma linha, **quando** toco nela, **então** abre uma janela com editar, excluir (confirmação dentro dela) e as compras daquele mercado.
3. **Dado** "Adicionar mercado", **então** abre o formulário numa janela, cujo botão de desistir diz "Cancelar".

## Regras

- **R1:** as regras de responsável, principal, convite e exclusão não mudam; só onde e como os botões aparecem. "Remover principal" fica na janela do membro principal.
- **R2:** a janela reutiliza `CalendarDayDialog` (foco preso e devolvido, Esc, fundo, X, "voltar" do celular). Com formulário aberto (editar, adicionar), usa `expanded`. Ação com erro mantém a janela aberta com a mensagem.
- **R3:** o bonequinho do membro vem de `avatarFor` (o mesmo do Painel); a inicial do nome sai.
- **R4:** nas três abas, todo botão, linha tocável e controle tem pelo menos 44 px de altura e largura de toque; sai o `min-height: 38px` de `.member-actions`.
- **R5:** a data da última compra do mercado vem das compras já carregadas; compras de um mercado aparecem paginadas, da mais recente para a mais antiga. Falha ao carregar compras mostra o erro com "Tentar de novo" dentro da janela e na linha só o nome.
- **R6:** textos em pt e en; chaves de i18n sem uso (selo, blocos removidos) saem.

## Interface

- **Referência:** sem protótipo; seguir a janela do dia (057) e a janela pequena (072).
- **Ações principais:** tocar na linha; "Adicionar membro"; "Adicionar mercado"; "Cadastrar produto" (já existe).
- **Vazio, carregando e erro:** os atuais de cada aba, mais o erro de compras dentro da janela do mercado.
- **No celular:** 360 px e 1440 px. O PR traz prints de antes e depois das três abas e das janelas abertas.

## Como saber que ficou certo

- **C1:** Família sem selo, lista antes de formulário, linhas com bonequinho, nome e papel; tocar abre a janela com as quatro ações; remover pede confirmação dentro dela.
- **C2:** "Adicionar membro" abre a janela com o formulário e cria o membro; regras de responsável e principal inalteradas (testes existentes adaptados).
- **C3:** tocar num produto abre a janela pequena com nome no título; editar e excluir funcionam; não há `.product-actions` no DOM.
- **C4:** Mercados sem os dois blocos antigos; linha com data da última compra; janela com ações e compras do mercado; botão "Cancelar".
- **C5:** em 360 px, a altura de cada aba com 14 compras fica abaixo de 2 viewports (sem os 2.900 px) e todo alvo de toque mede >= 44 px (Playwright).
- **C6:** sem dependência nova, sem mudança em backend ou `infra/`.
