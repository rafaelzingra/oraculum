# Testes e definição de pronto

## O que testar

- Regra de negócio e cálculo: teste de unidade, sem navegador e sem rede.
- Limite de dados, autorização, gravação e integração: teste contra o banco ou serviço local de verdade.
- Tela: 1 ou 2 cenários de navegador por fluxo principal, no caminho feliz, e 1 cenário contra o servidor real quando a feature grava dados.

A ordem não importa: teste antes ou depois do código, tanto faz. Importa que ele falhe quando a regra quebrar.

Teste de navegador é o mais caro. Fora de pedido explícito ou defeito que já aconteceu, não use para validação de campo, clique duplo, resposta perdida, sessão expirada ou medidas de layout tela por tela.

Defeito encontrado ganha um teste que o pega. Tela com backend simulado não prova que o fluxo funciona: se o defeito apareceu em produção, reproduza com o servidor real.

## Quando rodar

Os comandos estão em `comandos`, no `metodo.config.json`.

- Durante o trabalho: só os testes afetados (`teste_afetado`).
- No fim, depois de trazer a integração e da última mudança: a suíte completa (`teste_completo`), uma vez.
- Falhou? Corrija e rode só o que falhou. A suíte inteira não se repete sem arquivo alterado.
- Revisor não roda a suíte: confirma um achado com um teste específico.

## CI

O CI repete as verificações no GitHub e roda só o que faz sentido para os arquivos alterados. Documentação não dispara teste de navegador nem de integração. Caminho não reconhecido roda tudo.

No modo manual, o agente não fica parado esperando o CI. No modo autônomo, espera, porque CI verde é o critério de pronto.

## Pronto

Uma feature está pronta quando:

- os critérios de aceitação foram atendidos e as tasks estão marcadas;
- os testes locais passam depois de trazer a integração;
- a revisão está em PASS;
- o CI do PR está verde;
- nenhum defeito conhecido ficou para trás. Print desalinhado, teste instável ou suíte não repetida depois da última correção é trabalho, não pendência do dono.

Só ficam para o dono decisões, credenciais e o aceite em ambiente real. Teste que roda no computador, inclusive com Docker, é de quem implementa.

PR com verificação obrigatória vermelha não é mergeado, mesmo que o GitHub deixe.
