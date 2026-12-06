# Handoff — Incremento 2: domínio e contratos de dados

Este handoff registra decisões de produto já aprovadas para orientar a implementação do Incremento 2. Não solicitar novamente decisões listadas aqui. [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md) define os contratos conceituais/TypeScript mínimos. A implementação ainda deve auditar o código presente antes de escolher contratos ou arquivos.

## Produto

WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar a execução e manter histórico simples de atividades realizadas. Não gerencia alunos ou atendimentos.

## Decisões aprovadas

- Biblioteca de exercícios com exercício-base e variações; a identidade do exercício é reutilizável em fichas.
- Exercício pode ser simples ou conjugado. O conjugado é uma única identidade com duas ou mais etapas internas nomeadas e ordenadas; etapas podem ter instruções opcionais e não são exercícios independentes.
- Anatomia híbrida: catálogo controlado do sistema e elementos customizados com identidades distintas; grupos musculares e músculos específicos são distintos; músculos têm papéis principal, secundário ou estabilizador.
- Exercício exige apenas nome como conteúdo; dados técnicos são opcionais. Identidade independe do uso na ficha e a prescrição pertence à posição no circuito.
- Dados biomecânicos opcionais, extensíveis e revisáveis.
- Fichas são compostas por circuitos, cada um com exercícios ordenados.
- Prescrição por posição: para exercício simples, séries opcionais, carga positiva em kg e um modo discriminado de execução (repetições positivas, falha genérica ou duração positiva em segundos); para conjugado, cada etapa interna pode ter suas próprias séries, carga e alvo de execução. Carga bilateral é simétrica (ex.: 10/10 kg), sem execução por lado. Drop set guarda carga de referência/máxima e marcador da técnica, sem reduções individuais.
- Não há registro obrigatório de cada série efetivamente executada.
- Cada posição de exercício tem uma marcação única de realizado ou parcialmente realizado. Em exercício conjugado, a marcação abrange todas as etapas; não há check individual por etapa. A conclusão do treino é independente dessas marcações.
- A seleção cria ocorrência com identidade estável, **selectedOn** local, **selectedAt** ISO 8601 UTC e snapshot. Há uma ativa por proprietário; selecionar a ficha já ativa reabre a mesma ocorrência.
- Selecionar outra ficha ativa exige confirmação e substitui a ocorrência anterior, sem contar conclusão. Várias ocorrências concluídas podem compartilhar a data civil.
- Conclusão manual ou automática na virada da data local do dispositivo (`YYYY-MM-DD`), por reconciliação idempotente. Na conclusão automática, **completedOn** é o dia seguinte a **selectedOn**, mesmo se persistido depois; histórico pertence a **selectedOn**. Calendário consulta histórico, sem agendamento futuro. Navegador fechado/suspenso posterga a persistência até a retomada.
- Snapshot estrutural e histórico permanecem inalterados após mudanças na ficha; o snapshot inclui etapas conjugadas, nomes, instruções e prescrições por etapa. O proprietário pode corrigir marcações de exercícios após a conclusão, sem reabrir a ocorrência nem alterar snapshot, data ou origem da conclusão.
- Não há fluxo separado de rascunho/publicação; fichas disponíveis e circuitos são públicos por uma representação segura sem **ownerId** ou dados pessoais. Edição, seleção, marcação e conclusão são privadas ao proprietário; histórico e informações pessoais nunca integram a leitura pública. Como Security Rules não filtram campos, documentos públicos não podem misturar dados privados. Regras devem ser compatíveis com Firebase Security Rules.
- Manter Firebase Spark: sem Cloud Functions nem Cloud Scheduler. Reconciliação idempotente no cliente, seguindo o padrão de data civil do `web-hubsocial`. Com navegador fechado/suspenso, a persistência ocorre na retomada.
- Hoje apresenta treinos disponíveis sem ocorrência ativa e os circuitos da ocorrência enquanto ativa. Desktop adapta a mesma hierarquia mobile-first.

## Premissas explicitamente removidas

Não incluir cronômetro integrado obrigatório, “Change Side”, registros individuais de séries ou mudanças de carga, escala de qualidade, tipos específicos de falha, etapas detalhadas de drop set, marcações individuais ou automação das etapas conjugadas, bi-sets/tri-sets automatizados, rodadas/descansos controlados, métricas sem dados de origem, agendamento futuro ou infraestrutura paga de tarefas. Não converter recomendações antigas em requisitos.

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
- [Contratos técnicos do Incremento 2](INCREMENT-2-CONTRACTS.md)
- [Especificação funcional](PRODUCT-SPECIFICATION.md)
- [Roteiro de implementação](IMPLEMENTATION-ROADMAP.md)
