# Plan: 086 - Known Market on Receipt

- **Ordem:** primeiro o servidor (consulta e campo `suggestedStore`); depois a tela que preenche o mercado ou abre "criar mercado"; por fim testes de ponta a ponta, gates e prints.
- **Integração:** backend e frontend se encontram só no campo novo do rascunho, descrito no [Solutions](solutions.md#contrato-de-api). A confirmação e o banco não mudam. A tela tolera o campo ausente, então a ordem de deploy não quebra nada.
- **Riscos técnicos:** raiz de rede ambígua não pode sugerir (Grill Q1); falha na busca não derruba a leitura (K3); lista de mercados da tela desatualizada (K1); specs antigos da importação que esperam o seletor vazio.
- **Validação:** suítes do back e do front; Playwright com mercado reconhecido, trocado, ausente da lista e novo; prints em 360 px com mercado reconhecido e com mercado novo, no PR.
