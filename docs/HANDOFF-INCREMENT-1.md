# Registro técnico — Incremento 1: Firebase e autenticação inicial

## Estado

- **Status:** concluído e integrado, com a fundação de autenticação e uma etapa inicial de segurança.
- **PR #3:** [feat: establish Firebase authentication foundation](https://github.com/dnncamargo/web-workoutplan/pull/3).
  - Branch de implementação: `34cc730d35adfd86cdbcfc876c2951539351db85`.
  - Merge commit: `d11e3244312aecddaa27e62e7004aaa962fd8fca`.
  - Merge em 04/12/2026.
- **PR #4:** [feat: add Firestore security foundation](https://github.com/dnncamargo/web-workoutplan/pull/4).
  - Branch de implementação: `72045afe09f6132a387c1b3120e1403acdffbef0`.
  - Merge commit: `6b1a8272c2b32a778ad9ac77a65c2fcd94cd7513`.
  - Merge em 04/12/2026.

A PR #4 é registrada aqui como complemento preparatório de segurança, ocorrido antes da fundação completa de persistência do Incremento 3. A implementação e os contratos de segurança foram posteriormente ampliados no Incremento 3 (PR #8); não tratar a primeira versão de regras como substituta da implementação posterior.

## Objetivo

Integrar Firebase Authentication para identificar o usuário e proteger a navegação privada, preparar a configuração inicial do Firebase e estabelecer uma primeira camada de segurança do Firestore antes de implementar a persistência de domínio.

## PR #3 — Autenticação Firebase

### Entregas

- Integração do Firebase Authentication com login Google.
- Persistência local da sessão autenticada.
- Restauração da sessão ao recarregar ou reabrir a aplicação.
- Logout.
- Identificação explícita do UID do proprietário para condicionar a navegação privada na interface.
- Exercícios e fichas permaneceram acessíveis publicamente nessa etapa.
- Ajustes na navegação mobile pública.
- Alinhamento do runtime para Node.js 24.x.
- Inclusão de orientações de configuração e variáveis Firebase em `.env.example` e `docs/FIREBASE-SETUP.md`.

### Arquivos centrais alterados

- `src/features/auth/auth-provider.tsx`
- `src/lib/firebase/client.ts`
- `src/app/login/page.tsx`
- `src/app/login/login.module.css`
- `src/components/auth/owner-access-notice.tsx`
- `src/components/auth/owner-access-notice.module.css`
- `src/components/layout/app-shell.tsx`
- `src/components/layout/app-shell.module.css`
- `docs/FIREBASE-SETUP.md`
- `.env.example`, `package.json`, lockfile, README e metadados relacionados.

### Validação registrada

- `npm ci`
- `npm audit` — zero vulnerabilidades reportadas.
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `git diff --check`
- Preview Vercel do commit `34cc730` — READY.

A PR também registrou avisos do Vercel sobre scripts de instalação não aprovados de `@firebase/util` e `protobufjs`. Foram investigados e não foi adicionada allowlist, pois os scripts não eram necessários para o fluxo implementado.

### Limites explicitamente registrados

- O Firestore havia sido criado/configurado, mas CRUD e regras de autorização completas ainda não faziam parte da PR #3.
- As regras naquele momento permaneciam default-deny.
- Storage, Analytics e OpenRouter não foram implementados.
- Não havia integração de IA nessa etapa.

## PR #4 — Fundação inicial das regras e testes de segurança

### Entregas

- Primeira versão de Security Rules para as bibliotecas previstas, com leitura pública e escrita restrita ao proprietário.
- Restrições iniciais de acesso a dados privados por UID.
- Bloqueio de acesso do cliente a `appConfig`.
- Configuração do Firestore Emulator.
- Sete testes automatizados iniciais de autorização.
- Isolamento de `firebase-tools` em `tooling/firestore-emulator/`, com manifesto e lockfile próprios.
- Atualização das orientações de configuração do Firebase e do roadmap.

### Arquivos centrais alterados

- `firestore.rules`
- `firebase.json`
- `test/firestore-rules.test.mjs`
- `test/run-firestore-rules.mjs`
- `tooling/firestore-emulator/package.json`
- `tooling/firestore-emulator/package-lock.json`
- `docs/FIREBASE-SETUP.md`
- `docs/IMPLEMENTATION-ROADMAP.md`
- `package.json` e lockfile.

### Validação registrada

- `npm ci`
- `npm audit` na aplicação — zero vulnerabilidades reportadas.
- `npm run test:firestore` — 7 testes aprovados.
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `git diff --check`

A auditoria separada do tooling do Firebase CLI registrou avisos transitivos (14 moderados e 1 alto); não houve downgrade forçado nem overrides especulativos.

### Limites de produção

- As regras não foram implantadas em produção por essas PRs.
- A configuração `appConfig/owner` e a publicação das regras permaneceram etapas manuais, após revisão e autorização.
- Não houve migração para Firebase Blaze.

## Evolução posterior

A persistência completa de exercícios, fichas e ocorrências, as projeções públicas versionadas, as transações e as Security Rules ampliadas foram implementadas no **Incremento 3 — PR #8**. Para detalhes da arquitetura posterior, consulte [HANDOFF-INCREMENT-3.md](HANDOFF-INCREMENT-3.md) e [FIREBASE-SETUP.md](FIREBASE-SETUP.md).

## Referências

- [PR #3 — Firebase Authentication](https://github.com/dnncamargo/web-workoutplan/pull/3)
- [PR #4 — Firestore security foundation](https://github.com/dnncamargo/web-workoutplan/pull/4)
- [Configuração do Firebase](FIREBASE-SETUP.md)
- [Incremento 3 — Persistência e segurança](HANDOFF-INCREMENT-3.md)
