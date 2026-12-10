# Grill: Feature 015 - Pantry Foundation

**Feature Branch**: `spec/015-pantry-foundation`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision e ADR-001.

## Limites Já Documentados

- **D1 - Critical**: A despensa e suas entradas pertencem à família autenticada; produtos devem ser do catálogo dessa mesma família.
- **D2 - Important**: As entradas são manuais e permanecem individuais. O total apresentado soma as quantidades recebidas registradas; não representa o estoque físico atual.
- **D3 - Important**: A Feature 014 fornece os limites e a precisão de quantidade usados nesta feature.
- **D4 - Important**: Registrar uma compra não altera a despensa. Saídas, consumo, ajustes, edição, exclusão e automações estão explicitamente fora do escopo atual.

## Questão Resolvida

- **Q1 - Important - Significado do total**: Resolvido na Spec: o valor exibido é o total de quantidades recebidas registradas, não a quantidade atualmente disponível nem o estoque físico. Saídas, consumo e ajustes permanecem fora do escopo.

## Riscos

- **R1 - Important**: Mesmo com a distinção definida na Spec, a interface pode levar a pessoa a interpretar o total recebido como estoque físico atual se não o identificar claramente.
- **R2 - Important**: Entradas individualmente válidas podem produzir um total maior que o limite de uma entrada; Solutions deve preservar a soma sem arredondamento ou impor limites não definidos pela Spec.
- **R3 - Important**: Entradas do mesmo produto podem ocorrer na mesma data. A Spec exige que permaneçam separadas, mas ainda não define como o histórico deve ordenar esses registros.

## Dependências

- Features 002 e 003: autenticação e família atual.
- Feature 011: produtos, identidades e unidades do catálogo.
- Feature 014: regras de quantidade reutilizadas; o registro de compras não deve movimentar a despensa automaticamente.

## Itens para Solutions

- Definir como calcular e apresentar o total de quantidades recebidas registradas, identificando-o para não sugerir estoque físico atual e preservando a precisão.
- Definir uma ordenação estável para entradas do mesmo produto registradas na mesma data.
- Planejar testes de isolamento por família, soma de entradas repetidas, limites de quantidade, estados vazio e indisponível e histórico.

## Recommendation

**Ready for Solutions**

A Spec agora define explicitamente que o total corresponde às quantidades recebidas registradas e mantém saídas, consumo e ajustes fora do escopo. Solutions deve preservar essa distinção na apresentação e no cálculo, sem introduzir funcionalidades de movimentação de saída.
