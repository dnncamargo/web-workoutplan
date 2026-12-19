# Registro técnico — Incremento 3: Persistência Firestore e segurança

## Estado

- **Status:** concluído e integrado à `main`.
- **Pull request:** [#8 — feat: add Firestore persistence and security](https://github.com/dnncamargo/web-workoutplan/pull/8).
- **Branch de implementação:** `feat/firestore-persistence-security`.
- **Commit da branch validado pelo CI:** `5fadb4e620060de6b18abe55d4f688a0d19c869c`.
- **Merge commit:** `25825a9b56804ce40bb1524e95ffee0f5d84ac37`.
- **Data do merge:** 19/12/2026.
- **Validação registrada:** testes de domínio, Firestore Emulator (13/13), lint, typecheck e build aprovados. O usuário também confirmou execução local de `npm run test:firestore` (13/13).

Este registro recupera o escopo e os resultados da PR integrada. Não substitui a auditoria do código atual.

## Objetivo

Implementar persistência real no Firestore para exercícios pessoais, fichas e ocorrências de treino, com projeções públicas controladas e isolamento dos dados privados por UID. A autorização efetiva fica nas Security Rules, não apenas na interface.

## Entregas

### Inicialização e ambientes

- Inicialização reutilizável do Firestore no cliente Firebase.
- Conexão opcional ao Firestore Emulator somente em loopback (`127.0.0.1`, `localhost` ou `::1`).
- Sem variável de Emulator, o cliente usa o projeto Firebase configurado.
- Testes automatizados das regras usam o projeto isolado `demo-workoutplan-rules`, sem apontar para produção.
- Variáveis e instruções foram documentadas em `.env.example` e `docs/FIREBASE-SETUP.md`.

### Repositórios

- **Exercícios pessoais:** persistência privada no caminho do proprietário, com validação e proteção de referências utilizadas por variações ou fichas.
- **Fichas:** persistência privada da ficha editável e projeção pública versionada/allowlisted.
- **Ocorrências:** persistência de snapshots, marcações, conclusão e substituição.
- **Treino ativo:** documento único `users/{uid}/activeWorkout/current`, usado como ponteiro para serializar transições concorrentes por proprietário.

### Projeção pública de fichas

- A ficha privada permanece sob o UID do proprietário.
- A versão pública é representada por raiz e revisão, com circuitos, posições e etapas em documentos normalizados e campos allowlisted.
- A revisão nova é preparada antes da troca do ponteiro público.
- A raiz passa a apontar para a revisão completa em operação atômica, evitando expor uma versão parcial.
- Revisões publicadas são imutáveis; a publicação de uma revisão nova não deve alterar snapshots de ocorrências já registradas.
- A leitura pública depende de uma raiz existente e de revisão publicada.
- Exercícios pessoais não são gravados no catálogo público `exerciseLibrary`; a projeção inclui somente dados necessários à exibição da ficha.

### Segurança

- Security Rules com allowlists de campos e validação de tipos.
- `exerciseLibrary` permite leitura pública e bloqueia escrita por clientes.
- As projeções `workoutPlans` permitem leitura pública apenas da estrutura publicada e validada.
- Escritas administrativas nas projeções são restritas ao proprietário configurado.
- Documentos em `users/{uid}/...` exigem correspondência entre UID autenticado e UID do caminho, além da configuração do proprietário.
- O cliente não pode ler nem alterar `appConfig/owner`.
- Caminhos sem regra explícita permanecem negados.
- A UI pode condicionar a navegação, mas a autorização efetiva é feita pelas Security Rules.

### Testes e CI

- Testes de regras e repositórios no Firestore Emulator, incluindo persistência, projeções públicas, autorização, transições, concorrência e casos negativos.
- CI incorporou testes de domínio, testes do Emulator, lint, typecheck e build.
- A PR #8 registrou 13/13 testes do Firestore Emulator aprovados.

### Arquivos principais alterados

- `src/lib/firebase/client.ts`
- `src/lib/firebase/firestore-paths.ts`
- `src/features/exercises/data/firestore-repository.ts`
- `src/features/workouts/data/firestore-repository.ts`
- `src/features/occurrences/data/firestore-repository.ts`
- `firestore.rules`
- `test/firestore-rules.test.mjs`
- `test/run-firestore-rules.mjs`
- `.env.example`
- `.github/workflows/ci.yml`
- `vercel.json`

A PR também adicionou configuração em `vercel.json` para pausar deploys automáticos disparados pelo Git durante o período dos Incrementos 4 e 5. Antes de alterar essa configuração, conferir o arquivo e a configuração atuais da Vercel.

## Mapa dos caminhos Firestore documentados

- `users/{uid}/exercises/{exerciseId}`: exercício pessoal completo.
- `users/{uid}/workoutSheets/{sheetId}`: ficha editável privada.
- `users/{uid}/workoutOccurrences/{occurrenceId}`: ocorrência com snapshot, marcações e conclusão/substituição.
- `users/{uid}/activeWorkout/current`: ponteiro único da ocorrência ativa.
- `exerciseLibrary/{exerciseId}`: catálogo do sistema, somente leitura para clientes.
- `workoutPlans/{sheetId}`: raiz pública com identidade, nome e revisão publicada.
- `workoutPlans/{sheetId}/revisions/{revisionId}`: revisão pública e documentos normalizados associados.

A estrutura e as regras completas devem ser conferidas em `docs/FIREBASE-SETUP.md` e `firestore.rules`; esta lista é um mapa resumido, não uma autorização para alterar os caminhos.

## Limites e decisões preservadas

- Firebase Spark foi mantido.
- Não houve migração para Blaze.
- Não foram introduzidos Firebase Storage, Cloud Functions ou Cloud Scheduler.
- A PR não implantou as Security Rules em produção nem configurou `appConfig/owner`; essas operações foram explicitamente separadas do trabalho de implementação.
- Nenhum deploy de produção foi executado como parte da PR.

A implantação posterior de regras e a configuração do proprietário são atividades operacionais distintas. Este registro da PR não deve ser usado para inferir o estado atual da produção; verificar o histórico operacional mais recente antes de qualquer ação.

## Referências

- [PR #8](https://github.com/dnncamargo/web-workoutplan/pull/8)
- [Configuração do Firebase](FIREBASE-SETUP.md)
- [Fluxo operacional](DEVELOPMENT-WORKFLOW.md)
- [Roadmap](IMPLEMENTATION-ROADMAP.md)

## Relação com incrementos posteriores

O Incremento 4 reutilizou os repositórios, projeções públicas e limites de segurança definidos aqui. O Incremento 5 reutilizou os contratos e transações de ocorrência para iniciar, retomar, concluir e consultar treinos. Alterações posteriores devem preservar a separação entre dados privados, projeções públicas allowlisted e snapshots históricos.
