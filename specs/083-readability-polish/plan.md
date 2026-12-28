# Plan: 083 - Readability Polish

- **Ordem:** contraste e fonte primeiro (só tokens e CSS, base do teste); depois zoom; unidades, vazios e entrada são independentes e podem seguir em qualquer ordem; gates por último.
- **Integração:** tudo no front-end; sem backend. O teste de contraste da 046 é estendido, não substituído. Detalhes em [Solutions](solutions.md#componentes).
- **Riscos técnicos:** corrigir zoom numa tela quebrar outra (o teste de 200% percorre as principais); atualizar testes antigos que esperam unidade por extenso (busca por `grama`/`quilograma` em `frontend/tests`); `scrollWidth` em contêineres roláveis (medir a página, não o contêiner).
- **Validação:** `tsc`, lint e suítes do front; Playwright de contraste, zoom e telas; prints de antes e depois no PR (entrada, calendário, cabeçalho a 130%, 360 px, dois temas).
