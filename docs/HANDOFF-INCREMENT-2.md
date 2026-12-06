# Handoff — Incremento 2: domínio e contratos de dados

Este handoff registra decisões de produto já aprovadas para orientar a implementação do Incremento 2. Não solicitar novamente decisões listadas aqui. A implementação ainda deve auditar o código presente antes de escolher contratos ou arquivos.

## Produto

WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar a execução e manter histórico simples de atividades realizadas. Não gerencia alunos ou atendimentos.

## Decisões aprovadas

- Biblioteca de exercícios com exercício-base e variações; a identidade do exercício é reutilizável em fichas.
- Dados anatômicos e biomecânicos opcionais, extensíveis e revisáveis.
- Fichas são compostas por circuitos, cada um com exercícios ordenados.
- Prescrição simples: séries quando aplicáveis, carga, repetições, duração, falha genérica e drop set.
- Não há registro obrigatório de cada série efetivamente executada.
- Exercícios podem ser marcados como realizados ou parcialmente realizados; a conclusão do treino é independente dessas marcações.
- A seleção de uma ficha cria uma ocorrência com snapshot da ficha naquele momento. Há um único treino ativo.
- Substituir o treino ativo requer confirmação e não conta como conclusão.
- Conclusão manual ou automática na virada da data civil. Calendário consulta histórico, sem agendamento futuro no modelo inicial.
- Histórico permanece inalterado após mudanças na ficha.
- Fichas publicadas e circuitos são visíveis publicamente. Seleção, marcação, conclusão, edição, histórico e informações pessoais são privados conforme o proprietário autenticado. Regras devem ser compatíveis com Firebase Security Rules.
- Manter Firebase Spark: sem Cloud Functions nem Cloud Scheduler. Reconciliação idempotente no cliente, seguindo o padrão de data civil do `web-hubsocial`. Com navegador fechado/suspenso, a persistência ocorre na retomada.
- Hoje apresenta treinos disponíveis sem ocorrência ativa e os circuitos da ocorrência enquanto ativa. Desktop adapta a mesma hierarquia mobile-first.

## Premissas explicitamente removidas

Não incluir cronômetro integrado obrigatório, “Change Side”, registros individuais de séries ou mudanças de carga, escala de qualidade, tipos específicos de falha, etapas detalhadas de drop set, rodadas/descansos controlados, métricas sem dados de origem, agendamento futuro ou infraestrutura paga de tarefas. Não converter recomendações antigas em requisitos.

## Auditoria e implementação

Antes de editar, ler `AGENTS.md`, `README.md`, `docs/DEVELOPMENT-WORKFLOW.md` e os documentos de domínio/especificação/roteiro. Confirmar a raiz, branch, status, `HEAD` e `origin/main`; preservar a worktree atual e não criar checkout ou worktree. Inspecionar contratos e testes existentes antes de decidir reutilizar, estender ou criar. A auditoria anterior não encontrou modelos, schemas ou validadores de domínio, mas esse fato deve ser reconfirmado.

Implementar somente os contratos mínimos aprovados para exercício, ficha, ocorrência e histórico, com snapshot e fronteiras de acesso coerentes. Não adicionar UI, CRUD, persistência Firestore, implantação de regras, IA ou dependências sem necessidade demonstrada. Manter os contratos próximos às features existentes e independentes de UI/Firebase quando isso refletir o código real.

## Validação e entrega

- Adicionar ou atualizar verificações focadas para qualquer comportamento novo de contrato, conforme o padrão existente.
- Executar validações pertinentes, `npm run lint`, `npm run typecheck`, `npm run build` quando aplicáveis e `git diff --check`.
- Revisar diff integral e declarar verificações, bloqueios e pendências sem afirmar resultados não observados.
- Usar branch na mesma worktree, commit coerente e push agrupado após validação. Não abrir PR nem fazer merge.

## Referências

- [Decisões de domínio aprovadas](DOMAIN-DECISIONS.md)
- [Modelo de domínio aprovado](DOMAIN-MODEL.md)
- [Especificação funcional](PRODUCT-SPECIFICATION.md)
- [Roteiro de implementação](IMPLEMENTATION-ROADMAP.md)
