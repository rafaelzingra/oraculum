# Plan: 082 - Settings Cleanup

- **Ordem:** CSS da linha tocável e i18n primeiro (base comum); depois Produtos (troca mais simples do mesmo padrão), Família e Mercados, que são independentes; gates por último.
- **Integração:** tudo no front-end; sem backend. As props e os handlers de `FamilyPage` e os serviços de mercado e produto não mudam; só a apresentação. Detalhes em [Solutions](solutions.md#componentes).
- **Riscos técnicos:** testes existentes que clicam em botões inline (busca por "Editar", "Remover", `product-actions`, "Usados mais recentemente" em `frontend/tests`); janela dentro de janela (editar troca o conteúdo da mesma janela); foco devolvido à linha tocada.
- **Validação:** `tsc`, lint e suítes do front; Playwright de alvos de 44 px e altura da aba Mercados; prints de antes e depois das três abas e das janelas em 360 px e 1440 px no PR.
