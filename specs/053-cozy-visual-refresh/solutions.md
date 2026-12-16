# Solutions: Feature 053 - Cozy Visual Refresh

**Feature Branch**: `spec/053-cozy-visual-refresh`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend. Primeiro os tokens e a fonte (base), depois shell, Dashboard e demais telas usando-os. Nada de backend, banco ou rota.

## Contrato de API

Nenhuma mudança. As telas continuam lendo os serviços atuais (`dashboard.ts`, `member.ts`, `calendar.ts`, `shoppingList.ts`).

## Tokens e fonte

- `styles/tokens.css`: novos tokens nos dois temas (046): `--bg-cozy` (creme / roxo-acinzentado escuro), `--pastel-lilac|mint|peach|yellow|pink|blue` e seus `-ink` de texto, `--radius-card` (20-24 px), `--radius-pill`, `--shadow-soft`. Cartões e cor principal roxa mantêm os tokens atuais.
- Fonte: dependência `@fontsource-variable/nunito` (subsets latin e latin-ext, `font-display: swap`) importada em `main.tsx`; `index.css` passa a `"Nunito Variable", "Segoe UI", Tahoma, sans-serif`. Sem CDN.
- Emojis: texto Unicode na fonte do aparelho; `aria-hidden` quando só decorativos, com o texto ao lado como nome acessível.

## Componentes novos (só apresentação)

- `Avatar` (bonequinho): recebe `id` e `name`; escolhe, por hash simples do `id`, um emoji de pessoa e uma cor pastel de listas fixas (`avatars.ts`); usado no Dashboard e no avatar do cabeçalho se couber, sem trocar a ação dele.
- `greeting.ts`: função pura do horário local (`Date`) para a chave de tradução e o emoji (Q5); testável com horário simulado.
- `eventEmoji.ts`: tipo do evento para emoji (aniversário 🎂, conta 💡, feriado e data especial 🎄, demais 📌); usado em "Hoje na família", dias da agenda e "Vem aí".
- `ProgressBar`: valor e total, com texto "N de M no carrinho" e porcentagem.
- `StatCard`: emoji, número grande, linha curta e cor pastel.

## Por tela

- **Shell** (`Layouts.tsx`): barra inferior flutuante e arredondada com emoji e destino atual destacado; sidebar em cartão no desktop; emojis nos itens (Q10); cabeçalho com os botões da 048.
- **Dashboard**: saudação e data, fileira de `Avatar` (membros de `member.ts`, rolagem horizontal interna), quatro `StatCard` dos blocos de `dashboard.ts` (cada bloco mantém erro e reconexão), "Hoje na família" com eventos do dia e do dia seguinte do bloco de eventos.
- **Lista de compras**: `ProgressBar`, `ProductThumb` com emoji e fundo pastel por categoria, mensagem "Tudo pronto! 🎉"; subtítulos repetidos saem.
- **Agenda**: emoji nos dias com evento (`FamilyCalendar`) e lista "Vem aí ✨" (5 próximos, a partir de hoje).
- **Demais telas** (Despensa, Compras Realizadas, Mercados, Análises, Receitas, Família, Notificações, login e convite): fundo, cartões, títulos com emoji e remoção de subtítulos redundantes; sem mudar campos nem fluxos.
- **`ProductThumb`/`labels.ts`**: tabela `categoryEmoji` revisada (todas as categorias com emoji) e cor pastel por categoria (Q9).

## Textos

Chaves novas e alteradas nos dicionários pt e en (saudações, "no carrinho", "Tudo pronto!", "Hoje na família", "Nada marcado por hoje", "Vem aí", nomes do menu). Chaves de subtítulos removidos saem dos dois. Paridade e `no-literal-text` continuam valendo.

## Validação

- Playwright (mocks): saudação com relógio simulado (manhã, tarde, noite), Dashboard completo e com bloco em erro, família de 1 e de 8 pessoas (bonequinho estável entre recargas), progresso 0%, parcial e "Tudo pronto!", agenda com emojis e "Vem aí" vazio e cheio, pt e en, 360 px e 1280 px, claro e escuro.
- Contraste (axe ou checagem de cores) nas telas principais nos dois temas.
- Ajustar os specs existentes cujos seletores dependiam de subtítulos ou do menu sem emoji.
- Prints de celular nos dois temas para o PR.
