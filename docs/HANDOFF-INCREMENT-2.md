# Handoff — Incremento 2: domínio e contratos de dados

Este handoff prepara uma nova sessão ChatGPT para atuar como arquiteto de software. Ele descreve o estado confirmado do projeto e a auditoria documental/de código do Incremento 2. Não há modelos de domínio implementados.

## Projeto e stack

WorkoutPlan é uma aplicação responsiva para uma pessoa organizar e acompanhar o próprio treinamento. Não é CRM de treinadores e não gerencia alunos ou atendimentos.

Stack atual: Next.js 16.4.6 App Router, React 19.3.1, TypeScript, CSS Modules, Node.js 24.x e npm 10.9.2. O projeto usa Firebase Authentication com Google e Firestore. `src/app` contém rotas; `src/components` contém UI compartilhada; `src/features` abriga funcionalidades; `src/lib` contém integrações/utilitários.

## Repositório e fluxo

- Repositório: `dnncamargo/web-workoutplan`.
- Worktree já aberta: use somente a existente; é proibido criar outra worktree ou checkout.
- Estado de origem desta auditoria: branch `main`, worktree limpa, `HEAD == origin/main == 6b1a8272c2b32a778ad9ac77a65c2fcd94cd7513`.
- Leia `AGENTS.md`, `README.md`, `docs/DEVELOPMENT-WORKFLOW.md`, `docs/PRODUCT-SPECIFICATION.md`, `docs/IMPLEMENTATION-ROADMAP.md` e os documentos de domínio antes de planejar implementação. Confira branch/HEAD/status de novo na sessão que continuar o trabalho.
- Não implemente em `main`: após decisões aprovadas, crie branch descritiva na mesma worktree, valide, faça commit e push agrupado quando autorizado pelo fluxo. Não abra PR nem faça merge por iniciativa própria.

## Incrementos e fundações concluídos

- Incremento 0: scaffold e base de desenvolvimento estabilizados.
- Incremento 1/fundação Firebase: autenticação Google, sessão e identificação do proprietário; Firebase e Firestore criados.
- Regras Firestore e testes Emulator foram versionados e integrados à base. Os testes usam projeto `demo-workoutplan-rules`; não conecte testes a produção. O documento `appConfig/owner` deve ser criado manualmente no Console com o UID obtido da conta autenticada do proprietário; não invente nem promova um UID. Clientes não podem ler/escrever `appConfig`; as regras usam essa configuração para autorização. Produção deve continuar default-deny até revisão e implantação manual.
- Firebase CLI para Emulator é tooling separado das dependências versionadas da aplicação, com lockfile e auditoria próprios; isso não altera os contratos de domínio.
- Não provisionar Storage, Analytics ou OpenRouter nesta etapa. Não adicionar Admin SDK, não persistir perfis ou criar CRUD aqui.

## Requisitos de produto relevantes

- Exercício pode conter variações, equipamento, grupos e músculos com papéis principal/secundário/estabilizador, articulações e funções/movimentos, ROM, perfil de resistência, contração, característica de comprimento muscular, execução, respiração, erros, cuidados, limitações, observações, mídia, fontes, data e estado de revisão.
- A proveniência deve distinguir informação fornecida pelo usuário, sugestão gerada por IA, informação apoiada por fontes e conteúdo revisado. Origem e revisão são dimensões separadas: revisar não apaga a origem e citar uma fonte não significa que houve revisão. Isso é um requisito do contrato de domínio, não autorização para integrar IA no Incremento 2; a IA futuramente poderá gerar rascunhos revisáveis, que não são evidência por si só.
- Ficha é prescrição editável. Blocos iniciais: individual, bi-set e tri-set. Cada exercício no bloco conserva sua configuração. Não impor divisão A/B/C nem adicionar circuitos agora.
- Prescrição: repetições definidas, até falha, ou duração em segundos. Falha técnica e concêntrica momentânea são distintas. Qualidade é opcional, subjetiva e pode ter observação/classificação.
- Carga: fixa ou drop set; drop set tem carga inicial e uma ou mais reduções percentuais ou absolutas, com prescrição/descanso por etapa.
- Catálogo previsto de técnicas: drop set, rest-pause, myo-reps, cluster sets, parciais, sobrecarga excêntrica e tempo controlado. Métodos de organização e parâmetros de execução têm naturezas diferentes.
- Ficha, treino programado e sessão factual são entidades separadas. A sessão preserva snapshot do que foi executado mesmo após alteração/exclusão da ficha. A integridade histórica também precisa ser avaliada se um exercício referenciado for alterado ou excluído; a política exata dessa referência permanece em aberto.
- Séries musculares diretas e participação indireta permanecem separadas; não usar pesos fracionários arbitrários.

## Auditoria da implementação atual

- As rotas de exercícios, fichas, calendário, histórico e configurações são placeholders; não há CRUD.
- Não existem tipos, schemas, catálogo anatômico ou validadores de domínio existentes a reutilizar.
- Não há biblioteca de validação de runtime no manifesto. Firebase SDK e `@firebase/rules-unit-testing` não são schemas de domínio; o segundo serve para Security Rules.
- O único padrão de teste encontrado é Node `node:test` em `test/*.mjs`, aplicado aos testes de regras. Não há configuração geral de testes de TypeScript.
- A arquitetura mais simples é criar contratos independentes de Firebase e UI em módulos das features. A proposta completa está em [DOMAIN-MODEL.md](DOMAIN-MODEL.md).

## Módulos propostos (ainda não criados)

- `src/features/exercises/domain.ts`: exercício, variação, anatomia, biomecânica, proveniência/revisão.
- `src/features/workouts/domain.ts`: prescrição, falha, qualidade planejada, carga, drop set, técnicas, blocos e ficha.
- `src/features/training/domain.ts`: agendamento, sessão executada, registros de série e snapshot histórico.
- Validadores runtime focados próximos dos contratos; não assumir novo pacote até demonstrar necessidade.

Essas fronteiras são propostas, não requisitos rígidos. Não importar tipos Firebase nem componentes UI nos contratos. Não criar catálogo genérico ou sistema de schemas sem necessidade demonstrada.

## Confirmado versus pendente

Os comportamentos descritos em “Requisitos de produto relevantes” são confirmados pela especificação. A implementação deve manter distinções entre plano/programação/execução, prescrição/resultado, e snapshot histórico/plano atual.

As decisões de taxonomia, cardinalidade, unidades, limites e comportamentos de edição não estão resolvidas. As onze perguntas estão detalhadas com contexto, impacto e alternativas justificadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md):

1. Taxonomia anatômica e extensibilidade.
2. Dimensões biomecânicas e cardinalidades.
3. Variações e herança do exercício.
4. Intervalos de repetição e critérios de falha.
5. Escala de avaliação da qualidade.
6. Unidade de carga e cálculo percentual do drop set.
7. Parâmetros das técnicas e sobreposição do drop set.
8. Rodadas e regras de descanso dos blocos.
9. Comportamento de agendamento após alteração da ficha.
10. Registros de sessão, conteúdo/versionamento de snapshots e edição pós-conclusão.
11. Datas, fuso horário e convenções de unidade.

Não escolha alternativas por conveniência técnica. Leve as perguntas ao usuário e registre decisões antes de autorizar implementação.

## Sequência sugerida para a implementação

1. Rever este handoff, a especificação, o roadmap, a arquitetura proposta e as decisões pendentes.
2. Fazer perguntas de produto concisas e obter decisões para as questões que afetam contratos.
3. Atualizar `DOMAIN-DECISIONS.md` com as decisões aprovadas, preservando questões ainda abertas.
4. Preparar um prompt delimitado ao Incremento 2: apenas tipos, validação de runtime focada, testes e documentação aprovada; sem UI, CRUD, persistência Firestore ou IA.
5. Auditar novamente o estado real da branch e arquivos antes de qualquer alteração. Criar branch de trabalho somente depois da confirmação de escopo e base sincronizada.
6. Implementar contratos por feature, invariantes e testes unitários; testar que snapshots não dependem de alterações posteriores na ficha.
7. Executar testes de domínio, `npm run lint`, `npm run typecheck`, `npm run build` e `git diff --check`; revisar escopo e publicar uma vez quando pronto.

## Critérios e testes de aceitação propostos

- Tipos discriminados representam somente combinações aprovadas para prescrição, cargas/técnicas e blocos.
- Validadores runtime rejeitam combinações inválidas decididas pelo produto e não inventam escalas, unidades ou limites.
- Configuração dos exercícios de um bi/tri-set permanece independente.
- Agendamento, ficha e sessão são entidades distintas.
- **Critério proposto, ainda não implementado:** criar uma ficha e um treino programado; registrar uma sessão executada com seu snapshot; alterar ou excluir a ficha original e, quando aplicável, editar ou excluir o exercício referenciado; verificar que a sessão histórica ainda representa a execução registrada.
- Sessões preservam snapshot suficiente dos exercícios e valores executados, sem depender dos documentos atuais da ficha ou dos exercícios referenciados. A política exata para referências a exercícios editados/excluídos precisa ser decidida.
- Testes focados cobrem validade/invalidez de exercícios, prescrições, drop set, cardinalidade dos blocos, registros e snapshot.
- `typecheck` verifica contratos estáticos; testes devem também cobrir validação de runtime. Não adicionar dependências sem justificativa.

## Restrições explícitas

- Documentação desta preparação não implementa modelos; não tratar a proposta como código existente.
- Incremento 2 não inclui UI, CRUD, persistência Firestore, implantação de regras, Storage, Analytics, OpenRouter ou Admin SDK.
- Não modificar configuração remota ou credenciais; não ler/expor `.env.local`.
- Não instalar dependências sem aprovação/justificativa técnica e manter Node 24.x / npm 10.9.2.
- Não inventar requisito científico, catálogo, escala, unidade, limite ou regra de negócio.
- Preservar a worktree atual, sem `git worktree add` ou clone.

## Instrução à nova sessão ChatGPT

Atue como arquiteto de software e primeiro leia este handoff, `AGENTS.md`, `README.md`, `docs/DEVELOPMENT-WORKFLOW.md`, `docs/PRODUCT-SPECIFICATION.md`, `docs/IMPLEMENTATION-ROADMAP.md`, `docs/DOMAIN-MODEL.md` e `docs/DOMAIN-DECISIONS.md`. Confirme com o usuário as decisões pendentes antes de autorizar implementação. Só então prepare um prompt Codex completo e delimitado, obedecendo ao fluxo do repositório e sem afirmar que as propostas já estão implementadas.
