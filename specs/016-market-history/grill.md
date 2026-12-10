# Grill: Feature 016 - Market History

**Feature Branch**: `spec/016-market-history`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision e ADR-001.

## Limites Já Documentados

- **D1 - Critical**: Consultas são restritas à família autenticada; compras e estabelecimentos de outras famílias não podem ser divulgados.
- **D2 - Important**: O histórico reutiliza compras e estabelecimentos existentes das Features 013 e 014; esta feature é somente de consulta.
- **D3 - Important**: A evolução de compras é representada pela sequência cronológica por estabelecimento, sem métricas, gráficos, projeções, totais gastos ou análise de preços.
- **D4 - Important**: O estabelecimento mais recente é determinado pela maior data de compra registrada. Estabelecimentos empatados nessa data permanecem igualmente recentes, pois as compras não têm horário.
- **D5 - Important**: Datas futuras aceitas pela Feature 014 são consideradas conforme registradas e não representam o instante em que uma compra foi inserida.
- **D6 - Important**: Compras, itens e estabelecimentos homônimos permanecem registros distintos e identificáveis.

## Questões Resolvidas

- **Q1 - Significado de “evolução de compras”**: Resolvido na Spec como sequência cronológica das compras por estabelecimento. Indicadores de frequência, gastos e preços permanecem fora do escopo, conforme FR-009.
- **Q2 - Critério para o último estabelecimento**: Resolvido na Spec pela maior data de compra registrada; empates entre estabelecimentos são apresentados sem desempate arbitrário, conforme FR-005.
- **Q3 - Fontes do histórico e operações permitidas**: Resolvido na Spec pela reutilização dos registros das Features 013 e 014 e consulta somente leitura, conforme FR-001 e FR-009.

## Riscos

- **R1 - Critical**: Consultas que não aplicarem o boundary da família podem divulgar compras e estabelecimentos alheios.
- **R2 - Important**: A data de compra não contém horário e pode ser futura; a interface não deve sugerir uma sequência intradiária nem confundir data da compra com instante de cadastro.
- **R3 - Important**: A interpretação de evolução não pode se expandir para comparações de preços, cálculos de gastos ou métricas de frequência reservadas a outras features.
- **R4 - Important**: Estabelecimentos ou compras homônimos podem ser confundidos se suas identificações próprias não forem preservadas na consulta.

## Dependências

- Features 002 e 003: autenticação e família atual.
- Feature 013: estabelecimentos e suas identificações.
- Feature 014: compras, datas, itens, produtos e estabelecimentos associados.

## Itens para Solutions

- Definir como consultar e apresentar compras agrupadas por estabelecimento usando apenas os registros existentes.
- Preservar isolamento familiar, identidades próprias e registros repetidos; ordenar por data sem inventar horários para empates.
- Definir a apresentação do estabelecimento ou estabelecimentos associados à maior data, incluindo datas futuras conforme registradas.
- Planejar testes para histórico por estabelecimento, empate de datas, homônimos, estados vazios e falhas, isolamento e ausência de mutações.

## Recommendation

**Ready for Solutions**

A Spec define a leitura cronológica por estabelecimento e o critério para o estabelecimento mais recente, delimita os empates e mantém análises de preço e gastos fora do escopo.
