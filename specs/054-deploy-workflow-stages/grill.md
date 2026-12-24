# Grill: Feature 054 - Deploy Workflow Stages

**Feature Branch**: `spec/054-deploy-workflow-stages`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 054, Guardrails), `.github/workflows/deploy.yml` e `ci.yml`, `scripts/deploy/`, `infra/lambda.tf` e `outputs.tf`, `docs/aws-infrastructure.md`.

## Perguntas obrigatórias

- **Dependências reais**: 024 está entregue (o workflow de deploy existe). Sem BLOQUEIO.
- **Insumos externos**: nenhum novo (mesmos secrets, variáveis e role). Os workflows só rodam de verdade na `main`: o aceite SC-003 é do Rafael, no release, e não é critério de conclusão de task.

## Limites Já Documentados

- **D1 - Critical**: dois workflows separados, com disparo manual na `main`; automático por área, app depois da infra, mesmo grupo de concorrência (Product Vision).
- **D2 - Critical**: zip gerado uma vez por run e passado como artifact; outputs sem segredo; OIDC em cada job.
- **D3 - Important**: não mudar o que cada passo faz.

## Questões Resolvidas

- **Q1 - Como o Deploy app lê os valores da infra**: Decidido no modo autônomo (2026-12-21), revisar: opção A, `terraform output` do estado (`init` sem `apply`), uma fonte só, e falha clara se a infra não existe. Alternativas: B) nomes fixos (duplicam a `infra/`, e domínio e distribuição não são previsíveis).
- **Q2 - Zip quando o Terraform cria a Lambda do zero**: Decidido no modo autônomo (2026-12-21), revisar: opção A, o Deploy infra gera o zip real do commit; o `apply` precisa do arquivo em todo run (`filebase64sha256`) e o conteúdo só vale na criação (`ignore_changes`). Custa alguns minutos por run. Alternativas: B) zip vazio de enfeite (com SnapStart, publicar um handler inexistente falha na criação); C) gerar só se a função não existir (mais um caminho, raro e sem teste).
- **Q3 - Lambda e frontend em paralelo**: Decidido no modo autônomo (2026-12-21), revisar: opção A, em sequência como na 024: se a Lambda falhar, o frontend novo não entra sobre o backend antigo. Alternativas: B) em paralelo (ganha pouco tempo e permite publicação pela metade).
- **Q4 - Como garantir app depois da infra no merge**: Decidido no modo autônomo (2026-12-21), revisar: opção A, um terceiro workflow pequeno, `Deploy`, detecta as áreas e chama os dois como workflows reutilizáveis, em ordem. No merge, os runs aparecem como `Deploy`, com os jobs agrupados em infra e app. Alternativas: B) cada workflow com `push` e `paths`, o app esperando a infra por consulta à API (frágil, e a concorrência não garante ordem); C) `workflow_run` do app depois da infra (não cobre merge só de app sem lógica duplicada).
- **Q5 - Configuração alterada só pelo Deploy infra**: hoje o `apply` muda apenas `$LATEST` e quem leva à produção é a publicação da versão logo depois; separados, um secret novo não valeria até o próximo Deploy app. Decidido no modo autônomo (2026-12-21), revisar: opção A, o Deploy infra termina publicando uma versão com o mesmo código e a configuração nova, só quando a configuração em produção difere e o código é o mesmo; com código diferente, só avisa que está pendente. Alternativas: B) só avisar no summary para rodar o Deploy app (fácil de esquecer); C) disparar o Deploy app junto (contraria "só quando a área mudou").

## Riscos

- **K1 - Important**: o GitHub mantém só um run pendente por grupo; um terceiro disparo cancela o que esperava, e a área dele não é detectada depois. Aceito: releases são raros e o run cancelado fica visível.
- **K2 - Important**: os workflows só são exercitados na `main`. Mitigação: lógica em scripts testados e `actionlint` nos três arquivos; o primeiro run real é manual.
- **K3 - Minor**: comparar a configuração da Lambda lê variáveis com segredo; o script não pode imprimi-las.
