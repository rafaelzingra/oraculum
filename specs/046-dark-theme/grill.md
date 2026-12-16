# Grill: Feature 046 - Dark Theme

**Feature Branch**: `spec/046-dark-theme`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 046, Guardrails), `docs/ui-guidelines.md` (Contraste, Tema), `styles/tokens.css`, `index.css`, `App.css`, `Layouts.tsx`, `LanguageSwitch.tsx` e a Solutions da 044 (como o idioma é guardado).

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. A 045 (cabeçalho limpo) está concluída.
- **Insumos externos**: nenhum. Sem credencial, serviço ou biblioteca. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: só claro e escuro; sem cores personalizadas nem troca por horário (Product Vision).
- **D2 - Critical**: o claro é o padrão no primeiro acesso; fotos de produto não mudam (Product Vision).
- **D3 - Important**: contraste de 4,5:1 nos dois temas; toda cor nova usa token (`ui-guidelines.md`).
- **D4 - Important**: texto novo nos dois idiomas (044).

## Questões Resolvidas

- **Q1 - Onde guardar a escolha**: Decidido no modo autônomo (2026-12-16), revisar: opção A, só no aparelho (`localStorage['oraculum.theme']`). Tema depende da tela e do ambiente de cada aparelho (celular à noite, computador de dia), vale já na tela de login e evita o piscar do claro antes de `GET /auth/me` responder. Alternativas: B) na conta, como o idioma (044): muda de aparelho junto, mas exige migration, endpoint e o claro piscando até a conta carregar; C) aparelho e conta (mais código e conflito de valores, sem ganho claro).
- **Q2 - Primeiro acesso segue o sistema?**: Decidido no modo autônomo (2026-12-16), revisar: opção A, não: sem escolha guardada o app abre claro, como o Product Vision define. Alternativas: B) seguir `prefers-color-scheme` até a primeira escolha (contraria o "claro padrão" e surpreende quem só quer o claro).
- **Q3 - Forma do botão**: Decidido no modo autônomo (2026-12-16), revisar: opção A, um botão de ícone (lua no claro, sol no escuro) com `aria-pressed` e nome acessível pelo estado, ao lado do sino, no mesmo estilo `topbar-icon`. Alternativas: B) seletor "Claro | Escuro" como o PT | EN (ocupa largura no cabeçalho a 360 px); C) dentro do menu do avatar (esconde a ação, e o Product Vision pede ao lado do sino).
- **Q4 - Como trocar as cores**: Decidido no modo autônomo (2026-12-16), revisar: opção A, `data-theme="dark"` em `<html>` sobrescreve os tokens em `tokens.css`, mais `color-scheme`; cores fixas de `App.css` viram tokens novos (fundo de aviso por status, bordas, cabeçalho translúcido, sombra). Sem biblioteca. Alternativas: B) classe em `body` (não cobre o fundo da página nem a barra de rolagem); C) segunda folha de estilo por tema (duplica regras).
- **Q5 - Evitar o piscar**: Decidido no modo autônomo (2026-12-16), revisar: opção A, script inline curto no `index.html` aplica `data-theme` antes da primeira pintura. Alternativas: B) aplicar no `useEffect` (pisca o claro a cada recarga).
- **Q6 - Botão na tela de login**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o login só segue o tema guardado; o botão fica no cabeçalho do app, como pede o Product Vision. Alternativas: B) botão também no login (extra, fora do pedido).

## Riscos

- **K1 - Important**: cores fixas espalhadas (`App.css` tem cerca de 20) e cores de status deixam manchas claras no escuro; inventariar e testar tela por tela.
- **K2 - Minor**: contraste do escuro (texto muted, `--color-primary` como texto, status) precisa de tons próprios; o teste de contraste dos tokens evita regressão.
- **K3 - Minor**: Playwright atual não fixa tema; o `storageState` não grava `oraculum.theme`, então os testes seguem no claro.
- **K4 - Minor**: a 047 vai habilitar o sino ao lado do botão; o cabeçalho a 360 px precisa continuar sem rolagem.

## Itens para Solutions

- Tokens do escuro e inventário das cores fixas.
- Provedor/hook do tema, script inicial e botão.
- Textos nos dois idiomas.

## Recommendation

**Ready for Solutions**

Q1 a Q6 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
