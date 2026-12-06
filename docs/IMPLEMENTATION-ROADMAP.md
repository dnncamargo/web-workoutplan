# Roteiro de implementação — WorkoutPlan

Este roteiro organiza o trabalho conforme as decisões aprovadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md). Não transforme recomendações ou premissas antigas em requisitos. A ordem futura pode ser reavaliada, mas mudanças de escopo dependem de decisão de produto.

## Estado da base

- Scaffold Next.js, TypeScript, React e CSS Modules; Firebase Authentication com Google e Firestore existentes.
- Security Rules e testes do Emulator estão versionados; produção deve continuar default-deny até revisão e implantação manual.
- Telas estruturais são pontos de entrada; biblioteca, fichas, execução, calendário e histórico ainda precisam de implementação funcional.
- Firebase Storage e Cloud Functions/Cloud Scheduler não fazem parte do modelo aprovado para a transição diária. O produto permanece no Firebase Spark.

## Incrementos concluídos

### Incremento 0 — Auditoria e estabilização do scaffold

Concluído na base sincronizada. Estabilizou a configuração local e verificações do projeto.

### Incremento 1 — Firebase, autenticação e segurança inicial

Concluído e versionado. Regras de produção permanecem default-deny até revisão e configuração manual do proprietário.

## Incremento 2 — Fundação do domínio e contratos de dados

As decisões de produto foram consolidadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md), [DOMAIN-MODEL.md](DOMAIN-MODEL.md) e [PRODUCT-SPECIFICATION.md](PRODUCT-SPECIFICATION.md). A auditoria do código encontrou somente placeholders de interface e nenhum modelo/schema/validador de domínio de treino. Os contratos conceituais e TypeScript mínimos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md); são referência documental, não código implementado.

Objetivo: traduzir para contratos mínimos o modelo aprovado de biblioteca de exercícios, ficha, ocorrência e histórico, conforme [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md), mantendo-os independentes de UI e Firebase quando isso corresponder à implementação existente.

Escopo de domínio aprovado:
- exercício-base e variações, com identidade reutilizável e execução simples ou conjugada (etapas internas nomeadas e ordenadas);
- anatomia híbrida (catálogo controlado do sistema e elementos customizados), grupos e músculos distintos, com papéis musculares aprovados;
- informações técnicas e biomecânicas opcionais e extensíveis;
- fichas compostas de circuitos com exercícios ordenados;
- prescrição por posição no circuito: para exercício simples, séries opcionais, carga positiva em kg e modo de execução discriminado (repetições positivas, falha genérica ou duração positiva em segundos); para exercício conjugado, séries, carga e alvo opcionais por etapa interna; drop set sem reduções individuais;
- snapshot preserva data local da atividade, instante de seleção, nomes/variações, estrutura e ordem das etapas conjugadas, instruções e prescrições históricas por etapa;
- ocorrência criada na seleção, snapshot da ficha e uma ocorrência ativa por proprietário;
- marcação por exercício independente da conclusão;
- conclusão manual ou reconciliação automática idempotente por data civil local `YYYY-MM-DD`, com data lógica de fechamento independente do momento tardio da persistência;
- várias ocorrências concluídas na mesma data civil;
- histórico preservado após alterações da ficha;
- leitura pública de fichas disponíveis/circuitos sem estado de rascunho/publicação e operações pessoais privadas, compatíveis com Security Rules.

Fora do escopo: UI, CRUD, implementação de persistência, implantação de regras, IA, cronômetro obrigatório, registros individuais de séries realizadas, marcações individuais ou automação das etapas conjugadas, bi-sets/tri-sets automatizados, métricas dependentes desses registros e agendamento futuro. Não adicionar dependências nem abstrações sem necessidade demonstrada.

Critérios documentais e de contrato:
- distinguir exercício simples/conjugado, etapas internas do exercício, ficha, ocorrência e histórico;
- manter etapas conjugadas dentro de uma única identidade e posição de exercício, com prescrição opcional por etapa e uma marcação única para o exercício inteiro;
- representar snapshot de seleção sem depender de leituras futuras da ficha;
- respeitar leitura pública de fichas disponíveis e circuitos por uma representação segura sem `ownerId`/dados pessoais, mantendo operações e histórico privados;
- permitir correção de marcações em ocorrências concluídas sem reabrir nem alterar snapshot, data ou origem da conclusão;
- validar tipos numéricos positivos conforme o contrato, sem máximos arbitrários;
- cobrir idempotência conceitual da reconciliação sem introduzir serviço pago ou de servidor;
- não reabrir decisões aprovadas nem inventar campos, catálogos, escalas, unidades ou limites.

## Trabalho posterior

Os próximos incrementos funcionais devem ser replanejados contra o modelo aprovado. Podem implementar a biblioteca, edição de fichas/circuitos, fluxo de Hoje e consulta do histórico, mas cada escopo precisa respeitar os limites acima e ser auditado contra o código real. Este roteiro não aprova requisitos adicionais para esses trabalhos.

## Critério de encerramento

Para cada incremento, executar validações pertinentes ao escopo, revisar `git diff --check` e o diff completo, atualizar documentação afetada e relatar claramente verificações, riscos e pendências. Publicação, PR e merge seguem [DEVELOPMENT-WORKFLOW.md](DEVELOPMENT-WORKFLOW.md) e `AGENTS.md`.
