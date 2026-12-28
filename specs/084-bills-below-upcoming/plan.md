# Plan: 084 - Bills Below Upcoming

- **Ordem:** primeiro a estrutura e o CSS da coluna; depois o ajuste de conteúdo largo (nomes, botões, confirmação, paginação); por fim testes, gates e prints.
- **Integração:** só front-end (`FamilyCalendar.tsx`, `App.css`); `BillReminderList` e backend intactos. Detalhes em [Solutions](solutions.md#componentes).
- **Riscos técnicos:** o "Vem aí" só renderiza fora do carregamento (o contêiner é incondicional); o diálogo do dia e os formulários ficam fora da coluna; conteúdo largo na coluna de 320 px (medido a 1100 px e com texto em 130%).
- **Validação:** `tsc`, lint e suítes do front; Playwright de layout a 1440, 1099 e 360 px; prints de antes e depois em 360 px e 1440 px, lista recolhida e aberta, no PR.
