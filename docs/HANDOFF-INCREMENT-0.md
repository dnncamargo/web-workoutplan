# Registro técnico — Incremento 0: auditoria e estabilização do scaffold

## Estado

- **Status:** concluído e integrado.
- **Pull request:** [#2 — chore: estabilizar instalação com package-lock](https://github.com/dnncamargo/web-workoutplan/pull/2).
- **Commit da branch:** `4a995e529975a47504b1fbf94d9a2b443b007012`.
- **Merge commit:** `c8d162f18e8da07c9fb6c9f191934e33dff462e5`.
- **Data do merge:** 10/11/2026.

## Objetivo

Estabilizar a instalação do projeto e tornar a reprodução do ambiente local previsível antes dos incrementos funcionais.

## Entregas

- Inclusão de `package-lock.json` no formato lockfile v3, alinhado ao `package.json`.
- Atualização do README para orientar o uso de `npm ci` na instalação reproduzível e explicar quando usar `npm install` para atualizar dependências.
- Auditoria do lockfile: 397 entradas de pacotes, URLs do registry oficial npm e integridade registrada para as entradas resolvidas.
- Correspondência entre dependências/engines declaradas na raiz do lockfile e o `package.json`.

## Escopo preservado

A PR não alterou dependências declaradas, scripts, componentes, rotas, estilos, configuração Firebase ou configuração Vercel. Nenhuma funcionalidade de autenticação, persistência ou treinamento foi introduzida.

## Validação registrada

Executada com Node.js 22.23.4 e npm 10.9.2:

- `npm ci` — aprovado após repetição por erro temporário `ENOTEMPTY` no Windows.
- `npm audit` — aprovado conforme registro da PR.
- `npm run lint` — aprovado.
- `npm run typecheck` — aprovado.
- `npm run build` — aprovado.
- `git diff --check` — aprovado.
- Não havia suíte/script de testes configurado no `package.json` nessa etapa.

## Referência

O registro de revisão e escopo está em [PR #2](https://github.com/dnncamargo/web-workoutplan/pull/2). Este documento é histórico; para o estado atual das dependências, comandos e ambiente, prevalecem `package.json`, lockfile, `AGENTS.md` e a documentação operacional vigente.
