# Grill: Feature 014 - Purchase Registration

**Feature Branch**: `spec/014-purchase-registration`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision e ADR-001.

## Questões Resolvidas

- **Q1 — Qual é o registro mínimo?** Data, estabelecimento e ao menos um item de produto, quantidade e preço unitário. Cadastro e consulta são as únicas operações; os limites de data estão nas decisões de escopo da Spec. Ver FR-001 a FR-005.
- **Q2 — Como representar quantidade e preço?** Na unidade do produto e em reais, com limites, precisão e formato de entrada definidos na Spec. Não há conversão, arredondamento ou total.
- **Q3 — Como selecionar registros homônimos?** Mostrar nome e identidade completa; para produtos, mostrar também categoria e unidade. Itens com produto repetido e compras iguais permanecem distintos.
- **Q4 — Como garantir o boundary da família?** A família vem da sessão; referências inexistentes e alheias recebem rejeição pública indistinguível. Ver FR-006.
- **Q5 — O que acontece se a resposta for perdida?** A interface informa incerteza, consulta sem reenviar, não presume resultado e avisa sobre duplicação antes de novo envio. Ver Resultado do Registro e FR-008 a FR-009.
- **Q6 — Há efeitos sobre a lista ou a despensa?** Não; ambas permanecem inalteradas. Histórico, OCR e análises pertencem a features posteriores.

## Dependências

- Features 002 e 003: autenticação e família atual.
- Feature 011: produtos, unidades e identidades do catálogo.
- Feature 013: estabelecimentos e identidades próprias.
- Feature 012: lista existente, que não deve ser alterada pelo registro.

## Riscos

- **R1 — Critical**: Referências cruzadas sem vínculo familiar podem divulgar dados ou criar compras para outra família.
- **R2 — Critical**: Falha parcial ou confirmação prematura pode deixar compra incompleta ou apresentar sucesso sem persistência.
- **R3 — Important**: Perda de resposta, duplo envio ou resposta tardia pode causar duplicatas involuntárias ou estado visual incorreto.
- **R4 — Important**: Conversão imprecisa de valores ou validações divergentes podem alterar quantidade ou preço.
- **R5 — Important**: Produtos ou estabelecimentos homônimos podem ser confundidos; a identidade precisa permanecer visível e estável.
- **R6 — Important**: Falha de consulta confundida com vazio pode impedir o registro ou induzir interpretações incorretas.

## Itens para Solutions

- Definir contratos, isolamento de referências e persistência atômica.
- Definir representação decimal exata, validação coerente e comparação de confirmação.
- Definir seleção e consulta, recuperação de incerteza e prevenção de envios sobrepostos.
- Definir testes de integração e interface para os riscos acima, sem alterar lista ou despensa.

## Recommendation

**Ready for Solutions**

As decisões de produto permanecem na Spec; mecanismos e validação detalhada pertencem às etapas seguintes.
