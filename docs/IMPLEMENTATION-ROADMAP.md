# Roteiro de implementação — WorkoutPlan

Este roteiro organiza o trabalho conforme as decisões aprovadas em DOMAIN-DECISIONS.md. Não transforme recomendações ou premissas antigas em requisitos. A ordem futura pode ser reavaliada, mas mudanças de escopo dependem de decisão de produto.

## Estado da base

- Scaffold Next.js, TypeScript, React e CSS Modules; Firebase Authentication com Google.
- Firebase Firestore client SDK, Security Rules e testes do Emulator fazem parte da implementação do Incremento 3.
- Modelo de domínio e validadores de exercícios, fichas, snapshots e ocorrências estão implementados em src/features/*/domain/model.ts.
- Telas estruturais continuam sendo pontos de entrada; biblioteca, edição de fichas, execução, calendário e histórico ainda precisam da interface funcional.
- Firebase Storage e Cloud Functions/Cloud Scheduler não fazem parte do modelo aprovado. O produto permanece no Firebase Spark.

## Incrementos concluídos

### Incremento 0 — Auditoria e estabilização do scaffold

Concluído. Estabilizou a configuração local e verificações do projeto.

### Incremento 1 — Firebase e autenticação inicial

Concluído. Login Google, persistência local da sessão e configuração inicial do Firebase estão versionados. Regras de produção permanecem default-deny até revisão e implantação manual.

### Incremento 2 — Fundação do domínio e contratos de dados

Concluído. Os contratos aprovados estão implementados em:
- src/features/exercises/domain/model.ts
- src/features/workouts/domain/model.ts
- src/features/occurrences/domain/model.ts

Os testes de domínio verificam validação estrita, relações base/variação, anatomia, prescrições, projeção pública, snapshots, datas civis e transições de ocorrência.

## Incremento 3 — Persistência Firestore e segurança

Objetivo: persistir as entidades de domínio com isolamento por UID, manter uma projeção pública segura das fichas e serializar as transições da ocorrência ativa entre abas e dispositivos.

Escopo:
- inicialização reutilizável do Firestore no cliente, com opção explícita e local para conectar ao Emulator;
- repositório privado de exercícios, com validação da coleção e proteção de referências usadas por variações ou fichas;
- repositório de fichas com revisão pública normalizada: documentos separados para circuitos, placements e etapas, publicados pela troca atômica do ponteiro da raiz junto à ficha privada;
- repositório de ocorrências com snapshot, marcações, conclusão manual, reconciliação automática e histórico;
- documento users/{uid}/activeWorkout/current como ponto único de serialização transacional da ocorrência ativa;
- Security Rules com allowlists de campos e tipos para cada documento público, catálogo do sistema somente leitura e todos os documentos pessoais protegidos por UID;
- testes do Emulator para autorização, persistência, projeção, transições, idempotência e seleção concorrente.

Fora do escopo: interface CRUD, implantação de Security Rules na produção, configuração de appConfig/owner em produção, IA, Storage, Cloud Functions, Cloud Scheduler ou dependências novas.

Critério de conclusão:
- todas as verificações locais passarem (test:domain, test:firestore, lint, typecheck e build);
- confirmar que a gravação e leitura privada/publica funcionam no Emulator;
- confirmar que duas seleções concorrentes mantêm exatamente uma ocorrência ativa;
- revisar o diff completo e a documentação;
- manter regras não implantadas na produção até a etapa manual autorizada.

## Incremento 4 — Biblioteca de exercícios e fichas

Implementar a interface de cadastro/edição e organização dos exercícios pessoais, fichas e circuitos, usando os repositórios do Incremento 3 e os contratos do Incremento 2. Não duplicar validação de domínio nem introduzir estados ou campos não aprovados.

**Implementação remota na branch `feat/increment-4-library-sheets`; validação local pendente.**

- Biblioteca com busca, consulta do catálogo público, CRUD dos exercícios pessoais, relações base/variação e definição de etapas conjugadas.
- A estrutura de execução de exercícios referenciados por fichas fica protegida contra alterações que invalidariam prescrições existentes.
- Lista pública de fichas com identificação das fichas próprias e ações privadas de edição/exclusão.
- Editor de fichas com circuitos e exercícios ordenáveis, prescrições simples e por etapa, carga fixa, drop-set, repetições, duração e execução até a falha.
- A persistência utiliza exclusivamente os repositórios existentes e a projeção pública allowlisted.
- Lint, typecheck, testes do Emulator e build ainda precisam ser executados na worktree local antes da abertura de PR.

## Incremento 5 — Hoje, execução e histórico

Implementar a experiência mobile-first do treino ativo: selecionar ficha, pedir confirmação ao substituir, exibir circuitos, marcar exercícios, concluir manualmente, reconciliar conclusão automática ao retomar e consultar histórico de snapshots. Preservar os contratos de ocorrência e os limites de registro já aprovados.

## Critério de encerramento

Para cada incremento, executar validações pertinentes ao escopo, revisar git diff --check e o diff completo, atualizar documentação afetada e relatar claramente verificações, riscos e pendências. Publicação, PR e merge seguem DEVELOPMENT-WORKFLOW.md e AGENTS.md. A implantação de regras de produção é uma ação separada e exige aprovação explícita.
