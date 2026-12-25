---
description: Desliga o modo autônomo e mostra o relatório (decisões, entregas e o que precisa do dono)
argument-hint: "[--agora]"
allowed-tools: Bash(node metodo/scripts/autonomo.mjs desliga*)
---
!`node metodo/scripts/autonomo.mjs desliga $ARGUMENTS`

Mostre ao dono o relatório acima, começando por "Precisa de você", com os links dos PRs. Não abra os PRs nem leia outros arquivos, a menos que ele peça.
