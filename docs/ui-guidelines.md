# Oraculum UI Guidelines

Diretrizes de interface para todas as features com tela. A referência visual normativa é `specs/006-frontend-design-foundation/Designer.png` (shell, componentes e cores, implementados na Feature 006). As telas de referência por módulo estão em `docs/ui/mocks/` e são citadas no campo "Interface" de cada feature do Product Vision.

Os dados exibidos nos mocks (nomes, valores, produtos, receitas) são exemplos visuais, não requisitos. Um elemento presente no mock não cria funcionalidade: só entra o que a feature define.

## Uso principal

O app é usado principalmente no celular, inclusive dentro do mercado. Toda tela deve funcionar a partir de 360 px de largura sem rolagem horizontal, além do desktop.

## Shell

- Desktop: sidebar persistente, barra superior e conteúdo em cartões (Feature 006).
- Celular: a sidebar vira navegação colapsável ou barra inferior com os destinos principais (Dashboard, Compras, Despensa, Calendário); a barra superior mantém só identidade e ações essenciais.
- Busca global e sino de notificações permanecem visuais até uma feature defini-los.

## Padrões no celular

- Tabelas viram listas de cartões (ex.: Compras Realizadas).
- Lista de compras usável com uma mão: alvo de toque de pelo menos 44 px, marcar item com um toque, adicionar item sem sair da tela.
- Ação principal da tela em botão de destaque alcançável (ex.: "Registrar compra", "Foto do cupom").
- Formulários em uma coluna, teclado numérico para quantidade e preço.
- Câmera do celular pelo próprio navegador para fotos de cupom.

## Estados

Toda tela define estado vazio, carregando e erro, distintos entre si. Erro nunca aparece como lista vazia.

## Seção "Interface" na spec

Specs com tela têm uma seção curta "Interface" com:

- Tela de referência (mock) ou "sem mock".
- Ações principais.
- Estados (vazio, carregando, erro) relevantes.
- Comportamento no celular.

Detalhes visuais (cores, espaçamentos, componentes) não são repetidos na spec: valem este documento e a Feature 006.
