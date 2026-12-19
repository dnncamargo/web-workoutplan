# Handoff — Incremento 5

## Estado

- Repositório: `dnncamargo/web-workoutplan`.
- Branch: `feat/increment-5-today-workout-history`, criada sobre a branch documental `docs/update-implementation-roadmap` (base integrada `38ab3d97eed85f9b99db0b1c7bf51af6ba5028a3`).
- Commit de implementação do Incremento 5: `dc0048599dc6cf33bfcaba8dd8f923ca9bd0e68b`.
- Commit das correções pós-auditoria: `2f9153c3bab992c2746205c630423f1960061b3c`.
- Commit final do ajuste de foco após substituição: `024823c2714bf4b8b121a17d955d8a33889bc11f`.
- O documento de roadmap recebido foi preservado e os Incrementos 6 a 9 permanecem futuros.

## Resumo

Hoje lista fichas pessoais somente para a conta proprietária, inicia ou reabre ocorrências, pede confirmação para substituição, permite retomar o treino ativo, marcar exercícios e finalizar manualmente. A reconciliação automática usa a data civil local ao carregar e ao retornar o foco/visibilidade. Histórico consulta registros concluídos, agrupa por `selectedOn`, permite calendário mensal e correção de marcações em ocorrências concluídas. A interface histórica usa o snapshot guardado na ocorrência.

## Correções pós-auditoria

- A substituição agora usa `<dialog>.showModal()`, foco inicial explícito, foco restaurado ao acionador, Escape/cancelamento sem mutação e bloqueio do fechamento enquanto a confirmação está pendente. Erros permanecem visíveis dentro do diálogo.
- Ao confirmar a substituição, um efeito após a renderização do treino ativo direciona o foco ao seu título. O `h1` recebe `tabIndex={-1}` para permitir foco programático sem entrar na ordem normal de tabulação. O retorno ao acionador continua condicionado a `isConnected`.
- Os slides do modo Foco alinham o início do cartão ao snap horizontal já existente.
- Uma trava síncrona bloqueia solicitações concorrentes de marcação, finalização ou troca durante gravações do treino ativo; controles de marcação, finalização e troca também ficam desabilitados enquanto pendente. Atualizações em foco/visibilidade são ignoradas durante a mutação, e uma falha força nova leitura do estado persistido.
- No histórico, as correções são serializadas por ocorrência. O snapshot inteiro fica indisponível para novas gravações nessa ocorrência enquanto a chamada está pendente, evitando respostas antigas sobrescreverem uma gravação mais recente. Os controles de marcação refletem esse estado.

## Arquivos principais

- `src/app/page.tsx`, `src/app/today-workout.tsx`, `src/app/home.module.css`: metadados de rota e seleção privada de ficha, fluxo ativo, reconciliação e estado de substituição.
- `src/app/history/history-list.tsx`, `src/app/history/history.module.css`: calendário, consulta agrupada e correção de marcações.
- `src/components/workout/workout-presentation.ts`: conversão pura de snapshot e formatação compartilhada de prescrições.
- `src/components/workout/history-snapshot.tsx`: detalhes históricos e ação de correção.
- `src/components/workout/active-workout-view.tsx`: referência de foco e título focável do treino ativo.
- `src/components/layout/app-shell.module.css`: ocultação da navegação global durante execução.
- `src/features/occurrences/domain/local-date.ts`, `history.ts`: data civil e agrupamento reutilizáveis.
- `test/domain.test.ts`: cobertura focada adicionada para conversão, prescrições, data civil, agrupamento e correção histórica.
- `docs/IMPLEMENTATION-ROADMAP.md`: status do Incremento 5 atualizado.

## Contratos reutilizados

Foram reutilizados `createWorkoutSnapshot`, `selectWorkoutOccurrence`, `getActiveOccurrence`, `reconcileActiveWorkout`, `completeActiveWorkoutManually`, `setOccurrenceExerciseMarker`, `listCompletedOccurrences`, `getWorkoutSheet`, `listWorkoutSheets`, `listExercises`, `ActiveWorkoutView`, `FocusCarousel`, `WorkoutBoard`, `ExerciseCard` e `HistorySnapshot`. Não foram duplicadas as transições de domínio ou as transações Firestore.

## Decisões de produto e UX

- Dados pessoais e início de ocorrências ficam disponíveis somente após autenticação da conta proprietária configurada. A rota `/` permanece pública e não mostra ocorrências a visitantes.
- Hoje lista fichas pessoais; fichas públicas continuam consultáveis pela área existente de Fichas.
- A troca exige confirmação explícita; cancelar mantém a ocorrência atual intacta.
- O calendário consulta datas civis de atividade e não cria agendamentos.
- Correções históricas atualizam apenas marcadores usando o repositório; conclusão, origem e snapshot são preservados.
- A interface ativa mantém a área rolável e o rodapé de finalização; a navegação global some enquanto o treino está em execução.
- Nenhuma alteração de Firebase, Security Rules, Vercel ou plano foi feita.

## Verificações automatizadas

Executadas após as alterações:

- `npm run test:domain` — aprovado (14 testes).
- `npm run lint` — aprovado.
- `npm run typecheck` — aprovado.
- `npm run build` — aprovado com Next.js 16.4.6.
- `git diff --check` — aprovado para o diff completo e para a versão staged.

`npm run test:firestore` não foi executado: pode iniciar ou disputar a porta com o Emulator manual que contém dados locais do usuário. Não inspecionar, limpar, reiniciar nem alterar esse Emulator para esta homologação. Não houve uso de Firestore de produção.

## Homologação manual pendente

O agente não controlou navegador, mouse, teclado ou interface gráfica. Execute este roteiro manualmente no ambiente local conectado ao Emulator já preparado. Use somente dados descartáveis da conta de teste e não limpar a base do Emulator.

1. Sem ocorrência ativa, abrir `/` e conferir fichas pessoais, circuitos, exercícios e ação de início.
2. Iniciar uma ficha e conferir nome, estado, progresso e primeiro circuito.
3. Voltar à seleção e iniciar a mesma ficha; confirmar que a ocorrência é reutilizada.
4. Navegar entre circuitos.
5. Alternar entre Foco e Quadro e conferir estado sincronizado.
6. Marcar exercício como realizado e confirmar persistência ao recarregar.
7. Marcar exercício como parcial e confirmar que não aumenta a contagem concluída.
8. Remover marcação e confirmar a atualização em ambas as visualizações.
9. Escolher outra ficha e cancelar a confirmação pelo botão e por Escape; conferir foco inicial/restaurado e retomar o treino anterior.
10. Escolher outra ficha e confirmar; verificar que a anterior não aparece como concluída e que o foco vai para o título do treino novo.
11. Finalizar manualmente com exercícios sem marcação.
12. Iniciar nova ocorrência, mudar a data civil do ambiente de teste e retomar o app; confirmar conclusão automática no dia imediatamente seguinte à seleção.
13. Abrir Histórico e consultar a ocorrência concluída pelo dia `selectedOn`.
14. Abrir `/calendar`, navegar mês anterior/próximo e selecionar dia com atividade.
15. Registrar/concluir outra ocorrência em data igual e conferir as duas no mesmo dia.
16. Corrigir marcador histórico e conferir feedback, `completedOn` e origem preservados.
17. Alterar a ficha depois do treino e conferir que snapshot histórico mantém nomes, prescrições e ordem anteriores.
18. Entrar com conta que não é proprietária; confirmar que Hoje/Histórico não revelam fichas privadas nem ocorrências e que o acesso privado segue bloqueado.

Resultado da homologação: **não executada pelo agente; aguarda validação manual do usuário**.

## Pendências e limitações

- Conferir visualmente o fluxo em celular e a operação do diálogo nativo com teclado/leitor de tela; testes visuais foram deliberadamente deixados para execução manual.
- Revisar dados/erros do Emulator manual em sessão controlada pelo usuário se a homologação indicar problema.
- Produção continua sujeita à configuração manual de proprietário e revisão/implantação autorizada das Security Rules. Não usar Cloud Functions/Scheduler; Firebase Spark permanece.

## Próxima etapa

Incremento 6 — Inteligência e enriquecimento dos exercícios. Planejamento futuro inclui avaliação da integração opcional com Apple Health (Incremento 7), evolução/avaliações (Incremento 8) e refinamento geral mobile (Incremento 9). Esses tópicos continuam fora do escopo do Incremento 5.
