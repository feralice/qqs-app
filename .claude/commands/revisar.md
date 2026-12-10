---
description: Revisão independente de segurança e arquitetura das mudanças não commitadas
---

Rode os dois revisores em paralelo sobre `git diff HEAD` mais os arquivos novos:

1. subagente `revisor-seguranca`
2. subagente `revisor-arquitetura`

Cada um recebe só o caminho do diff e as regras do `CLAUDE.md`, sem a sua opinião sobre o código, para a leitura não ficar ancorada.

Depois consolide: descarte achados que você mesmo consiga refutar lendo o código, corrija os graves com teste de regressão e liste o que ficou pendente e por quê. Não commite sem pedido explícito.
